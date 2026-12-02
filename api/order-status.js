/**
 * GET /api/order-status?session_id=cs_...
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
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return res.status(400).json({ error: "session_id inválido" });
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({ error: "Checkout no configurado" });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    let items = [];
    try {
      items = resolveCart(parseCartSummary(session.metadata && session.metadata.cart)).map(
        (i) => ({
          slug: i.slug,
          garment: i.garment,
          size: i.size,
          qty: i.qty,
          name_es: i.name_es,
          name_en: i.name_en,
          unit_price_cents: i.unitPriceCents,
        })
      );
    } catch (_) {
      items = [];
    }

    let printifyOrder = null;
    if (session.payment_status === "paid" && process.env.PRINTIFY_API_TOKEN) {
      try {
        const order = await findOrderByExternalId(sessionId);
        if (order) printifyOrder = { id: order.id, status: order.status };
      } catch (e) {
        console.error("[order-status] Printify lookup:", e.message);
      }
    }

    return res.status(200).json({
      payment_status: session.payment_status,
      amount_total_cents: session.amount_total,
      currency: session.currency,
      email: session.customer_email || null,
      items,
      printify_order: printifyOrder,
    });
  } catch (err) {
    console.error("[api/order-status]", err);
    return res.status(502).json({ error: "No se pudo consultar el pedido" });
  }
}
