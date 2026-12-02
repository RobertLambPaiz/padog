/**
 * POST /api/checkout
 * Body: { items, address, shipping: {method, amount_cents}, lang }
 * Crea una Stripe Checkout Session (página hospedada por Stripe, con la
 * identidad PADOGS) y responde { url } para redirigir al cliente.
 *
 * Seguridad: los precios y el envío se recalculan/valida en el servidor.
 * El monto de envío que manda el navegador solo se acepta si coincide con
 * una tarifa real de Printify (o con las tarifas mock en modo prueba).
 */
import Stripe from "stripe";
import { resolveCart, cartSummary, GARMENT_NAMES } from "./_lib/catalog.js";
import {
  calculateShipping,
  attachVariantIds,
  isPrintifyConfigured,
  SHIPPING_LABELS,
} from "./_lib/printify.js";

const SITE_URL = process.env.SITE_URL || "https://padogsclub.com";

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
      // Variant IDs resueltos vía API (cacheados en memoria).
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
      // Modo prueba local: acepta el monto mock elegido en la página.
      shippingCents = Math.max(0, Math.floor(Number(shipping.amount_cents) || 0));
    }

    const stripe = stripeClient();

    const lineItems = resolved.map((i) => ({
      quantity: i.qty,
      price_data: {
        currency: "usd",
        unit_amount: i.unitPriceCents,
        product_data: {
          name: `${language === "en" ? i.name_en : i.name_es} — ${GARMENT_NAMES[i.garment][language]} (${i.size})`,
          description:
            language === "en"
              ? "PADOGS · Japan Collection · Black · Large back print, Dalmatian on the chest"
              : "PADOGS · Colección Japón · Negro · Estampado grande en la espalda, dálmata en el pecho",
          images: [`${SITE_URL}/img/${i.garment}-${i.slug}-back.jpg`],
        },
      },
    }));

    // El envío va como línea separada (monto ya validado contra Printify).
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: shippingCents,
        product_data: {
          name: SHIPPING_LABELS[shipping.method][language],
        },
      },
    });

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

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: language === "en" ? "en" : "es",
      customer_email: address.email,
      line_items: lineItems,
      success_url: `${SITE_URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/cancel.html`,
      // Identidad PADOGS en la página de pago de Stripe:
      branding: {
        background_color: "#050505",
        button_color: "#e03c31",
        font_family: "noto_sans",
        border_style: "rounded",
        logo: { type: "url", url: `${SITE_URL}/img/logo.png` },
        icon: { type: "url", url: `${SITE_URL}/img/logo.png` },
      },
      custom_text: {
        submit: {
          message:
            language === "en"
              ? "PADOGS — From the past to streetwear. Made to order."
              : "PADOGS — Del pasado al streetwear. Producción bajo pedido.",
        },
      },
      payment_intent_data: {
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
        },
      },
      metadata: {
        cart: cartSummary(resolved),
        shipping_method: shipping.method,
        shipping_cents: String(shippingCents),
        address: addressJson.slice(0, 500),
        lang: language,
      },
      // Impuestos: Stripe Tax (requiere activarlo en el dashboard de Stripe).
      // Se enciende con STRIPE_TAX_ENABLED=true; ver FASE2-CHECKOUT.md.
      ...(process.env.STRIPE_TAX_ENABLED === "true"
        ? { automatic_tax: { enabled: true } }
        : {}),
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    if (err.code === "BAD_CART") return res.status(400).json({ error: err.message });
    if (err.code === "STRIPE_NOT_CONFIGURED" || err.code === "PRINTIFY_NOT_CONFIGURED") {
      return res.status(503).json({
        error: "El checkout todavía no está configurado. Escríbenos a padogsclub@gmail.com.",
        code: err.code,
      });
    }
    console.error("[api/checkout]", err);
    return res.status(502).json({ error: "No se pudo iniciar el pago. Inténtalo de nuevo." });
  }
}
