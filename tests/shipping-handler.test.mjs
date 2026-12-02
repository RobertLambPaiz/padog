import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import handler from "../api/shipping.js";
import { _resetCachesForTests } from "../api/_lib/printify.js";

const API_PRODUCT_ID = "66f0a1b2c3d4e5f6a7b8c9d0";
const mockProduct = {
  id: API_PRODUCT_ID,
  title: "Great Wave Tee",
  external: { id: "35363107", handle: "/product/35363107/great-wave-tee" },
  options: [
    { name: "Colors", type: "color", values: [{ id: 751, title: "Black" }] },
    {
      name: "Sizes",
      type: "size",
      values: [
        { id: 2, title: "S" },
        { id: 3, title: "M" },
      ],
    },
  ],
  variants: [
    { id: 101, title: "Black / S", is_enabled: true, options: [751, 2] },
    { id: 102, title: "Black / M", is_enabled: true, options: [751, 3] },
  ],
};

const goodAddress = {
  name: "Test User",
  email: "test@example.com",
  phone: "+1 323 555 0100",
  address1: "1722 E 115th St",
  city: "Los Angeles",
  state: "CA",
  zip: "90059",
  country: "US",
};
const goodItems = [{ slug: "great-wave", garment: "tee", size: "M", qty: 1 }];

function fakeRes() {
  return {
    statusCode: null,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
}

const realFetch = globalThis.fetch;
let shippingPayload = null;

function installPrintifyMock() {
  shippingPayload = null;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    let body = { message: "not found: " + u };
    let status = 404;
    if (u.endsWith("/shops.json")) {
      body = [{ id: 9999, title: "PADOGS", sales_channel: "padogs.printify.me" }];
      status = 200;
    } else if (u.includes("/products.json?")) {
      body = { data: [mockProduct] };
      status = 200;
    } else if (u.includes(`/products/${API_PRODUCT_ID}.json`)) {
      body = mockProduct;
      status = 200;
    } else if (u.includes("/orders/shipping.json")) {
      shippingPayload = JSON.parse(opts.body);
      body = { standard: 499, express: 1299 };
      status = 200;
    }
    return { ok: status < 300, status, text: async () => JSON.stringify(body) };
  };
}

beforeEach(() => {
  _resetCachesForTests();
  delete process.env.PRINTIFY_API_TOKEN;
  delete process.env.PRINTIFY_SHOP_ID;
  delete process.env.VERCEL_ENV;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  _resetCachesForTests();
  delete process.env.PRINTIFY_API_TOKEN;
  delete process.env.VERCEL_ENV;
});

test("shipping: 405 si no es POST", async () => {
  const res = fakeRes();
  await handler({ method: "GET", body: {} }, res);
  assert.equal(res.statusCode, 405);
});

test("shipping: 400 si falta un campo de dirección", async () => {
  const res = fakeRes();
  await handler(
    { method: "POST", body: { items: goodItems, address: { ...goodAddress, zip: "" } } },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("shipping: 400 si falta el teléfono (Printify lo exige)", async () => {
  const res = fakeRes();
  await handler(
    { method: "POST", body: { items: goodItems, address: { ...goodAddress, phone: "" } } },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("shipping: 400 si el carrito es inválido", async () => {
  const res = fakeRes();
  await handler(
    {
      method: "POST",
      body: { items: [{ slug: "nope", garment: "tee", size: "M", qty: 1 }], address: goodAddress },
    },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("shipping: 503 en producción sin PRINTIFY_API_TOKEN", async () => {
  process.env.VERCEL_ENV = "production";
  const res = fakeRes();
  await handler({ method: "POST", body: { items: goodItems, address: goodAddress } }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, "PRINTIFY_NOT_CONFIGURED");
});

test("shipping: tarifas mock fuera de producción sin token", async () => {
  const res = fakeRes();
  await handler({ method: "POST", body: { items: goodItems, address: goodAddress } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.mock, true);
  assert.equal(res.body.rates[0].amount_cents, 499);
});

test("shipping: tarifas reales con token (shop + variante resueltos vía API)", async () => {
  process.env.PRINTIFY_API_TOKEN = "test-token";
  process.env.VERCEL_ENV = "production";
  installPrintifyMock();
  const res = fakeRes();
  await handler({ method: "POST", body: { items: goodItems, address: goodAddress } }, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(
    res.body.rates.map((r) => [r.method, r.amount_cents]),
    [
      ["standard", 499],
      ["express", 1299],
    ]
  );
  // El payload a Printify llevó el ID de API y el variant_id resuelto (Black / M = 102)
  assert.equal(shippingPayload.line_items[0].variant_id, 102);
  assert.equal(shippingPayload.line_items[0].product_id, API_PRODUCT_ID);
  assert.equal(shippingPayload.address_to.country, "US");
});
