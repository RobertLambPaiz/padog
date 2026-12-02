/**
 * PADOGS — Catálogo del servidor (fuente de verdad para precios e IDs de Printify).
 *
 * Los precios SIEMPRE se leen de aquí en el servidor; nunca se aceptan precios
 * que mande el navegador.
 *
 * printifyProductId: ID real del producto en la tienda Printify "PADOGS"
 *   (extraído de las URLs de products.json el 2026-12-01).
 * printifyVariants: mapa talla -> variant_id de Printify. Puede quedar en
 *   null: los variant IDs se resuelven en tiempo de ejecución vía la API de
 *   Printify (ver attachVariantIds en _lib/printify.js). El script
 *   scripts/sync-printify-catalog.mjs sigue existiendo como respaldo
 *   opcional para fijarlos estáticamente.
 */

export const SIZES = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];

export const PRICES_CENTS = {
  tee: 2799, // $27.99
  hoodie: 4999, // $49.99
};

export const GARMENT_NAMES = {
  tee: { es: "Camiseta", en: "Tee" },
  hoodie: { es: "Hoodie", en: "Hoodie" },
};

function emptyVariants() {
  const v = {};
  for (const s of SIZES) v[s] = null;
  return v;
}

export const CATALOG = {
  "great-wave": {
    name_es: "La Gran Ola",
    name_en: "The Great Wave",
    tee: { printifyProductId: "35363107", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35363157", printifyVariants: emptyVariants() },
  },
  "red-fuji": {
    name_es: "Fuji Rojo",
    name_en: "Red Fuji",
    tee: { printifyProductId: "35363207", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35363270", printifyVariants: emptyVariants() },
  },
  "sea-at-satta": {
    name_es: "El mar de Satta",
    name_en: "The Sea at Satta",
    tee: { printifyProductId: "35363300", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35363324", printifyVariants: emptyVariants() },
  },
  "kinryusan-temple": {
    name_es: "Templo Kinryusan",
    name_en: "Kinryusan Temple",
    tee: { printifyProductId: "35363370", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35363455", printifyVariants: emptyVariants() },
  },
  "crane-and-surf": {
    name_es: "Grulla y oleaje",
    name_en: "Crane and Surf",
    tee: { printifyProductId: "35363544", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35363623", printifyVariants: emptyVariants() },
  },
  "koi-carp": {
    name_es: "Carpas koi",
    name_en: "Koi Carp",
    tee: { printifyProductId: "35363766", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35363883", printifyVariants: emptyVariants() },
  },
  tiger: {
    name_es: "Tigre",
    name_en: "Tiger",
    tee: { printifyProductId: "35364074", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35364213", printifyVariants: emptyVariants() },
  },
  "samurai-mori-ranmaru": {
    name_es: "Samurái Mori Ranmaru",
    name_en: "Samurai Mori Ranmaru",
    tee: { printifyProductId: "35364322", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35364440", printifyVariants: emptyVariants() },
  },
  "geisha-in-snow": {
    name_es: "Geisha en la nieve",
    name_en: "Geisha in Snow",
    tee: { printifyProductId: "35364558", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35364643", printifyVariants: emptyVariants() },
  },
  "kintaro-and-the-giant-carp": {
    name_es: "Kintarō y la carpa gigante",
    name_en: "Kintaro and the Giant Carp",
    tee: { printifyProductId: "35364803", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35364887", printifyVariants: emptyVariants() },
  },
  "tiger-and-bamboo": {
    name_es: "Tigre y bambú",
    name_en: "Tiger and Bamboo",
    tee: { printifyProductId: "35364960", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35365077", printifyVariants: emptyVariants() },
  },
  "tiger-and-dragon": {
    name_es: "Tigre y dragón",
    name_en: "Tiger and Dragon",
    tee: { printifyProductId: "35365121", printifyVariants: emptyVariants() },
    hoodie: { printifyProductId: "35365160", printifyVariants: emptyVariants() },
  },
};

/**
 * Valida y normaliza el carrito que manda el navegador.
 * Entrada: [{ slug, garment: "tee"|"hoodie", size, qty }]
 * Devuelve items con precio del servidor y referencias de Printify.
 * Lanza Error con .code = "BAD_CART" si algo no cuadra.
 */
export function resolveCart(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw badCart("Carrito vacío o inválido");
  }
  return items.map((it) => {
    const product = CATALOG[it && it.slug];
    if (!product) throw badCart("Producto desconocido: " + (it && it.slug));
    if (it.garment !== "tee" && it.garment !== "hoodie") {
      throw badCart("Prenda inválida: " + it.garment);
    }
    if (!SIZES.includes(it.size)) throw badCart("Talla inválida: " + it.size);
    const qty = Math.floor(Number(it.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
      throw badCart("Cantidad inválida: " + it.qty);
    }
    const garment = product[it.garment];
    return {
      slug: it.slug,
      garment: it.garment,
      size: it.size,
      qty,
      unitPriceCents: PRICES_CENTS[it.garment],
      name_es: product.name_es,
      name_en: product.name_en,
      printifyProductId: garment.printifyProductId,
      printifyVariantId: garment.printifyVariants[it.size],
    };
  });
}

function badCart(message) {
  const err = new Error(message);
  err.code = "BAD_CART";
  return err;
}

/** ¿Tienen todos los items su variant ID de Printify (estático o resuelto)? */
export function variantsReady(resolvedItems) {
  return resolvedItems.every((i) => i.printifyVariantId != null);
}

/** Texto corto del carrito para metadata de Stripe (máx. 500 chars por valor). */
export function cartSummary(resolvedItems) {
  return resolvedItems
    .map((i) => `${i.slug}|${i.garment}|${i.size}|x${i.qty}`)
    .join(";");
}

/** Reconstruye el carrito desde el resumen guardado en metadata. */
export function parseCartSummary(summary) {
  if (!summary) return [];
  return summary.split(";").map((part) => {
    const [slug, garment, size, qtyRaw] = part.split("|");
    return { slug, garment, size, qty: Number(String(qtyRaw || "x1").replace("x", "")) || 1 };
  });
}
