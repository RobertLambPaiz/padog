/* ==========================================================================
   PADOG.com — Independent Node.js E-Commerce Backend Server

   Status: the CJ Dropshipping API key in config.json is real and verified
   (exchanges for a real access token). Stripe is NOT connected - there is no
   real payment gateway wired up yet. Checkout below reflects that honestly:
   it records the order intent but does not claim a payment or a real CJ
   fulfillment happened, since neither does.

   Real CJ order submission IS wired up (see the cj-freight/cj-submit admin
   routes near the bottom), but it never fires from /api/checkout — every
   submission requires an admin to pick a shipping method and confirm by
   hand, because it places a real wholesale purchase CJ expects to be paid
   for. It also defaults to CJ's own sandbox mode (config.cj_sandbox_mode)
   until that's explicitly turned off, so nothing real happens until
   someone deliberately flips that switch.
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

// config.json (admin password, API keys), orders.json (customer PII), and
// the content-pipeline data must never be served as static files — block
// them before the static middleware gets a chance to. Server-side code
// still reads them directly via fs.
app.use(['/config.json', '/orders.json', '/data'], (req, res) => res.status(404).end());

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
app.use(['/admin.html', '/content.html', '/api/admin'], requireAdminAuth);

app.use(express.static(path.join(__dirname)));

const CONFIG_PATH = path.join(__dirname, 'config.json');
const ORDERS_PATH = path.join(__dirname, 'orders.json');
const CONTENT_PATH = path.join(__dirname, 'data', 'content-pipeline.json');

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

function getContentPipeline() {
  try {
    return JSON.parse(fs.readFileSync(CONTENT_PATH, 'utf8'));
  } catch (e) {
    return { stages: ['idea', 'imagen', 'video', 'editado', 'publicado'], videos: [] };
  }
}

function saveContentPipeline(data) {
  fs.writeFileSync(CONTENT_PATH, JSON.stringify(data, null, 2));
}

// ---------------------------------------------------------------------
// Instagram Graph API — Content Publishing (schema confirmed against
// Meta's current docs: graph.instagram.com v25.0). Only ever called from
// the admin-only /publish/instagram route below, one video at a time.
// ---------------------------------------------------------------------
const IG_BASE = 'https://graph.instagram.com/v25.0';

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function publishReelToInstagram(videoUrl, caption) {
  const config = getConfig();
  const igId = config.meta_ig_business_id;
  const token = config.meta_access_token;
  if (!igId || !token) {
    throw new Error('Faltan meta_ig_business_id y/o meta_access_token en config.json — todavía no hay cuenta de Meta conectada.');
  }

  // 1. Create the media container.
  const createRes = await fetch(`${IG_BASE}/${igId}/media?` + new URLSearchParams({
    media_type: 'REELS',
    video_url: videoUrl,
    caption: caption || '',
    access_token: token
  }), { method: 'POST' });
  const createJson = await createRes.json();
  if (!createJson.id) throw new Error(`Instagram rechazó el container: ${JSON.stringify(createJson.error || createJson)}`);
  const containerId = createJson.id;

  // 2. Poll processing status — up to ~5 minutes, once per 10s, per Meta's guidance.
  let status = 'IN_PROGRESS';
  for (let i = 0; i < 30; i++) {
    await wait(10000);
    const statusRes = await fetch(`${IG_BASE}/${containerId}?fields=status_code&access_token=${token}`);
    const statusJson = await statusRes.json();
    status = statusJson.status_code;
    if (status === 'FINISHED' || status === 'ERROR' || status === 'EXPIRED') break;
  }
  if (status !== 'FINISHED') {
    throw new Error(`El video no terminó de procesar a tiempo (estado: ${status}). Probá de nuevo en unos minutos.`);
  }

  // 3. Publish the container.
  const publishRes = await fetch(`${IG_BASE}/${igId}/media_publish?` + new URLSearchParams({
    creation_id: containerId,
    access_token: token
  }), { method: 'POST' });
  const publishJson = await publishRes.json();
  if (!publishJson.id) throw new Error(`Instagram rechazó la publicación: ${JSON.stringify(publishJson.error || publishJson)}`);
  return publishJson.id;
}

// ---------------------------------------------------------------------
// CJ Dropshipping — real API integration (schema confirmed against CJ's
// published docs: shopping.html / logistic.html). Nothing here runs on
// its own; it's only ever called from the admin-only routes below, and
// each call is one explicit admin action, never a chain reaction.
// ---------------------------------------------------------------------
const CJ_BASE = 'https://developers.cjdropshipping.com/api2.0/v1';
let cjTokenCache = null;

async function getCJAccessToken() {
  if (cjTokenCache) return cjTokenCache;
  const config = getConfig();
  if (!config.cj_email || !config.cjdropshipping_api_key) {
    throw new Error('Falta cj_email o cjdropshipping_api_key en config.json.');
  }
  const res = await fetch(`${CJ_BASE}/authentication/getAccessToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: config.cj_email, apiKey: config.cjdropshipping_api_key })
  });
  const json = await res.json();
  if (!json.result) throw new Error(`No se pudo autenticar con CJ Dropshipping: ${json.message}`);
  cjTokenCache = json.data.accessToken;
  return cjTokenCache;
}

// A bundle product (like the Explorer Kit) stores cjVid as an array of its
// component vids instead of one vid — expand those into separate line items.
function flattenCJProducts(items) {
  const products = [];
  for (const item of items) {
    const vids = Array.isArray(item.cjVid) ? item.cjVid : [item.cjVid];
    for (const vid of vids) {
      if (vid) products.push({ vid, quantity: item.qty });
    }
  }
  return products;
}

// CJ requires picking a real logisticName (shipping carrier) via this
// freight-calculation call *before* an order can be created with it.
async function getCJFreightOptions(order, shipTo) {
  const token = await getCJAccessToken();
  const res = await fetch(`${CJ_BASE}/logistic/freightCalculate`, {
    method: 'POST',
    headers: { 'CJ-Access-Token': token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      startCountryCode: 'CN', // most CJ items ship from Chinese warehouses; not verified per-SKU
      endCountryCode: shipTo.countryCode,
      zip: shipTo.zip || undefined,
      products: flattenCJProducts(order.items)
    })
  });
  const json = await res.json();
  if (!json.result) throw new Error(`CJ freightCalculate falló: ${json.message}`);
  return json.data || [];
}

function buildCJOrderPayload(order, shipTo, logisticName, isSandbox) {
  return {
    orderNumber: order.id,
    shippingCountryCode: shipTo.countryCode,
    shippingCountry: shipTo.country || shipTo.countryCode,
    shippingProvince: shipTo.province,
    shippingCity: shipTo.city,
    shippingCustomerName: order.customer.name,
    shippingAddress: order.customer.address,
    shippingZip: shipTo.zip || undefined,
    shippingPhone: order.customer.phone || undefined,
    email: order.customer.email,
    logisticName,
    fromCountryCode: 'CN',
    isSandbox: isSandbox ? 1 : 0,
    products: flattenCJProducts(order.items)
  };
}

async function submitCJOrder(order, shipTo, logisticName, isSandbox) {
  const token = await getCJAccessToken();
  const payload = buildCJOrderPayload(order, shipTo, logisticName, isSandbox);
  const res = await fetch(`${CJ_BASE}/shopping/order/createOrderV3`, {
    method: 'POST',
    headers: { 'CJ-Access-Token': token, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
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

// ---------------------------------------------------------------------
// 4. API: Admin — real CJ Dropshipping fulfillment (manual, two steps)
//    Step 1: pick a shipping method for this order's destination.
//    Step 2: confirm and actually submit the order to CJ.
//    Both require admin auth (already enforced above) AND an explicit
//    click for every single order — nothing here is automatic.
// ---------------------------------------------------------------------
app.post('/api/admin/orders/:id/cj-freight', async (req, res) => {
  const order = getOrders().find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ ok: false, message: 'Orden no encontrada.' });

  const shipTo = req.body.shipTo || {};
  if (!shipTo.countryCode) {
    return res.status(400).json({ ok: false, message: 'Falta el código de país de destino (ej: US).' });
  }

  try {
    const options = await getCJFreightOptions(order, shipTo);
    res.json({ ok: true, options });
  } catch (e) {
    res.status(502).json({ ok: false, message: e.message });
  }
});

app.post('/api/admin/orders/:id/cj-submit', async (req, res) => {
  const orders = getOrders();
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ ok: false, message: 'Orden no encontrada.' });

  const { shipTo, logisticName } = req.body;
  if (!shipTo || !shipTo.countryCode || !logisticName) {
    return res.status(400).json({ ok: false, message: 'Faltan datos de envío o el método de logística elegido.' });
  }

  const config = getConfig();
  const isSandbox = config.cj_sandbox_mode !== false; // safe by default — must be set to false on purpose

  try {
    const result = await submitCJOrder(order, shipTo, logisticName, isSandbox);
    if (!result.result) {
      return res.status(502).json({ ok: false, message: `CJ rechazó la orden: ${result.message}` });
    }
    order.fulfillmentStatus = isSandbox
      ? `PRUEBA (sandbox CJ, no es un envío real) — orderId ${result.data.orderId}`
      : `ENVIADO A CJ DROPSHIPPING — orderId ${result.data.orderId}`;
    order.cjOrderId = result.data.orderId;
    saveOrders(orders);
    res.json({ ok: true, message: isSandbox ? 'Enviado en modo sandbox (prueba, no real).' : 'Enviado a CJ Dropshipping.', data: result.data, isSandbox });
  } catch (e) {
    res.status(502).json({ ok: false, message: e.message });
  }
});

// ---------------------------------------------------------------------
// 5. API: Content pipeline — the 100-video tracker (idea -> imagen ->
//    video -> editado -> publicado). Publishing is real once credentials
//    exist in config.json, but every publish is still one explicit click
//    on one specific video — nothing here runs on a schedule or in bulk.
// ---------------------------------------------------------------------
app.get('/api/admin/content', (req, res) => {
  res.json({ ok: true, ...getContentPipeline() });
});

app.patch('/api/admin/content/:n', (req, res) => {
  const data = getContentPipeline();
  const video = data.videos.find(v => v.n === Number(req.params.n));
  if (!video) return res.status(404).json({ ok: false, message: 'Video no encontrado.' });

  const { status, videoUrl, caption } = req.body;
  if (status !== undefined) {
    if (!data.stages.includes(status)) return res.status(400).json({ ok: false, message: 'Estado inválido.' });
    video.status = status;
  }
  if (videoUrl !== undefined) video.videoUrl = videoUrl;
  if (caption !== undefined) video.caption = caption;

  saveContentPipeline(data);
  res.json({ ok: true, video });
});

app.post('/api/admin/content/:n/publish/instagram', async (req, res) => {
  const data = getContentPipeline();
  const video = data.videos.find(v => v.n === Number(req.params.n));
  if (!video) return res.status(404).json({ ok: false, message: 'Video no encontrado.' });
  if (!video.videoUrl) return res.status(400).json({ ok: false, message: 'Este video todavía no tiene una URL pública cargada.' });

  try {
    const mediaId = await publishReelToInstagram(video.videoUrl, video.caption);
    video.platforms.instagram = { status: 'published', mediaId, publishedAt: new Date().toISOString(), error: null };
    video.status = 'publicado';
    saveContentPipeline(data);
    res.json({ ok: true, mediaId });
  } catch (e) {
    video.platforms.instagram = { status: 'error', mediaId: null, publishedAt: null, error: e.message };
    saveContentPipeline(data);
    res.status(502).json({ ok: false, message: e.message });
  }
});

// TikTok and YouTube publishing aren't wired up yet — both need their own
// developer app + OAuth setup first. These routes exist so the admin UI
// has something consistent to call, and fail with a clear message instead
// of a broken button.
app.post('/api/admin/content/:n/publish/tiktok', (req, res) => {
  res.status(501).json({ ok: false, message: 'TikTok todavía no está conectado — falta crear la app de desarrollador y dar de alta las credenciales.' });
});
app.post('/api/admin/content/:n/publish/youtube', (req, res) => {
  res.status(501).json({ ok: false, message: 'YouTube todavía no está conectado — falta crear el proyecto en Google Cloud y dar de alta las credenciales.' });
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
