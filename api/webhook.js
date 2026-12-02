/**
 * POST /api/webhook — Webhook de Stripe.
 *
 * En `checkout.session.completed` (página hospedada) y en
 * `payment_intent.succeeded` (tarjeta embebida en nuestra página)
 * crea la orden en Printify vía API y la envía a producción.
 *
 * Idempotencia: el external_id de Printify = ID de la sesión de Stripe.
 * Si Stripe reintenta el evento, no se duplica la orden: primero buscamos
 * una orden existente con ese external_id y, si existe, respondemos 200.
 *
 * Respuestas: 200 solo cuando la orden quedó creada (o ya existía).
 * Si Printify falla, devolvemos 500 para que Stripe reintente el evento
 * (Stripe reintenta por hasta 3 días).
 */
import Stripe from "stripe";
import { resolveCart, parseCartSummary } from "./_lib/catalog.js";
import {
  createOrder,
  sendToProduction,
  findOrderByExternalId,
  attachVariantIds,
  SHIPPING_METHODS,
} from "./_lib/printify.js";

export const config = {
  api: { bodyParser: false }, // Stripe necesita el cuerpo crudo para verificar la firma
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function toPrintifyAddress(a) {
  const parts = String(a.name || "").trim().split(/\s+/);
  return {
    first_name: parts[0] || "",
    last_name: parts.slice(1).join(" ") || "-",
    email: a.email || "",
    phone: a.phone || "",
    address1: a.address1 || "",
    address2: a.address2 || "",
    city: a.city || "",
    region: a.state || "",
    zip: a.zip || "",
    country: (a.country || "US").toUpperCase(),
  };
}

/** Correo de confirmación con marca PADOGS (opcional, vía Resend). */
async function sendConfirmationEmail({ to, lang, orderId, items, totalCents }) {
  if (!process.env.RESEND_API_KEY || !to) return;
  const en = lang === "en";
  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;color:#f5f5f5">${en ? i.name_en : i.name_es} — ${
          i.garment === "tee" ? (en ? "Tee" : "Camiseta") : "Hoodie"
        } (${i.size}) ×${i.qty}</td><td style="padding:8px 0;color:#f5f5f5;text-align:right">$${(
          (i.unitPriceCents * i.qty) /
          100
        ).toFixed(2)}</td></tr>`
    )
    .join("");
  const html = `<!DOCTYPE html>
<html lang="${en ? "en" : "es"}"><body style="margin:0;background:#050505;font-family:'Noto Sans',Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <div style="text-align:center">
    <img src="${process.env.SITE_URL || "https://padogsclub.com"}/img/logo.png" alt="PADOGS" width="72" height="72" style="border-radius:12px">
    <p style="color:#f5f5f5;font-weight:900;letter-spacing:.14em;font-size:22px;margin:10px 0 0">PADOGS</p>
    <p style="color:#aaaaaa;margin:4px 0 0">${en ? "From the past to streetwear" : "Del pasado al streetwear"}</p>
    <div style="width:72px;height:4px;background:#e03c31;border-radius:2px;margin:14px auto 0"></div>
  </div>
  <h1 style="color:#f5f5f5;font-size:24px;margin:28px 0 8px">${en ? "Order confirmed 🐾" : "Pedido confirmado 🐾"}</h1>
  <p style="color:#aaaaaa;line-height:1.6">${en
    ? "Thanks for your order. We produce every piece to order, so give us a few days to print it and ship it. We'll email you the tracking number when it's on its way."
    : "Gracias por tu pedido. Producimos cada pieza bajo pedido, así que danos unos días para imprimirla y enviarla. Te escribiremos con el número de rastreo cuando vaya en camino."}</p>
  <table style="width:100%;border-collapse:collapse;margin:16px 0;border-top:1px solid #262626;border-bottom:1px solid #262626">${rows}</table>
  <p style="color:#f5f5f5;font-weight:800">${en ? "Total paid" : "Total pagado"}: $${(totalCents / 100).toFixed(2)} USD</p>
  <p style="color:#777;font-size:13px;margin-top:24px">${en ? "Order" : "Pedido"} ${orderId || ""} · padogsclub.com · @padogsclub</p>
</div></body></html>`;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "PADOGS <pedidos@padogsclub.com>",
      to: [to],
      subject: en ? "Your PADOGS order is confirmed 🐾" : "Tu pedido PADOGS está confirmado 🐾",
      html,
    }),
  }).catch((e) => console.error("[webhook] email error", e));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secretKey || !webhookSecret) {
    console.error("[webhook] Faltan STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET");
    return res.status(503).json({ error: "Webhook no configurado" });
  }

  const stripe = new Stripe(secretKey);
  let event;
  try {
    const raw = await readRawBody(req);
    event = stripe.webhooks.constructEvent(raw, req.headers["stripe-signature"], webhookSecret);
  } catch (err) {
    console.error("[webhook] Firma inválida:", err.message);
    return res.status(400).json({ error: "Firma inválida" });
  }

  // Dos caminos de pago, una sola creación de orden:
  // - checkout.session.completed (página hospedada de Stripe, /api/checkout)
  // - payment_intent.succeeded (tarjeta embebida en nuestra página,
  //   /api/payment-intent). Solo tratamos los PaymentIntent que llevan
  //   NUESTRA metadata completa (address): los PI creados por una Checkout
  //   Session no la traen, así nunca se duplica la orden.
  let meta, externalId, totalCents, fallbackEmail;
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    if (session.payment_status !== "paid") {
      // Pago asíncrono (ej. métodos diferidos): esperar a async_payment_succeeded.
      return res.status(200).json({ received: true, pending: session.payment_status });
    }
    meta = session.metadata || {};
    externalId = session.id;
    totalCents = session.amount_total || 0;
    fallbackEmail = session.customer_email;
  } else if (event.type === "payment_intent.succeeded") {
    const pi = event.data.object;
    meta = pi.metadata || {};
    if (!meta.address || !meta.cart) {
      return res.status(200).json({ received: true, ignored: "payment_intent sin metadata PADOGS" });
    }
    externalId = pi.id;
    totalCents = pi.amount_received || pi.amount || 0;
    fallbackEmail = pi.receipt_email;
  } else {
    return res.status(200).json({ received: true, ignored: event.type });
  }

  try {
    const items = resolveCart(parseCartSummary(meta.cart));
    const address = JSON.parse(meta.address || "{}");
    // Variant IDs resueltos vía API (cacheados). Si falla, el catch devuelve
    // 500 y Stripe reintenta el evento.
    await attachVariantIds(items);

    // Idempotencia: si la orden ya existe, no crear otra.
    const existing = await findOrderByExternalId(externalId);
    if (existing) {
      return res.status(200).json({ received: true, printify_order: existing.id, duplicate: true });
    }

    const shippingMethod = SHIPPING_METHODS[meta.shipping_method] || 1;
    const order = await createOrder({
      externalId,
      lineItems: items,
      shippingMethod,
      addressTo: toPrintifyAddress(address),
      label: `PADOGS web ${externalId.slice(-8)}`,
    });

    // Producción: SOLO si PRINTIFY_AUTO_PRODUCE === "true" se manda la orden
    // a producción automáticamente. Con la variable sin poner (o cualquier
    // otro valor) la orden queda creada en Printify en estado on-hold y NO
    // se imprime — comportamiento seguro para la primera prueba real.
    // OJO: la tienda puede tener aprobación automática (24 h por defecto en
    // tiendas nuevas) que la mande sola después; para control total, poner
    // la aprobación de órdenes en Manual en Printify (ver FASE2-CHECKOUT.md).
    const autoProduce = process.env.PRINTIFY_AUTO_PRODUCE === "true";
    if (autoProduce) {
      await sendToProduction(order.id);
      console.log("[webhook] Orden enviada a producción:", order.id);
    } else {
      console.log(
        "[webhook] Orden creada en Printify SIN enviar a producción (PRINTIFY_AUTO_PRODUCE != 'true'):",
        order.id
      );
    }

    await sendConfirmationEmail({
      to: address.email || fallbackEmail,
      lang: meta.lang || "es",
      orderId: order.id,
      items,
      totalCents,
    });

    return res.status(200).json({
      received: true,
      printify_order: order.id,
      sent_to_production: autoProduce,
    });
  } catch (err) {
    console.error("[webhook] Error creando la orden en Printify:", err);
    // 500 → Stripe reintenta el evento. El external_id evita duplicados.
    return res.status(500).json({ error: "No se pudo crear la orden; Stripe reintentará" });
  }
}
