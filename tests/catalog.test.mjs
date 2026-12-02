import { test } from "node:test";
import assert from "node:assert/strict";
import {
  resolveCart,
  cartSummary,
  parseCartSummary,
  variantsReady,
  PRICES_CENTS,
} from "../api/_lib/catalog.js";

test("resolveCart aplica precios del servidor", () => {
  const items = resolveCart([
    { slug: "great-wave", garment: "tee", size: "M", qty: 2 },
    { slug: "tiger", garment: "hoodie", size: "XL", qty: 1 },
  ]);
  assert.equal(items[0].unitPriceCents, PRICES_CENTS.tee);
  assert.equal(items[0].unitPriceCents, 2799);
  assert.equal(items[1].unitPriceCents, 4999);
  assert.equal(items[0].printifyProductId, "35363107");
  assert.equal(items[0].printifyVariantId, null); // se resuelve vía API
});

test("resolveCart rechaza slug desconocido", () => {
  assert.throws(
    () => resolveCart([{ slug: "no-existe", garment: "tee", size: "M", qty: 1 }]),
    (e) => e.code === "BAD_CART"
  );
});

test("resolveCart rechaza prenda inválida", () => {
  assert.throws(
    () => resolveCart([{ slug: "great-wave", garment: "gorra", size: "M", qty: 1 }]),
    (e) => e.code === "BAD_CART"
  );
});

test("resolveCart rechaza talla inválida", () => {
  assert.throws(
    () => resolveCart([{ slug: "great-wave", garment: "tee", size: "XXS", qty: 1 }]),
    (e) => e.code === "BAD_CART"
  );
});

test("resolveCart rechaza cantidades fuera de rango y carritos inválidos", () => {
  for (const bad of [
    [{ slug: "great-wave", garment: "tee", size: "M", qty: 0 }],
    [{ slug: "great-wave", garment: "tee", size: "M", qty: 21 }],
    [],
    null,
    "no-array",
  ]) {
    assert.throws(() => resolveCart(bad), (e) => e.code === "BAD_CART");
  }
});

test("cartSummary / parseCartSummary hacen roundtrip", () => {
  const resolved = resolveCart([
    { slug: "great-wave", garment: "tee", size: "M", qty: 2 },
    { slug: "koi-carp", garment: "hoodie", size: "5XL", qty: 1 },
  ]);
  const summary = cartSummary(resolved);
  assert.equal(summary, "great-wave|tee|M|x2;koi-carp|hoodie|5XL|x1");
  const parsed = parseCartSummary(summary);
  assert.deepEqual(parsed, [
    { slug: "great-wave", garment: "tee", size: "M", qty: 2 },
    { slug: "koi-carp", garment: "hoodie", size: "5XL", qty: 1 },
  ]);
  // y el resumen reconstruido vuelve a validar contra el catálogo
  assert.equal(resolveCart(parsed).length, 2);
});

test("variantsReady refleja si faltan variant IDs", () => {
  const items = resolveCart([{ slug: "great-wave", garment: "tee", size: "M", qty: 1 }]);
  assert.equal(variantsReady(items), false);
  items[0].printifyVariantId = 12345;
  assert.equal(variantsReady(items), true);
});
