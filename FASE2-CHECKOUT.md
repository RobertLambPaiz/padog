# PADOGS — Fase 2: checkout propio en padogsclub.com

**Fecha:** 2026-12-01 (actualizado 2026-12-02) · **Estado:** claves puestas en Vercel (Printify + Stripe). El shop ID de Printify y los variant IDs **se resuelven solos en tiempo de ejecución** vía la API — ya no hace falta `PRINTIFY_SHOP_ID` ni correr el script de sincronización. Falta la primera compra de prueba real (con `PRINTIFY_AUTO_PRODUCE` sin poner, la orden queda en Printify **sin** enviarse a producción) y el OK de salida de Roberto.
**Decisión de Roberto (2026-12-01):** checkout con API y todo, la mejor experiencia para el cliente; los pagos van a la cuenta de Stripe de **Firepitwall LLC** ("que todo vaya a la LLC para protegerme"); **todo con el estilo PADOGS**.

---

## 1. Arquitectura

```
Cliente en padogsclub.com (sitio estático en Vercel)
  │
  ├─ Carrito (cart.js) — drawer con marca PADOGS, guardado en el navegador
  │
  ├─ checkout.html — datos del cliente + dirección
  │     │
  │     ├─ POST /api/shipping ──► Printify API (tarifas reales de envío)
  │     │
  │     └─ POST /api/checkout ──► Stripe Checkout (página de pago de Stripe
  │                                con logo/colores PADOGS)
  │
  ├─ Stripe cobra ──► webhook POST /api/webhook (firma verificada)
  │                       │
  │                       └─► Printify API: crear orden + enviar a producción
  │                       └─► Correo de confirmación PADOGS (opcional, Resend)
  │
  └─ success.html — confirmación con marca PADOGS (consulta /api/order-status)
     cancel.html  — pago cancelado, carrito intacto
```

**Piezas:**

| Pieza | Archivo | Qué hace |
|---|---|---|
| Carrito | `v1/cart.js` | Estado en localStorage, drawer lateral negro/rojo con dálmata, cantidades, quitar, subtotal. Botón 🛒 en el header. |
| Modal de producto | `v1/index.html` + `v1/app.js` | Selector camiseta/hoodie + tallas S–5XL + "Agregar al carrito" (ya no manda a Printify). |
| Checkout | `v1/checkout.html` + `v1/checkout.js` | Formulario de datos/dirección, cálculo de envío, resumen del pedido, botón de pago. ES/EN. |
| Tarifas | `v1/api/shipping.js` | Pide tarifas reales a Printify (`orders/shipping.json`). |
| Sesión de pago | `v1/api/checkout.js` | Crea la Stripe Checkout Session. **Recalcula precios y envío en el servidor** (nunca confía en el navegador). |
| Webhook | `v1/api/webhook.js` | Verifica firma de Stripe; en `checkout.session.completed` crea la orden en Printify y la manda a producción. |
| Estado | `v1/api/order-status.js` | Para success.html: estado del pago + orden de Printify. |
| Catálogo servidor | `v1/api/_lib/catalog.js` | Precios ($27.99/$49.99) + IDs de producto de Printify. Los variant IDs se resuelven en tiempo de ejecución (ver siguiente fila). |
| Cliente Printify | `v1/api/_lib/printify.js` | Envío, crear orden, enviar a producción, buscar orden. **Resuelve solo** el shop ID (`GET /v1/shops.json`, elige la tienda PADOGS) y los variant IDs por talla (`GET .../products/{id}.json`, prefiere la variante negra), con caché en memoria. `PRINTIFY_SHOP_ID` queda solo como override opcional. |
| Sincronización *(opcional)* | `v1/scripts/sync-printify-catalog.mjs` | Ya **no es necesaria**: los variant IDs se resuelven solos. Queda como respaldo para fijarlos estáticamente en `catalog.js` si algún día se quiere. |
| Correo | `v1/emails/order-confirmation.html` | Plantilla con marca PADOGS (el webhook la genera y envía vía Resend si hay clave). |

**Por qué Stripe Checkout (página hospedada) y no Payment Element:** es la mejor relación experiencia/seguridad para esta fase — Stripe maneja tarjeta, Apple Pay/Google Pay, validación y fraude; nosotros no tocamos datos de tarjeta (cero carga PCI). La página de pago lleva el logo, colores y tipografía PADOGS (ver §5). El cliente sale un momento a `checkout.stripe.com`, pero con la identidad de la marca puesta. Payment Element (pago sin salir de la página) queda como mejora futura si el volumen lo justifica.

