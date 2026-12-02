/**
 * POST /api/payment-intent
 * Body: { items, address, shipping: {method}, lang }
 * Crea un Stripe PaymentIntent para cobrar con el Payment Element
 * EMBEBIDO en padogsclub.com (la tarjeta se pone en nuestra página,
 * sin salir a Stripe). Responde { clientSecret, amount_cents }.
 *
 * Seguridad: precios y envío se recalculan/valida en el servidor igual
 * que en /api/checkout. La metadata lleva carrito + dirección para que
 * el webhook (payment_intent.succeeded) cree la orden en Printify.
 */
import Stripe from "stripe";
import { resolveCart, cartSummary } from "./_lib/catalog.js";
import {
  calculateShipping,
  attachVariantIds,
  isPrintifyConfigured,
  SHIPPING_LABELS,
} from "./_lib/printify.js";

function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    const err = new Error("Falta STRIPE_SECRET_KEY en el servidor");
    err.code = "STRIPE_NOT_CONFIGURED";
    throw err;
  }
  return new Stripe(key);
}

function toPrintifyAddress(address) {
  const parts = String(address.name || "").trim().split(/\s+/);
  return {
    first_name: parts[0] || "",
    last_name: parts.slice(1).join(" ") || "-",
    email: address.email || "",
    phone: address.phone || "",
    address1: address.address1 || "",
    address2: address.address2 || "",
    city: address.city || "",
    region: address.state || "",
    zip: address.zip || "",
    country: (address.country || "US").toUpperCase(),
  };
}

/** Monto total en centavos: productos (precio de servidor) + envío validado. */
export function computeAmountCents(resolved, shippingCents) {
  const itemsCents = resolved.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);
  return itemsCents + shippingCents;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }
  try {
    const { items, address, shipping, lang } = req.body || {};
    const language = lang === "en" ? "en" : "es";
    if (!address || !address.email || !address.name || !address.address1 || !address.phone) {
      return res.status(400).json({ error: "Faltan datos del cliente" });
    }
    if (!shipping || !SHIPPING_LABELS[shipping.method]) {
      return res.status(400).json({ error: "Método de envío inválido" });
    }

    const resolved = resolveCart(items);
    const configured = isPrintifyConfigured();
    const isProd = process.env.VERCEL_ENV === "production";

    // --- Validar el envío contra Printify (nunca confiar en el navegador) ---
    let shippingCents;
    if (configured) {
      await attachVariantIds(resolved);
      const rates = await calculateShipping({
        lineItems: resolved,
        addressTo: toPrintifyAddress(address),
      });
      shippingCents = rates[shipping.method];
      if (typeof shippingCents !== "number") {
        return res.status(422).json({ error: "Ese método de envío no está disponible" });
      }
    } else {
      if (isProd) {
        return res.status(503).json({
          error: "El checkout todavía no está configurado. Escríbenos a padogsclub@gmail.com.",
          code: "PRINTIFY_NOT_CONFIGURED",
        });
      }
      shippingCents = Math.max(0, Math.floor(Number(shipping.amount_cents) || 0));
    }

    const stripe = stripeClient();
    const amountCents = computeAmountCents(resolved, shippingCents);

    const addressJson = JSON.stringify({
      name: address.name,
      email: address.email,
      phone: address.phone || "",
      address1: address.address1,
      address2: address.address2 || "",
      city: address.city,
      state: address.state,
      zip: address.zip,
      country: (address.country || "US").toUpperCase(),
    });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: "usd",
      automatic_payment_methods: { enabled: true },
      receipt_email: address.email,
      description: "PADOGS — Colección Japón",
      shipping: {
        name: address.name,
        phone: address.phone || undefined,
        address: {
          line1: address.address1,
          line2: address.address2 || undefined,
          city: address.city,
          state: address.state,
          postal_code: address.zip,
          country: (address.country || "US").toUpperCase(),
        },
      },
      metadata: {
        cart: cartSummary(resolved),
        shipping_method: shipping.method,
        shipping_cents: String(shippingCents),
        address: addressJson.slice(0, 500),
        lang: language,
      },
    });

    return res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      amount_cents: amountCents,
    });
  } catch (err) {
    if (err.code === "BAD_CART") return res.status(400).json({ error: err.message });
    if (err.code === "STRIPE_NOT_CONFIGURED" || err.code === "PRINTIFY_NOT_CONFIGURED") {
      return res.status(503).json({
        error: "El checkout todavía no está configurado. Escríbenos a padogsclub@gmail.com.",
        code: err.code,
      });
    }
    console.error("[api/payment-intent]", err);
    return res.status(502).json({ error: "No se pudo iniciar el pago. Inténtalo de nuevo." });
  }
}
