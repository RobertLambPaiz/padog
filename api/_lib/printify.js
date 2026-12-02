/**
 * PADOGS — Cliente mínimo de la API de Printify (solo servidor).
 *
 * Variables de entorno:
 *   PRINTIFY_API_TOKEN  token personal (Printify → Settings → API)
 *   PRINTIFY_SHOP_ID    ID de la tienda "PADOGS" (GET /v1/shops.json)
 *
 * Docs: https://developers.printify.com/
 */

const BASE = "https://api.printify.com/v1";

function token() {
  const t = process.env.PRINTIFY_API_TOKEN;
  if (!t) {
    const err = new Error("Falta PRINTIFY_API_TOKEN en el servidor");
    err.code = "PRINTIFY_NOT_CONFIGURED";
    throw err;
  }
  return t;
}

export function shopId() {
  const id = process.env.PRINTIFY_SHOP_ID;
  if (!id) {
    const err = new Error("Falta PRINTIFY_SHOP_ID en el servidor");
    err.code = "PRINTIFY_NOT_CONFIGURED";
    throw err;
  }
  return id;
}

async function printifyFetch(path, options = {}) {
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      "User-Agent": "PADOGS-checkout/1.0",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (_) {
    data = { raw: text };
  }
  if (!res.ok) {
    const err = new Error(
      `Printify ${res.status} en ${path}: ${data && data.message ? data.message : text.slice(0, 300)}`
    );
    err.code = "PRINTIFY_ERROR";
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

/**
 * Calcula tarifas de envío para un carrito + dirección.
 * POST /v1/shops/{shop_id}/orders/shipping.json
 * Devuelve { standard, express, priority, economy } en centavos (los que apliquen).
 */
export async function calculateShipping({ lineItems, addressTo }) {
  return printifyFetch(`/shops/${shopId()}/orders/shipping.json`, {
    method: "POST",
    body: JSON.stringify({
      line_items: lineItems.map((i) => ({
        product_id: i.printifyProductId,
        variant_id: i.printifyVariantId,
        quantity: i.qty,
      })),
      address_to: addressTo,
    }),
  });
}

/** Métodos de envío de Printify: 1=standard, 2=express, 3=priority, 4=economy */
export const SHIPPING_METHODS = {
  standard: 1,
  express: 2,
  priority: 3,
  economy: 4,
};

export const SHIPPING_LABELS = {
  standard: { es: "Envío estándar", en: "Standard shipping" },
  express: { es: "Envío exprés", en: "Express shipping" },
  priority: { es: "Envío prioritario", en: "Priority shipping" },
  economy: { es: "Envío económico", en: "Economy shipping" },
};

/**
 * Crea una orden en Printify.
 * POST /v1/shops/{shop_id}/orders.json
 * external_id = ID de la sesión de Stripe → idempotencia: si Stripe reintenta
 * el webhook, Printify no duplica la orden con el mismo external_id.
 */
export async function createOrder({ externalId, lineItems, shippingMethod, addressTo, label }) {
  return printifyFetch(`/shops/${shopId()}/orders.json`, {
    method: "POST",
    body: JSON.stringify({
      external_id: externalId,
      label: label || `PADOGS ${externalId}`,
      line_items: lineItems.map((i) => ({
        product_id: i.printifyProductId,
        variant_id: i.printifyVariantId,
        quantity: i.qty,
      })),
      shipping_method: shippingMethod,
      send_shipping_notification: true,
      address_to: addressTo,
    }),
  });
}

/** Envía la orden a producción. POST /v1/shops/{shop_id}/orders/{id}/send_to_production.json */
export async function sendToProduction(orderId) {
  return printifyFetch(`/shops/${shopId()}/orders/${orderId}/send_to_production.json`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

/** Busca una orden por external_id (para la página de confirmación). */
export async function findOrderByExternalId(externalId) {
  // La API lista órdenes paginadas; revisamos las primeras páginas (órdenes recientes).
  for (let page = 1; page <= 3; page++) {
    const data = await printifyFetch(
      `/shops/${shopId()}/orders.json?page=${page}&limit=50`
    );
    const list = (data && data.data) || [];
    const found = list.find((o) => o.external_id === externalId);
    if (found) return found;
    if (list.length < 50) break;
  }
  return null;
}

/** Lista productos de la tienda (para el script de sincronización). */
export async function listAllProducts() {
  const all = [];
  let page = 1;
  // Printify pagina con ?page=&limit= (máx 100)
  for (;;) {
    const data = await printifyFetch(
      `/shops/${shopId()}/products.json?page=${page}&limit=100`
    );
    const list = (data && data.data) || [];
    all.push(...list);
    if (list.length < 100) break;
    page++;
  }
  return all;
}
