/**
 * POST /api/shipping
 * Body: { items: [{slug, garment, size, qty}], address: {name, email, address1, address2?, city, state, zip, country} }
 * Responde: { rates: [{method, label_es, label_en, amount_cents}], mock?: true }
 *
 * Solo necesita PRINTIFY_API_TOKEN: el shop ID y los variant IDs se
 * resuelven solos vía la API de Printify (ver _lib/printify.js).
 * Sin token responde con tarifas de prueba (mock) SOLO fuera de
 * producción para poder probar el flujo localmente. En producción sin
 * token devuelve 503 con mensaje claro.
 */
import { resolveCart } from "./_lib/catalog.js";
import {
  calculateShipping,
  attachVariantIds,
  isPrintifyConfigured,
  SHIPPING_LABELS,
} from "./_lib/printify.js";

function toPrintifyAddress(address) {
  const parts = String(address.name || "").trim().split(/\s+/);
  return {
    first_name: parts[0] || "",
    last_name: parts.slice(1).join(" ") || "-",
    email: address.email || "",
    phone: address.phone || "",
    address1: address.address1 || "",
    address2: address.address2 || "",
    city: address.city || "",
    region: address.state || "",
    zip: address.zip || "",
    country: (address.country || "US").toUpperCase(),
  };
}

function validateAddress(a) {
  if (!a || typeof a !== "object") return "Falta la dirección";
  const required = ["name", "email", "phone", "address1", "city", "state", "zip", "country"];
  for (const k of required) {
    if (!String(a[k] || "").trim()) return `Falta el campo ${k}`;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a.email)) return "Correo inválido";
  if (!/^[A-Za-z]{2}$/.test(a.country)) return "País inválido (código de 2 letras)";
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método no permitido" });
  }
  try {
    const { items, address } = req.body || {};
    const addrErr = validateAddress(address);
    if (addrErr) return res.status(400).json({ error: addrErr });

    const resolved = resolveCart(items);
    const configured = isPrintifyConfigured();

    if (!configured) {
      if (process.env.VERCEL_ENV === "production") {
        return res.status(503).json({
          error: "El checkout todavía no está configurado. Escríbenos a padogsclub@gmail.com.",
          code: "PRINTIFY_NOT_CONFIGURED",
        });
      }
      // Modo prueba local: tarifas fijas para poder probar el flujo completo.
      return res.status(200).json({
        mock: true,
        rates: [
          { method: "standard", ...labels("standard"), amount_cents: 499 },
          { method: "express", ...labels("express"), amount_cents: 1299 },
        ],
      });
    }

    // Variant IDs resueltos vía API (cacheados en memoria).
    await attachVariantIds(resolved);

    const rates = await calculateShipping({
      lineItems: resolved,
      addressTo: toPrintifyAddress(address),
    });

    const out = Object.keys(SHIPPING_LABELS)
      .filter((m) => typeof rates[m] === "number")
      .map((m) => ({ method: m, ...labels(m), amount_cents: rates[m] }));

    if (out.length === 0) {
      return res.status(422).json({ error: "No hay envío disponible para esa dirección" });
    }
    return res.status(200).json({ rates: out });
  } catch (err) {
    if (err.code === "BAD_CART") return res.status(400).json({ error: err.message });
    console.error("[api/shipping]", err);
    // TEMPORAL (diagnóstico 2026-12-02): expone el detalle del error de
    // Printify para depurar la activación. Quitar tras verificar en vivo.
    return res.status(502).json({
      error: "No se pudo calcular el envío. Inténtalo de nuevo.",
      detail: {
        code: err.code || null,
        status: err.status || null,
        message: String(err.message || "").slice(0, 400),
        data: err.data || null,
      },
    });
  }
}

function labels(method) {
  return {
    label_es: SHIPPING_LABELS[method].es,
    label_en: SHIPPING_LABELS[method].en,
  };
}
