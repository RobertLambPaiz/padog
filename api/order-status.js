/**
 * GET /api/order-status?session_id=cs_...  (página hospedada)
 * GET /api/order-status?payment_intent=pi_...  (tarjeta embebida)
 * Para la página de confirmación (success.html): devuelve el estado del
 * pago en Stripe y, si ya existe, el ID/estado de la orden en Printify.
 * No expone datos sensibles: solo resumen del pedido.
 */
import Stripe from "stripe";
import { parseCartSummary, resolveCart } from "./_lib/catalog.js";
import { findOrderByExternalId } from "./_lib/printify.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método no permitido" });
  }
  const sessionId = String(req.query.session_id || "");
  const paymentIntentId = String(req.query.payment_intent || "");
  const hasSession = /^cs_[A-Za-z0-9_]+$/.test(sessionId);
  const hasPI = /^pi_[A-Za-z0-9_]+$/.test(paymentIntentId);
  if (!hasSession && !hasPI) {
    return res.status(400).json({ error: "session_id o payment_intent inválido" });
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({ error: "Checkout no configurado" });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    // Normalizar ambas rutas a la misma forma de respuesta.
    let paymentStatus, amountTotal, currency, email, metadata, externalId;
    if (hasPI) {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      paymentStatus = pi.status === "succeeded" ? "paid" : pi.status;
      amountTotal = pi.amount_received || pi.amount;
      currency = pi.currency;
      email = pi.receipt_email || null;
      metadata = pi.metadata;
      externalId = pi.id;
    } else {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      paymentStatus = session.payment_status;
      amountTotal = session.amount_total;
      currency = session.currency;
      email = session.customer_email || null;
      metadata = session.metadata;
      externalId = session.id;
    }

    let items = [];
    try {
      items = resolveCart(parseCartSummary(metadata && metadata.cart)).map((i) => ({
        slug: i.slug,
        garment: i.garment,
        size: i.size,
        qty: i.qty,
        name_es: i.name_es,
        name_en: i.name_en,
        unit_price_cents: i.unitPriceCents,
      }));
    } catch (_) {
      items = [];
    }

    let printifyOrder = null;
    if (paymentStatus === "paid" && process.env.PRINTIFY_API_TOKEN) {
      try {
        const order = await findOrderByExternalId(externalId);
        if (order) printifyOrder = { id: order.id, status: order.status };
      } catch (e) {
        console.error("[order-status] Printify lookup:", e.message);
      }
    }

    return res.status(200).json({
      payment_status: paymentStatus,
      amount_total_cents: amountTotal,
      currency,
      email,
      items,
      printify_order: printifyOrder,
    });
  } catch (err) {
    console.error("[api/order-status]", err);
    return res.status(502).json({ error: "No se pudo consultar el pedido" });
  }
}
