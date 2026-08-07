// Generates/resets data/content-pipeline.json — the 100-video production
// tracker (idea -> imagen -> video -> editado -> publicado). Re-running
// this overwrites all rows, so it only touches fields a human wouldn't
// have already filled in by hand (status/videoUrl/caption/platform state).
// Run with: node scripts/seed-content-pipeline.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, '..', 'data', 'content-pipeline.json');

const PRODUCTS = [
  { id: 'arnes', short: 'arnés anti-tirones', painFull: 'tu perro tira tan fuerte que te arrastra en cada cuadra', benefit: 'reparte la fuerza en 3 puntos de enganche y deja de ahorcarlo' },
  { id: 'botella', short: 'botella HydroGo', painFull: 'salís a caminar y no tenés cómo darle agua a mitad de paseo', benefit: 'se pliega en el bolsillo y se abre como bebedero en 2 segundos' },
  { id: 'pawclean', short: 'limpiapatas PawClean', painFull: 'vuelve del parque con las cuatro patas embarradas y ensucia toda la casa', benefit: 'mete la pata en el vaso, gira, y sale limpia sin bañarlo entero' },
  { id: 'duo', short: 'comedero doble PaDog Duo', painFull: 'cargar el plato de agua y el de comida por separado te complica cada salida', benefit: 'un solo set plegable con los dos comederos juntos' },
  { id: 'slowfeeder', short: 'comedero lento SlowFeeder', painFull: 'come tan rápido que se atraganta o vomita apenas termina', benefit: 'los relieves de cerámica lo obligan a comer despacio' },
  { id: 'correa', short: 'correa PaDog Runner', painFull: 'la correa barata se deshilacha o se le suelta el broche a mitad de paseo', benefit: 'nylon resistente con un enganche que no se abre solo' },
  { id: 'lentes', short: 'lentes SunShield', painFull: 'el viento y la tierra le lastiman los ojos arriba de la moto o con la cabeza afuera del auto', benefit: 'lente transparente que protege sin taparle la vista' },
  { id: 'safenail', short: 'esmeril SafeNail', painFull: 'cortarle las uñas es una pelea porque le tenés miedo a lastimarlo', benefit: 'lima en vez de cortar, así no hay riesgo de dar en la vena' },
  { id: 'groom', short: 'cepillo Groom Brush', painFull: 'el pelo suelto termina pegado en el sillón, la ropa y toda la casa', benefit: 'lo saca en el cepillo sin lastimarle la piel' },
  { id: 'clean-teeth', short: 'pasta dental CleanTeeth', painFull: 'tiene aliento fuerte y sarro que el cepillo normal no saca', benefit: 'una pasta enzimática pensada para su boca, no para la tuya' },
  { id: 'travelmat', short: 'manta TravelMat', painFull: 'no tenés dónde hacerlo descansar limpio cuando paran afuera', benefit: 'se pliega en segundos y lo aísla del piso frío o caliente' },
  { id: 'explorer', short: 'Explorer Kit', painFull: 'terminás comprando cada accesorio del paseo por separado, más caro y de a poco', benefit: 'los 4 esenciales del paseo — arnés, botella, limpiapatas y lentes — en un combo con descuento' },
];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const ANGLES = [
  { id: 'problema', label: 'Problema → Solución', hook: (p) => `¿${cap(p.painFull)}? Con el ${p.short}, ${p.benefit}.` },
  { id: 'pov', label: 'POV', hook: (p) => `POV: ${cap(p.painFull)}. Hasta que llegó el ${p.short} — ahora ${p.benefit}.` },
  { id: 'razones', label: '3 Razones', hook: (p) => `3 razones para sumar el ${p.short}: empieza porque ${low(p.painFull)}, y termina en que ${p.benefit}.` },
  { id: 'antes-despues', label: 'Antes / Después', hook: (p) => `Antes: ${p.painFull}. Después del ${p.short}: ${p.benefit}.` },
  { id: 'detalle', label: 'Detalle en Primer Plano', hook: (p) => `Cámara bien cerca del ${p.short} en uso — se nota exactamente cómo ${p.benefit}.` },
  { id: 'dia', label: 'Un Día Cualquiera', hook: (p) => `Un paseo de barrio, grabado tal cual — hoy, a diferencia de siempre, ${p.benefit}.` },
  { id: 'comparacion', label: 'Comparación Real', hook: (p) => `El accesorio genérico vs. el ${p.short}: la diferencia se ve en que ${p.benefit}.` },
  { id: 'reaccion', label: 'Reacción Animada', hook: (p) => `La reacción al ${p.short}, en clave animada: pasa de "${low(p.painFull)}" a la cara de alivio cuando lo prueba.` },
];

const BONUS = [
  { id: 'origen', label: 'Manifiesto de Marca', hook: 'Por qué existe PaDog, contado en frases cortas sobre imágenes generadas de los productos.' },
  { id: 'detras', label: 'Cómo Viaja tu Pedido', hook: 'Explicador ilustrado de cómo se prepara y viaja un pedido de PaDog.' },
  { id: 'combo-paseo', label: 'Combo en Acción', hook: 'Un paseo completo mostrando el arnés, la botella, el limpiapatas y los lentes trabajando juntos.' },
  { id: 'errores', label: 'Educativo', hook: '3 errores típicos al comprar accesorios de paseo, y cómo el kit de PaDog los evita.' },
];

const STAGES = ['idea', 'imagen', 'video', 'editado', 'publicado'];

let n = 0;
const rows = [];
for (const p of PRODUCTS) {
  for (const a of ANGLES) {
    n += 1;
    rows.push({
      n,
      product: p.short,
      angle: a.label,
      hook: a.hook(p),
      status: 'idea',
      videoUrl: '',
      caption: a.hook(p),
      platforms: {
        instagram: { status: 'pending', mediaId: null, publishedAt: null, error: null },
        tiktok: { status: 'pending', mediaId: null, publishedAt: null, error: null },
        youtube: { status: 'pending', mediaId: null, publishedAt: null, error: null },
      },
    });
  }
}
for (const b of BONUS) {
  n += 1;
  rows.push({
    n,
    product: 'Marca',
    angle: b.label,
    hook: b.hook,
    status: 'idea',
    videoUrl: '',
    caption: b.hook,
    platforms: {
      instagram: { status: 'pending', mediaId: null, publishedAt: null, error: null },
      tiktok: { status: 'pending', mediaId: null, publishedAt: null, error: null },
      youtube: { status: 'pending', mediaId: null, publishedAt: null, error: null },
    },
  });
}

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify({ stages: STAGES, videos: rows }, null, 2));
console.log(`Wrote ${rows.length} rows to ${OUT_PATH}`);
