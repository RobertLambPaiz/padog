import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  pickPadogsShop,
  resolveShopId,
  resolveVariantId,
  attachVariantIds,
  variantSize,
  variantColor,
  _resetCachesForTests,
} from "../api/_lib/printify.js";

// Producto de prueba con la forma real de la API de Printify.
const mockProduct = {
  id: "35363107",
  title: "Great Wave Tee",
  options: [
    {
      name: "Colors",
      type: "color",
      values: [
        { id: 751, title: "Black", colors: ["#000000"] },
        { id: 752, title: "White", colors: ["#ffffff"] },
      ],
    },
    {
      name: "Sizes",
      type: "size",
      values: [
        { id: 2, title: "S" },
        { id: 3, title: "M" },
        { id: 4, title: "L" },
        { id: 5, title: "XL" },
      ],
    },
  ],
  variants: [
    { id: 101, title: "Black / S", is_enabled: true, options: [751, 2] },
    { id: 102, title: "Black / M", is_enabled: true, options: [751, 3] },
    { id: 103, title: "Black / L", is_enabled: true, options: [751, 4] },
    { id: 201, title: "White / M", is_enabled: true, options: [752, 3] },
    { id: 104, title: "Black / XL", is_enabled: false, options: [751, 5] },
  ],
};

const mockShops = [
  { id: 1111, title: "Firepitwall", sales_channel: "firepitwall.printify.me" },
  { id: 9999, title: "PADOGS", sales_channel: "padogs.printify.me" },
];

let fetchCalls = [];
const realFetch = globalThis.fetch;

function installMockFetch(handler) {
  fetchCalls = [];
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    fetchCalls.push({ url: u, method: opts.method || "GET" });
    const { status = 200, body } = handler(u, opts) || {
      status: 404,
      body: { message: "not found: " + u },
    };
    return { ok: status < 300, status, text: async () => JSON.stringify(body) };
  };
}

function defaultPrintifyHandler(url) {
  if (url.endsWith("/shops.json")) return { body: mockShops };
  if (url.includes("/products/35363107.json")) return { body: mockProduct };
  return null;
}

beforeEach(() => {
  _resetCachesForTests();
  process.env.PRINTIFY_API_TOKEN = "test-token";
  delete process.env.PRINTIFY_SHOP_ID;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  _resetCachesForTests();
  delete process.env.PRINTIFY_API_TOKEN;
  delete process.env.PRINTIFY_SHOP_ID;
});

test("pickPadogsShop elige por sales_channel padogs.printify.me", () => {
  assert.equal(pickPadogsShop(mockShops).id, 9999);
});

test("pickPadogsShop elige por título exacto PADOGS", () => {
  const shops = [
    { id: 1, title: "Otra tienda", sales_channel: "disconnected" },
    { id: 2, title: "PADOGS", sales_channel: "disconnected" },
  ];
  assert.equal(pickPadogsShop(shops).id, 2);
});

test("pickPadogsShop: única tienda como fallback; null si no hay match", () => {
  assert.equal(pickPadogsShop([{ id: 7, title: "X", sales_channel: "y" }]).id, 7);
  assert.equal(
    pickPadogsShop([
      { id: 1, title: "A", sales_channel: "a" },
      { id: 2, title: "B", sales_channel: "b" },
    ]),
    null
  );
  assert.equal(pickPadogsShop([]), null);
  assert.equal(pickPadogsShop(null), null);
});

test("resolveShopId usa PRINTIFY_SHOP_ID como override sin llamar la API", async () => {
  process.env.PRINTIFY_SHOP_ID = "4242";
  installMockFetch(() => {
    throw new Error("no debería llamar fetch");
  });
  assert.equal(await resolveShopId(), "4242");
  assert.equal(fetchCalls.length, 0);
});

test("resolveShopId resuelve vía API y cachea (una sola llamada)", async () => {
  installMockFetch(defaultPrintifyHandler);
  assert.equal(await resolveShopId(), "9999");
  assert.equal(await resolveShopId(), "9999");
  assert.equal(fetchCalls.filter((c) => c.url.endsWith("/shops.json")).length, 1);
});

test("resolveShopId lanza PRINTIFY_SHOP_NOT_FOUND si no hay tienda PADOGS", async () => {
  installMockFetch(() => ({
    body: [
      { id: 1, title: "A", sales_channel: "a" },
      { id: 2, title: "B", sales_channel: "b" },
    ],
  }));
  await assert.rejects(() => resolveShopId(), (e) => e.code === "PRINTIFY_SHOP_NOT_FOUND");
});

test("variantSize/variantColor leen las opciones del producto", () => {
  const v = mockProduct.variants[1]; // Black / M
  assert.equal(variantSize(v, mockProduct), "M");
  assert.equal(variantColor(v, mockProduct), "black");
});

test("variantSize cae al título si no hay opciones", () => {
  const bare = { variants: [{ id: 1, title: "Black / 2XL" }] };
  assert.equal(variantSize(bare.variants[0], bare), "2XL");
  assert.equal(variantColor(bare.variants[0], bare), "black");
});

test("resolveVariantId prefiere la variante negra de la talla", async () => {
  installMockFetch(defaultPrintifyHandler);
  // M existe en Black (102) y White (201) → debe elegir Black
  assert.equal(await resolveVariantId("35363107", "M"), 102);
  assert.equal(await resolveVariantId("35363107", "S"), 101);
});

test("resolveVariantId ignora variantes deshabilitadas y cachea el producto", async () => {
  installMockFetch(defaultPrintifyHandler);
  assert.equal(await resolveVariantId("35363107", "XL"), null); // XL está deshabilitada
  await resolveVariantId("35363107", "L");
  const productCalls = fetchCalls.filter((c) => c.url.includes("/products/35363107.json"));
  assert.equal(productCalls.length, 1); // cacheado
});

test("attachVariantIds rellena los IDs y lanza VARIANT_NOT_FOUND si no puede", async () => {
  installMockFetch(defaultPrintifyHandler);
  const items = [
    { printifyProductId: "35363107", size: "M", printifyVariantId: null },
    { printifyProductId: "35363107", size: "L", printifyVariantId: 555 }, // ya tiene: no tocar
  ];
  await attachVariantIds(items);
  assert.equal(items[0].printifyVariantId, 102);
  assert.equal(items[1].printifyVariantId, 555);

  await assert.rejects(
    () => attachVariantIds([{ printifyProductId: "35363107", size: "5XL", printifyVariantId: null }]),
    (e) => e.code === "VARIANT_NOT_FOUND"
  );
});