**Idempotencia y reintentos:** la orden de Printify se crea con `external_id` = ID de la sesión de Stripe. Si Stripe reintenta el webhook, primero buscamos una orden con ese `external_id` y no duplicamos. Si Printify falla, el webhook responde 500 y Stripe reintenta solo (hasta 3 días). Los logs quedan en Vercel (Deployments → Functions → Logs).

**Impuestos (recomendación): Stripe Tax.** Ya está cableado detrás de `STRIPE_TAX_ENABLED`. Hay que activarlo en el dashboard de Stripe (Billing → Tax) y registrar dónde cobra impuesto la LLC (California para empezar). Stripe Tax cobra ~0.5% por transacción con impuesto calculado. **No encenderlo hasta tener el registro fiscal**; mientras tanto, el checkout dice "los impuestos, si aplican, se calculan al pagar" solo si está activo — si no, no se cobra impuesto (decisión de Roberto con su contador).

---

## 2. Variables de entorno (las pone Roberto en Vercel)

En Vercel → proyecto **padogs** → Settings → Environment Variables (Production + Preview):

| Variable | Qué es | De dónde sale |
|---|---|---|
| `PRINTIFY_API_TOKEN` | Token de la API de Printify | Printify → tu cuenta → Settings → API → generar token |
| `PRINTIFY_SHOP_ID` *(opcional)* | Override del ID de la tienda. **No hace falta**: sin ella, el servidor lo resuelve solo vía `GET /v1/shops.json` (elige la tienda PADOGS) | — |
| `PRINTIFY_AUTO_PRODUCE` | Solo el valor exacto `true` manda la orden a producción automáticamente. **Sin poner (o cualquier otro valor) la orden se crea en Printify en estado on-hold y NO se imprime** — así debe estar para la primera prueba real | — |
| `STRIPE_SECRET_KEY` | Clave secreta de Stripe de Firepitwall LLC (`sk_live_…` o `sk_test_…` en pruebas) | Stripe Dashboard → Developers → API keys |
| `STRIPE_PUBLISHABLE_KEY` | Clave pública (`pk_…`) — hoy no la usa el front, queda para el futuro | Stripe Dashboard → Developers → API keys |
| `STRIPE_WEBHOOK_SECRET` | Secreto de firma del webhook (`whsec_…`) | Stripe Dashboard → Developers → Webhooks (ver §4) |
| `STRIPE_TAX_ENABLED` | `true` solo con Stripe Tax activado y registro fiscal | — |
| `SITE_URL` | `https://padogsclub.com` | — |
| `RESEND_API_KEY` *(opcional)* | Para el correo de confirmación con marca PADOGS | resend.com → API Keys (dominio verificado) |
| `EMAIL_FROM` *(opcional)* | Remitente, ej. `PADOGS <pedidos@padogsclub.com>` | — |

Sin estas variables, el sitio en producción responde "checkout no configurado" y el checkout ofrece comprar en la tienda Printify (padogs.printify.me) como respaldo. Nada se rompe.

---

## 3. Pasos de Roberto (una sola vez)

### 3.1 Token de Printify (≈2 min)
1. Entra a **printify.com** con tu cuenta.
2. Menú de tu cuenta (arriba a la derecha) → **Settings** → pestaña **API**.
3. **Generate** / crea un token nuevo, cópialo (solo se muestra una vez).
4. Pégalo en Vercel como `PRINTIFY_API_TOKEN` (paso 3.3). **Nunca lo pegues en el chat.**

### 3.2 ID de la tienda — automático, nada que hacer
El servidor encuentra solo la tienda PADOGS con el token (`GET /v1/shops.json`). Solo si algún día la cuenta tuviera varias tiendas y eligiera mal, se puede fijar `PRINTIFY_SHOP_ID` en Vercel como override (el ID se ve con `PRINTIFY_API_TOKEN=tu_token node scripts/sync-printify-catalog.mjs --list-shops`).

### 3.3 Variables en Vercel
1. **vercel.com** → proyecto **padogs** → **Settings** → **Environment Variables**.
2. Agrega cada variable de la tabla (Production y Preview).
3. **Deployments** → último despliegue → **Redeploy** para que tome las variables.

### 3.4 Variant IDs — automáticos, nada que hacer
El servidor resuelve solo el variant ID de cada talla vía la API de Printify (y lo cachea en memoria). El script `scripts/sync-printify-catalog.mjs` ya no es necesario; queda como respaldo opcional por si algún día se quieren fijar los IDs en el código.

### 3.5 Webhook de Stripe
1. **Stripe Dashboard** (cuenta Firepitwall LLC) → **Developers** → **Webhooks** → **Add endpoint**.
2. URL: `https://padogsclub.com/api/webhook`
3. Eventos: `checkout.session.completed` (y opcional `checkout.session.async_payment_succeeded`).
4. Al crearlo, copia el **Signing secret** (`whsec_…`) → variable `STRIPE_WEBHOOK_SECRET` en Vercel → Redeploy.

