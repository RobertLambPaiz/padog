/**
 * PADOGS — Cliente mínimo de la API de Printify (solo servidor).
 *
 * Variables de entorno:
 *   PRINTIFY_API_TOKEN  token personal (Printify → Settings → API) — REQUERIDO
 *   PRINTIFY_SHOP_ID    OPCIONAL: si está puesta, se usa tal cual (override).
 *                       Si no, el ID de la tienda PADOGS se resuelve solo en
 *                       tiempo de ejecución vía GET /v1/shops.json.
 *
 * Los variant IDs también se resuelven en tiempo de ejecución
 * (GET /v1/shops/{shop_id}/products/{product_id}.json) y se cachean en
 * memoria del módulo. Ya no hace falta correr el script de sincronización
 * (scripts/sync-printify-catalog.mjs queda como respaldo opcional).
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

/** ¿Hay token de Printify? (el shop ID se resuelve solo) */
export function isPrintifyConfigured() {
  return Boolean(process.env.PRINTIFY_API_TOKEN);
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

// ---------------------------------------------------------------------------
// Resolución del shop ID (con caché en memoria del módulo)
// ---------------------------------------------------------------------------

let shopIdPromise = null;

/** Elige la tienda PADOGS de la lista de GET /v1/shops.json (defensivo). */
export function pickPadogsShop(shops) {
  const list = Array.isArray(shops) ? shops : [];
  const norm = (s) => String(s || "").toLowerCase();
  // 1) El canal de venta es el dominio de la tienda Pop-Up PADOGS.
  let shop = list.find((s) => norm(s.sales_channel).includes("padogs.printify.me"));
  // 2) Título exacto "PADOGS".
  if (!shop) shop = list.find((s) => norm(s.title).trim() === "padogs");
  // 3) Título que contiene "padogs".
  if (!shop) shop = list.find((s) => norm(s.title).includes("padogs"));
  // 4) Solo hay una tienda en la cuenta.
  if (!shop && list.length === 1) shop = list[0];
  return shop || null;
}

/**
 * Devuelve el ID de la tienda PADOGS.
 * PRINTIFY_SHOP_ID (si está puesta) manda; si no, se resuelve vía API y se
 * cachea. Los fallos no se cachean (el siguiente request reintenta).
 */
export async function resolveShopId() {
  const override = process.env.PRINTIFY_SHOP_ID;
  if (override) return override;
  if (!shopIdPromise) {
    shopIdPromise = (async () => {
      const shops = await printifyFetch("/shops.json");
      const shop = pickPadogsShop(shops);
      if (!shop || shop.id == null) {
        const err = new Error(
          "No se encontró la tienda PADOGS en la cuenta de Printify (GET /v1/shops.json)"
        );
        err.code = "PRINTIFY_SHOP_NOT_FOUND";
        throw err;
      }
      return String(shop.id);
    })().catch((err) => {
      shopIdPromise = null; // no cachear fallos
      throw err;
    });
  }
  return shopIdPromise;
}

// ---------------------------------------------------------------------------
// Resolución de variant IDs por producto/talla (con caché por producto)
// ---------------------------------------------------------------------------

const productCache = new Map(); // productId -> Promise<product>

/** Trae un producto de Printify (cacheado por ID en memoria del módulo). */
export async function getProduct(productId) {
  const key = String(productId);
  if (!productCache.has(key)) {
    const p = (async () => {
      const shopId = await resolveShopId();
      return printifyFetch(`/shops/${shopId}/products/${key}.json`);
    })().catch((err) => {
      productCache.delete(key); // no cachear fallos
      throw err;
    });
    productCache.set(key, p);
  }
  return productCache.get(key);
}

/** Título de la opción (color/talla) de una variante, vía product.options. */
function variantOptionTitle(variant, product, optionNameRegex) {
  const options = (product && product.options) || [];
  const opt = options.find((o) => optionNameRegex.test(o.name || ""));
  if (opt && Array.isArray(variant.options)) {
    const idx = options.indexOf(opt);
    const valId = variant.options[idx];
    const val = (opt.values || []).find((v) => v.id === valId);
    if (val) return String(val.title || "");
  }
  return null;
}

/** Extrae la talla de una variante (opciones "Size: M" o título "Black / M"). */
export function variantSize(variant, product) {
  const t = variantOptionTitle(variant, product, /size|talla/i);
  if (t) return t.trim().toUpperCase();
  const m = String(variant.title || "").match(/\b(5XL|4XL|3XL|2XL|XL|S|M|L)\b/i);
  return m ? m[1].toUpperCase() : null;
}

/** Extrae el color de una variante (opciones o título "Black / M"). */
export function variantColor(variant, product) {
  const t = variantOptionTitle(variant, product, /colou?r/i);
  if (t) return t.trim().toLowerCase();
  const parts = String(variant.title || "")
    .split("/")
    .map((p) => p.trim().toLowerCase());
  return parts.length > 1 ? parts[0] : "";
}

/**
 * Resuelve el variant_id de Printify para un producto + talla.
 * Los productos PADOGS son solo negros; si varias variantes comparten talla,
 * se prefiere la negra. Devuelve null si no hay variante habilitada.
 */
export async function resolveVariantId(productId, size) {
  const product = await getProduct(productId);
  const want = String(size || "").toUpperCase();
  const candidates = ((product && product.variants) || []).filter(
    (v) => v.is_enabled !== false && variantSize(v, product) === want
  );
  if (candidates.length === 0) return null;
  const black = candidates.find((v) => /black|negro/.test(variantColor(v, product)));
  return (black || candidates[0]).id;
}

/**
 * Rellena printifyVariantId en los items del carrito resuelto donde falte
 * (el catálogo estático puede traerlos si se corrió el script de sync;
 * si no, se resuelven aquí vía API). Lanza VARIANT_NOT_FOUND si alguna
 * talla no se puede resolver.
 */
export async function attachVariantIds(items) {
  for (const item of items) {
    if (item.printifyVariantId != null) continue;
    const id = await resolveVariantId(item.printifyProductId, item.size);
    if (id == null) {
      const err = new Error(
        `No se encontró variante de Printify para el producto ${item.printifyProductId} talla ${item.size}`
      );
      err.code = "VARIANT_NOT_FOUND";
      throw err;
    }
    item.printifyVariantId = id;
  }
  return items;
}

/** Solo para pruebas: limpia las cachés en memoria. */
export function _resetCachesForTests() {
  shopIdPromise = null;
  productCache.clear();
}

// ---------------------------------------------------------------------------
// Envío y órdenes
// ---------------------------------------------------------------------------

/**
 * Calcula tarifas de envío para un carrito + dirección.
 * POST /v1/shops/{shop_id}/orders/shipping.json
 * Devuelve { standard, express, priority, economy } en centavos (los que apliquen).
 * Los items deben traer printifyVariantId (ver attachVariantIds).
 */
export async function calculateShipping({ lineItems, addressTo }) {
  const shopId = await resolveShopId();
  return printifyFetch(`/shops/${shopId}/orders/shipping.json`, {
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
 *
 * La orden nace en estado pending/on-hold: NO va a producción hasta llamar
 * sendToProduction() (o hasta que la aprobación automática de la tienda la
 * mande sola — por defecto 24 h en tiendas nuevas; ver FASE2-CHECKOUT.md).
 */
export async function createOrder({ externalId, lineItems, shippingMethod, addressTo, label }) {
  const shopId = await resolveShopId();
  return printifyFetch(`/shops/${shopId}/orders.json`, {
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
  const shopId = await resolveShopId();
  return printifyFetch(`/shops/${shopId}/orders/${orderId}/send_to_production.json`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

/** Busca una orden por external_id (para la página de confirmación). */
export async function findOrderByExternalId(externalId) {
  const shopId = await resolveShopId();
  // La API lista órdenes paginadas; revisamos las primeras páginas (órdenes recientes).
  for (let page = 1; page <= 3; page++) {
    const data = await printifyFetch(`/shops/${shopId}/orders.json?page=${page}&limit=50`);
    const list = (data && data.data) || [];
    const found = list.find((o) => o.external_id === externalId);
    if (found) return found;
    if (list.length < 50) break;
  }
  return null;
}

/** Lista productos de la tienda (para el script de sincronización opcional). */
export async function listAllProducts() {
  const shopId = await resolveShopId();
  const all = [];
  let page = 1;
  // Printify pagina con ?page=&limit= (máx 100)
  for (;;) {
    const data = await printifyFetch(`/shops/${shopId}/products.json?page=${page}&limit=100`);
    const list = (data && data.data) || [];
    all.push(...list);
    if (list.length < 100) break;
    page++;
  }
  return all;
}
