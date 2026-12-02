/**
 * GET /api/config — Configuración pública para el navegador.
 * Devuelve la clave publicable de Stripe (es pública, segura de exponer).
 * Así el front-end sigue automáticamente el modo (prueba/real) de Vercel.
 */
export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método no permitido" });
  }
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
  if (!publishableKey) {
    return res.status(503).json({ error: "Stripe no configurado" });
  }
  return res.status(200).json({ publishableKey });
}
