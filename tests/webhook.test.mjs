import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import Stripe from "stripe";
import handler from "../api/webhook.js";
import { _resetCachesForTests } from "../api/_lib/printify.js";

const WEBHOOK_SECRET = "whsec_test_secret_for_unit_tests";
const stripeForSigning = new Stripe("sk_test_dummy");

const API_PRODUCT_ID = "66f0a1b2c3d4e5f6a7b8c9d0";
const mockProduct = {
  id: API_PRODUCT_ID,
  title: "Great Wave Tee",
  external: { id: "35363107", handle: "/product/35363107/great-wave-tee" },
  options: [
    { name: "Colors", type: "color", values: [{ id: 751, title: "Black" }] },
    { name: "Sizes", type: "size", values: [{ id: 3, title: "M" }] },
  ],
  variants: [{ id: 102, title: "Black / M", is_enabled: true, options: [751, 3] }],
};

function makePayload(sessionId = "cs_test_123") {
  return JSON.stringify({
    id: "evt_test_1",
    type: "checkout.session.completed",
    data: {
      object: {
        id: sessionId,
        payment_status: "paid",
        amount_total: 3298,
        customer_email: "test@example.com",
        metadata: {
          cart: "great-wave|tee|M|x1",
          shipping_method: "standard",
          shipping_cents: "499",
          address: JSON.stringify({
            name: "Test User",
            email: "test@example.com",
            phone: "",
            address1: "1722 E 115th St",
            address2: "",
            city: "Los Angeles",
            state: "CA",
            zip: "90059",
            country: "US",
          }),
          lang: "es",
        },
      },
    },
  });
}

function fakeReq(payload, signature, method = "POST") {
  const req = new EventEmitter();
  req.method = method;
  req.headers = { "stripe-signature": signature };
  setImmediate(() => {
    req.emit("data", Buffer.from(payload));
    req.emit("end");
  });
  return req;
}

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
let calls = [];

function installPrintifyMock({ existingOrders = [] } = {}) {
  calls = [];
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    const method = opts.method || "GET";
    calls.push({ url: u, method });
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
    } else if (u.includes("/orders.json?") && method === "GET") {
      body = { data: existingOrders };
      status = 200;
    } else if (u.endsWith("/orders.json") && method === "POST") {
      body = { id: "order_abc123" };
      status = 200;
    } else if (u.includes("/send_to_production.json")) {
      body = { id: "order_abc123" };
      status = 202;
    }
    return { ok: status < 300, status, text: async () => JSON.stringify(body) };
  };
}

function sign(payload) {
  return stripeForSigning.webhooks.generateTestHeaderString({
    payload,
    secret: WEBHOOK_SECRET,
  });
}

beforeEach(() => {
  _resetCachesForTests();
  process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
  process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;
  process.env.PRINTIFY_API_TOKEN = "test-token";
  delete process.env.PRINTIFY_SHOP_ID;
  delete process.env.PRINTIFY_AUTO_PRODUCE;
  delete process.env.RESEND_API_KEY;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  _resetCachesForTests();
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_WEBHOOK_SECRET;
  delete process.env.PRINTIFY_API_TOKEN;
  delete process.env.PRINTIFY_AUTO_PRODUCE;
});

test("webhook: 405 si no es POST", async () => {
  const res = fakeRes();
  await handler(fakeReq("{}", "x", "GET"), res);
  assert.equal(res.statusCode, 405);
});

test("webhook: firma inválida → 400 y no crea orden", async () => {
  installPrintifyMock();
  const payload = makePayload();
  const res = fakeRes();
  await handler(fakeReq(payload, "t=1,v1=deadbeef"), res);
  assert.equal(res.statusCode, 400);
  assert.equal(calls.filter((c) => c.method === "POST" && c.url.endsWith("/orders.json")).length, 0);
});

test("webhook: pago válido crea la orden y NO la manda a producción (AUTO_PRODUCE sin poner)", async () => {
  installPrintifyMock();
  const payload = makePayload();
  const res = fakeRes();
  await handler(fakeReq(payload, sign(payload)), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.printify_order, "order_abc123");
  assert.equal(res.body.sent_to_production, false);
  assert.equal(
    calls.filter((c) => c.url.includes("/send_to_production.json")).length,
    0,
    "no debe llamar send_to_production"
  );
});

test("webhook: con PRINTIFY_AUTO_PRODUCE=true sí manda a producción", async () => {
  process.env.PRINTIFY_AUTO_PRODUCE = "true";
  installPrintifyMock();
  const payload = makePayload();
  const res = fakeRes();
  await handler(fakeReq(payload, sign(payload)), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.sent_to_production, true);
  assert.equal(calls.filter((c) => c.url.includes("/send_to_production.json")).length, 1);
});

test("webhook: orden duplicada (mismo external_id) → 200 sin crear otra", async () => {
  installPrintifyMock({ existingOrders: [{ id: "order_existing", external_id: "cs_test_123" }] });
  const payload = makePayload();
  const res = fakeRes();
  await handler(fakeReq(payload, sign(payload)), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.duplicate, true);
  assert.equal(res.body.printify_order, "order_existing");
  assert.equal(calls.filter((c) => c.method === "POST" && c.url.endsWith("/orders.json")).length, 0);
});

test("webhook: payment_intent.succeeded con metadata PADOGS crea la orden", async () => {
  installPrintifyMock();
  const payload = JSON.stringify({
    id: "evt_test_pi",
    type: "payment_intent.succeeded",
    data: {
      object: {
        id: "pi_test_456",
        amount: 3288,
        amount_received: 3288,
        receipt_email: "test@example.com",
        metadata: {
          cart: "great-wave|tee|M|x1",
          shipping_method: "economy",
          shipping_cents: "489",
          address: JSON.stringify({
            name: "Test User",
            email: "test@example.com",
            phone: "(323) 532-1367",
            address1: "1722 E 115th St",
            address2: "",
            city: "Los Angeles",
            state: "CA",
            zip: "90059",
            country: "US",
          }),
          lang: "es",
        },
      },
    },
  });
  const res = fakeRes();
  await handler(fakeReq(payload, sign(payload)), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.printify_order, "order_abc123");
  assert.equal(res.body.sent_to_production, false);
});

test("webhook: payment_intent.succeeded SIN metadata PADOGS se ignora (no duplica)", async () => {
  installPrintifyMock();
  const payload = JSON.stringify({
    id: "evt_test_pi2",
    type: "payment_intent.succeeded",
    data: {
      object: {
        id: "pi_test_789",
        amount: 3288,
        amount_received: 3288,
        receipt_email: "test@example.com",
        metadata: { cart: "great-wave|tee|M|x1", shipping_method: "economy" },
      },
    },
  });
  const res = fakeRes();
  await handler(fakeReq(payload, sign(payload)), res);
  assert.equal(res.statusCode, 200);
  assert.ok(res.body.ignored);
  assert.equal(calls.filter((c) => c.method === "POST" && c.url.endsWith("/orders.json")).length, 0);
});
