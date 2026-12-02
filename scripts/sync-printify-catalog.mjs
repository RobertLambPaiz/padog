#!/usr/bin/env node
/**
 * PADOGS — Sincroniza los variant IDs de Printify en api/_lib/catalog.js
 *
 * Uso:
 *   PRINTIFY_API_TOKEN=xxx PRINTIFY_SHOP_ID=yyy node scripts/sync-printify-catalog.mjs
 *
 * Lee todos los productos de la tienda, empareja por printifyProductId y por
 * talla (las variantes de Printify traen opciones tipo "Size: M"), y reescribe
 * los printifyVariants de catalog.js con los IDs reales.
 *
 * Si no sabes el SHOP_ID: el script lo lista si solo pasas el token:
 *   PRINTIFY_API_TOKEN=xxx node scripts/sync-printify-catalog.mjs --list-shops
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const BASE = "https://api.printify.com/v1";
const TOKEN = process.env.PRINTIFY_API_TOKEN;
const SHOP_ID = process.env.PRINTIFY_SHOP_ID;

if (!TOKEN) {
  console.error("Falta PRINTIFY_API_TOKEN. Genera uno en Printify → Settings → API.");
  process.exit(1);
}

async function api(path) {
  const res = await fetch(BASE + path, {
    headers: { Authorization: `Bearer ${TOKEN}`, "User-Agent": "PADOGS-sync/1.0" },
  });
  if (!res.ok) throw new Error(`Printify ${res.status} en ${path}: ${await res.text()}`);
  return res.json();
}

if (process.argv.includes("--list-shops")) {
  const shops = await api("/shops.json");
  console.log("Tiendas en esta cuenta:");
  for (const s of shops) console.log(`  id=${s.id}  título="${s.title}"`);
  process.exit(0);
}

if (!SHOP_ID) {
  console.error("Falta PRINTIFY_SHOP_ID. Corre primero con --list-shops para verlo.");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const catalogPath = join(here, "..", "api", "_lib", "catalog.js");
let src = readFileSync(catalogPath, "utf8");

// Traer todos los productos de la tienda
const products = [];
for (let page = 1; ; page++) {
  const data = await api(`/shops/${SHOP_ID}/products.json?page=${page}&limit=100`);
  const list = data.data || [];
  products.push(...list);
  if (list.length < 100) break;
}
console.log(`Productos en la tienda: ${products.length}`);

const byId = new Map(products.map((p) => [String(p.id), p]));

// Extrae la talla de una variante de Printify (options o título "Black / M")
function variantSize(variant, product) {
  const options = product.options || [];
  const sizeOption = options.find((o) => /size|talla/i.test(o.name || ""));
  if (sizeOption && Array.isArray(variant.options)) {
    const idx = options.indexOf(sizeOption);
    const valId = variant.options[idx];
    const val = (sizeOption.values || []).find((v) => v.id === valId);
    if (val) return String(val.title).trim().toUpperCase();
  }
  const m = String(variant.title || "").match(/\b(5XL|4XL|3XL|2XL|XL|S|M|L)\b/i);
  return m ? m[1].toUpperCase() : null;
}

const SIZES = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];
let filled = 0;
let missing = [];

// Reescribe cada bloque printifyVariants: emptyVariants() del producto correcto.
// Estrategia: localizar cada printifyProductId en el archivo y reemplazar el
// emptyVariants() que lo sigue por el mapa literal de tallas.
const idRegex = /printifyProductId:\s*"(\d+)",\s*printifyVariants:\s*(emptyVariants\(\)|\{[^}]*\})/g;
src = src.replace(idRegex, (match, pid, _old) => {
  const product = byId.get(pid);
  if (!product) {
    missing.push(pid);
    return match;
  }
  const map = {};
  for (const s of SIZES) map[s] = null;
  for (const v of product.variants || []) {
    if (v.is_enabled === false) continue;
    const size = variantSize(v, product);
    if (size && size in map) map[size] = v.id;
  }
  const found = Object.values(map).filter((x) => x != null).length;
  filled += found;
  const literal =
    "{ " +
    SIZES.map((s) => `${JSON.stringify(s)}: ${map[s] == null ? "null" : map[s]}`).join(", ") +
    " }";
  return `printifyProductId: "${pid}", printifyVariants: ${literal}`;
});

writeFileSync(catalogPath, src);
console.log(`Variant IDs escritos: ${filled}`);
if (missing.length) {
  console.log("Productos no encontrados en la tienda (revisa los IDs):", missing.join(", "));
}
console.log("Listo. Revisa api/_lib/catalog.js y vuelve a desplegar.");