### 3.6 Marca en Stripe (para que el pago se vea PADOGS)
Además del logo/colores que ya manda el código en cada sesión:
1. Stripe Dashboard → **Settings** → **Branding**: sube el dálmata como logo/icono, color de marca `#e03c31`, fondo `#050505`.
2. **Settings → Emails**: activa "Successful payments" para que Stripe mande recibos (llevan la marca del paso 1). El correo propio PADOGS (Resend) es opcional y va además.
3. **Settings → Public details**: nombre del negocio "PADOGS", sitio padogsclub.com, correo padogsclub@gmail.com (así sale en el estado de cuenta del cliente).

---

## 4. Modo de prueba (antes de cobrar de verdad)

1. En Stripe usa las **claves de prueba** (`sk_test_…` / `pk_test_…`) en Vercel (Preview) y crea el webhook de prueba apuntando a la URL de Preview.
2. Deja `PRINTIFY_AUTO_PRODUCE` **sin poner** → las órdenes se crean en Printify pero quedan en **on-hold, sin imprimirse**. Bórralas desde el panel de Printify al terminar.
   ⚠️ **Ojo con la aprobación automática de la tienda:** las tiendas nuevas de Printify traen aprobación automática (24 h) — una orden en on-hold puede mandarse sola a producción después de 24 h. Para control total: en Printify → tienda PADOGS → Settings → **Order approval** → poner **Manual**. Así ninguna orden se imprime sin que la mandemos (o sin que Roberto la apruebe en el panel).
3. Compra de prueba con la tarjeta de Stripe `4242 4242 4242 4242`, cualquier fecha futura y CVC.
4. Verifica: pago en Stripe (modo test) → orden creada en Printify (on-hold) → página de éxito muestra el pedido → correo de confirmación (si Resend está activo).
5. Al pasar a producción: claves `sk_live_…`, webhook live, y `PRINTIFY_AUTO_PRODUCE=true` en Vercel (con Redeploy).

**Local (sin claves):** el servidor de prueba responde tarifas mock ($4.99 / $12.99) y el flujo completo de carrito/checkout se puede recorrer en el navegador. El pago real solo funciona con claves de Stripe.

---

## 5. Checklist de salida a producción

- [x] `PRINTIFY_API_TOKEN` en Vercel (el shop ID se resuelve solo; `PRINTIFY_SHOP_ID` no hace falta)
- [x] Variant IDs resueltos solos vía API (sin script de sincronización)
- [x] `STRIPE_SECRET_KEY` (live, Firepitwall LLC) en Vercel
- [x] Webhook live creado en Stripe → `STRIPE_WEBHOOK_SECRET` en Vercel
- [ ] Branding de Stripe configurado (logo dálmata, colores, nombre PADOGS)
- [ ] Aprobación de órdenes de la tienda PADOGS en **Manual** (Printify → Settings → Order approval) para que nada se imprima solo
- [ ] Compra de prueba completa (orden on-hold en Printify verificada, sin enviar a producción)
- [ ] `PRINTIFY_AUTO_PRODUCE=true` y claves live
- [ ] Compra real pequeña de verificación (ej. 1 camiseta) y reembolso si se quiere
- [ ] Decisión de impuestos tomada (Stripe Tax sí/no) con el contador
- [ ] La tienda Pop-Up (padogs.printify.me) sigue viva como respaldo — no se toca
- [ ] OK de Roberto para desplegar

---

## 6. Notas de operación

- **Reembolsos:** se hacen desde Stripe (Payments → Refund). Si la orden ya entró a producción en Printify, el costo de producción no se recupera — revisar antes de reembolsar.
- **Soporte al cliente:** los pedidos se ven en Printify (Orders) y en Stripe (Payments); se cruzan por el `external_id` (= ID de sesión de Stripe) o por el correo del cliente.
- **Si una orden pagada no aparece en Printify:** revisar en Vercel → Functions → Logs el webhook de esa hora; Stripe reintenta solo. Último recurso: crear la orden a mano en Printify con los datos del pago en Stripe.
- **Precios:** viven en `api/_lib/catalog.js` (servidor) y en `products.json`/`cart.js` (pantalla). Si cambian, cambiar en los tres y redesplegar.
- **Nuevos diseños/colecciones:** agregar el diseño a `products.json` + `catalog.js` con su ID de Printify y desplegar (los variant IDs se resuelven solos).
- **Pruebas del código:** `cd ~/workspace/padog-web/v1 && npm test` (33 pruebas: catálogo, resolvers de Printify con API simulada —shop ID, ID de API del producto y variant IDs—, handler de envío y webhook con firma real de Stripe). Deben estar todas en verde antes de subir cambios.
