/* ==========================================================================
   PADOG.com — Independent Node.js E-Commerce Backend Server

   Status: the CJ Dropshipping API key in config.json is real and verified
   (exchanges for a real access token). Stripe is NOT connected - there is no
   real payment gateway wired up yet. Checkout below reflects that honestly:
   it records the order intent but does not claim a payment or a real CJ
   fulfillment happened, since neither does. Wiring up real charges/real CJ
   order submission is a deliberate next step, not something to flip on
   silently, since both move real money.
   ========================================================================== */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 8990;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// config.json (admin password, API keys) and orders.json (customer PII) must
// never be served as static files — block them before the static middleware
// gets a chance to. Server-side code still reads them directly via fs.
app.use(['/config.json', '/orders.json'], (req, res) => res.status(404).end());

// admin.html and every /api/admin/* route show customer PII and store
// secrets - previously reachable by anyone with the URL, no password check
// anywhere. Gate them with HTTP Basic Auth against config.admin_password.
function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');
  const decoded = scheme === 'Basic' && encoded ? Buffer.from(encoded, 'base64').toString('utf8') : '';
  const password = decoded.split(':').slice(1).join(':');
  if (password && password === getConfig().admin_password) return next();
  res.set('WWW-Authenticate', 'Basic realm="PADOG Admin"');
  return res.status(401).send('Autenticación requerida.');
}
app.use(['/admin.html', '/api/admin'], requireAdminAuth);

app.use(express.static(path.join(__dirname)));

const CONFIG_PATH = path.join(__dirname, 'config.json');
const ORDERS_PATH = path.join(__dirname, 'orders.json');

function getConfig() {
  try {
    const data = fs.readFileSync(CONFIG_PATH, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return {};
  }
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

function getOrders() {
  try {
    const data = fs.readFileSync(ORDERS_PATH, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

function saveOrders(orders) {
  fs.writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2));
}

// NOT a real CJ Dropshipping call. Building this out for real would mean
// placing an actual wholesale order CJ expects to be paid for - that needs
// an explicit go-ahead, not something to wire up silently. This just
// records what a real payload *would* look like, for when that's ready.
function buildCJOrderPayload(order) {
  return {
    orderNumber: order.id,
    shippingCountryCode: "US",
    shippingAddress: order.customer.address,
    shippingCustomerName: order.customer.name,
    shippingPhone: order.customer.phone || null,
    products: order.items.map(item => ({
      vid: item.cjSku || null,
      quantity: item.qty
    }))
  };
}

// ---------------------------------------------------------------------
// 1. API: Process New Customer Order & Auto-Fulfill to Dropshipper
// ---------------------------------------------------------------------
app.post('/api/checkout', async (req, res) => {
  const { customer, items, paymentMethod } = req.body;
  const config = getConfig();

  if (!customer || !customer.name || !customer.email || !customer.address) {
    return res.status(400).json({ ok: false, message: 'Faltan datos del cliente.' });
  }

  if (!items || items.length === 0) {
    return res.status(400).json({ ok: false, message: 'El carrito está vacío.' });
  }

  const subtotal = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const shipping = subtotal >= (config.free_shipping_min || 50.00) ? 0 : (config.shipping_flat_rate || 4.99);
  const total = subtotal + shipping;

  const newOrderId = `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  // Kept for when real CJ submission is wired up - not sent anywhere yet.
  const cjPayload = buildCJOrderPayload({ id: newOrderId, customer, items });

  const newOrder = {
    id: newOrderId,
    createdAt: new Date().toISOString(),
    customer: {
      name: customer.name,
      email: customer.email,
      phone: customer.phone || 'No especificado',
      address: customer.address
    },
    items: items,
    subtotal: subtotal,
    shipping: shipping,
    total: total,
    paymentStatus: 'PENDIENTE — Stripe no está conectado todavía, no se cobró nada real',
    fulfillmentStatus: 'PENDIENTE — no se envió a CJ Dropshipping todavía',
    cjOrderId: null,
    trackingNumber: null,
    trackingUrl: null
  };

  const orders = getOrders();
  orders.unshift(newOrder);
  saveOrders(orders);

  console.log(`[PADOG] Orden de prueba ${newOrderId} registrada para ${customer.name} (sin pago ni envío real todavía).`);

  res.json({
    ok: true,
    message: 'Pedido registrado. Esto es una prueba: todavía no se procesó ningún pago real ni se envió a CJ Dropshipping.',
    order: newOrder
  });
});

// ---------------------------------------------------------------------
// 2. API: Admin Get Orders List
// ---------------------------------------------------------------------
app.get('/api/admin/orders', (req, res) => {
  const orders = getOrders();
  res.json({ ok: true, orders: orders });
});

// ---------------------------------------------------------------------
// 3. API: Admin Get/Update Settings
// ---------------------------------------------------------------------
app.get('/api/admin/config', (req, res) => {
  const config = getConfig();
  res.json({ ok: true, config: config });
});

app.post('/api/admin/config', (req, res) => {
  const newConfig = req.body;
  saveConfig(newConfig);
  res.json({ ok: true, message: 'Configuración de control actualizada con éxito.' });
});

// Start Server
app.listen(PORT, () => {
  const key = getConfig().cjdropshipping_api_key || '';
  const masked = key ? `${'•'.repeat(Math.max(key.length - 4, 0))}${key.slice(-4)}` : '(no configurada)';
  console.log(`=======================================================`);
  console.log(`🐕 PADOG.com Backend running on port ${PORT}`);
  console.log(`🔑 CJ API Key: ${masked}`);
  console.log(`🌐 Store URL: http://localhost:${PORT}`);
  console.log(`🔑 Admin Panel: http://localhost:${PORT}/admin.html (requiere contraseña)`);
  console.log(`=======================================================`);
});
