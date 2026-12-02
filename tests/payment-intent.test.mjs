import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import handler, { computeAmountCents } from "../api/payment-intent.js";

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

const goodAddress = {
  name: "Test User",
  email: "test@example.com",
  phone: "(323) 532-1367",
  address1: "1722 E 115th St",
  city: "Los Angeles",
  state: "CA",
  zip: "90059",
  country: "US",
};
const goodItems = [{ slug: "great-wave", garment: "tee", size: "M", qty: 1 }];

beforeEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.PRINTIFY_API_TOKEN;
  delete process.env.VERCEL_ENV;
});

afterEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.PRINTIFY_API_TOKEN;
  delete process.env.VERCEL_ENV;
});

test("payment-intent: 405 si no es POST", async () => {
  const res = fakeRes();
  await handler({ method: "GET", body: {} }, res);
  assert.equal(res.statusCode, 405);
});

test("payment-intent: 400 si faltan datos del cliente", async () => {
  const res = fakeRes();
  await handler(
    { method: "POST", body: { items: goodItems, address: { name: "X" }, shipping: { method: "standard" } } },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("payment-intent: 400 si el método de envío es inválido", async () => {
  const res = fakeRes();
  await handler(
    { method: "POST", body: { items: goodItems, address: goodAddress, shipping: { method: "teletransporte" } } },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("payment-intent: 400 si el carrito trae un producto desconocido", async () => {
  const res = fakeRes();
  await handler(
    {
      method: "POST",
      body: {
        items: [{ slug: "no-existe", garment: "tee", size: "M", qty: 1 }],
        address: goodAddress,
        shipping: { method: "standard" },
      },
    },
    res
  );
  assert.equal(res.statusCode, 400);
});

test("payment-intent: sin claves de Stripe → 503 claro (no cobra nada)", async () => {
  const res = fakeRes();
  await handler(
    {
      method: "POST",
      body: { items: goodItems, address: goodAddress, shipping: { method: "standard", amount_cents: 499 } },
    },
    res
  );
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.code, "STRIPE_NOT_CONFIGURED");
});

test("computeAmountCents: productos + envío", () => {
  const resolved = [
    { unitPriceCents: 2799, qty: 2 },
    { unitPriceCents: 4999, qty: 1 },
  ];
  assert.equal(computeAmountCents(resolved, 535), 2799 * 2 + 4999 + 535);
});
