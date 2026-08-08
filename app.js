/* ==========================================================================
   PADOG.com — Multi-Language Engine (Español 🇪🇸 / English 🇺🇸)
   Automatic Browser Language Detection + Manual Switcher
   ========================================================================== */

// Stripe Payment Processing
let stripe = null;
let elements = null;
let cardElement = null;
let currentPaymentIntent = null;

async function initStripe(publishableKey) {
  if (!stripe && publishableKey) {
    try {
      stripe = Stripe(publishableKey);
      if (!elements) {
        elements = stripe.elements({
          fonts: [{ cssSrc: 'https://fonts.googleapis.com/css?family=Roboto' }]
        });
      }
    } catch (e) {
      console.error('Stripe init error:', e);
    }
  }
}

const TRANSLATIONS = {
  es: {
    announcement: "☁️ <strong>BIENVENIDO A PADOG.com</strong> — El Cielo Terrenal de los Perros | 🚚 <strong>ENVÍO GRATIS A TODO EL PAÍS</strong> en compras de $50+",
    navHome: "Inicio",
    navProducts: "Nuestros Productos",
    navWhyUs: "¿Por qué Elegirnos?",
    navGuarantee: "Garantía & Envíos",
    navReviews: "Por Qué PADOG",
    heroTag: "☁️🫧 EL PARAÍSO TERRENAL DE TU MEJOR AMIGO 🐾",
    heroTitle: "Donde cada perro vive <span>como en el cielo.</span>",
    heroDesc: "En <strong>PADOG.com</strong> creamos el espacio ideal para consentir a tu mascota. Explora nuestros <strong>utensilios de aseo e hidratación</strong>, <strong>panas de agua portátiles 3-en-1</strong>, <strong>arneses tácticos anti-tirones</strong> y <strong>accesorios de máximo confort</strong> diseñados para su felicidad diaria.",
    heroBadge1: "💧 Panas & Bebederos 3-en-1",
    heroBadge2: "🧹 Limpiapatas de Silicona 360°",
    heroBadge3: "🦮 Arneses Tácticos Anti-Tirones",
    btnExplore: "🛒 EXPLORAR CATÁLOGO DE PRODUCTOS",
    btnMission: "🌟 CONOCE NUESTRA MISIÓN",
    topCardTag: "CORREAS & ARNESES",
    topCardTitle: "Arnés Táctico PaDog Pro® Anti-Tirones",
    topCardReviews: "",
    btnBuyTop: "⚡ COMPRAR AHORA CON 35% OFF",
    catSubtitle: "CATÁLOGO EXCLUSIVO PADOG.COM",
    catTitle: "Nuestra Colección <span>Destacada</span>",
    catDesc: "Productos y utensilios seleccionados cuidadosamente para garantizar la salud, limpieza y alegría de tu perro.",
    filterAll: "Todos los Productos",
    filterUtensils: "🧹 Utensilios & Aseo",
    filterWater: "💧 Panas & Bebederos",
    filterLeashes: "🦮 Correas & Arneses",
    filterToys: "🎾 Juguetes",
    filterPacks: "🎁 Packs Ahorro",
    searchPlaceholder: "Buscar un producto...",
    btnAddToCart: "🛒 Comprar",
    btnQuickView: "👁️ VER DETALLES",
    whySubtitle: "EL COMPROMISO PADOG",
    whyTitle: "¿Por qué los dueños eligen <span>PADOG.com</span>?",
    whyDesc: "Nos dedicamos a crear la mejor experiencia para ti y tu perro con productos de calidad superior.",
    feat1Title: "Materiales 100% Seguros",
    feat1Desc: "Silicona de grado médico libre de BPA y nylons de resistencia extrema.",
    feat2Title: "Envío Directo a tu Puerta",
    feat2Desc: "Despacho rápido con número de rastreo en tiempo real enviado a tu correo.",
    feat3Title: "30 Días de Garantía Total",
    feat3Desc: "Si el producto no cumple con tus expectativas o la talla no le queda, te lo cambiamos gratis.",
    feat4Title: "Fotos 100% Reales",
    feat4Desc: "Cada foto es del producto real que te llega, directo de nuestro proveedor — sin imágenes de stock ni promesas exageradas.",
    reviewsSubtitle: "COMPROMISO PADOG",
    reviewsTitle: "Por qué confiar en <span>PADOG</span>",
    reviewsDesc: "Somos una tienda nueva — en vez de inventar reseñas, te contamos exactamente cómo trabajamos.",
    cartTitle: "🛒 Tu Carrito de Compras",
    cartEmptyTitle: "Tu carrito está vacío",
    cartEmptyDesc: "¡Selecciona tus utensilios y realiza tu compra!",
    freeShippingBar: (rem) => rem <= 0 ? "🎉 <strong>¡Felicidades! Tu pedido califica para ENVÍO GRATIS.</strong>" : `🚚 Agrega <strong>$${rem.toFixed(2)}</strong> más para obtener <strong>ENVÍO GRATIS</strong>.`,
    checkoutBtn: "🚀 FINALIZAR COMPRA",
    modalCheckoutTitle: "💳 Finalizar Compra",
    checkoutSubtitle: "PADOG.com - Pago Seguro",
    checkoutTotal: "Total a Pagar",
    labelName: "Nombre Completo",
    placeholderName: "Roberto Cordero",
    labelEmail: "Email para Factura",
    placeholderEmail: "tu-correo@gmail.com",
    labelStreet: "Calle y Número",
    placeholderStreet: "Calle 123, Apartamento 4B",
    labelCity: "Ciudad",
    placeholderCity: "Madrid",
    labelState: "Provincia/Estado",
    placeholderState: "Madrid",
    labelPostal: "Código Postal",
    placeholderPostal: "28001",
    labelCardData: "💳 Datos de la Tarjeta",
    cardSecurityMsg: "🔒 Encriptado por Stripe - Tu tarjeta está 100% segura",
    btnPayNow: "🔒 PAGAR AHORA Y REALIZAR PEDIDO",
    processingPayment: "⏳ Procesando pago...",
    paymentSuccess: "✓ Pago completado",
    paymentError: "Error: ",
    btnBuyThisProduct: "COMPRAR ESTE PRODUCTO",
    emptyCartCheckoutError: "Tu carrito está vacío. Agrega productos antes de comprar.",
    freeShippingApplied: "¡ENVÍO GRATIS APLICADO!",
    labelShipping: "Envío",
    fillAllFieldsError: "Por favor completa todos los campos.",
    orderNumberLabel: "Número de Orden",
    totalLabel: "Total",
    orderConfirmationEmail: "Te enviaremos los detalles por email a",
    addToCartToast: (name) => `¡${name} agregado al carrito!`
  },
  en: {
    announcement: "☁️ <strong>WELCOME TO PADOG.com</strong> — Dog Heaven on Earth | 🚚 <strong>FREE NATIONWIDE SHIPPING</strong> on orders of $50+",
    navHome: "Home",
    navProducts: "Our Products",
    navWhyUs: "Why Choose Us",
    navGuarantee: "Guarantee & Shipping",
    navReviews: "Why PADOG",
    heroTag: "☁️🫧 YOUR PET'S PARADISE ON EARTH 🐾",
    heroTitle: "Where every dog lives <span>like in heaven.</span>",
    heroDesc: "At <strong>PADOG.com</strong> we craft the ultimate space to spoil your pet. Explore our <strong>grooming & hydration tools</strong>, <strong>3-in-1 portable water bottles</strong>, <strong>no-pull tactical harnesses</strong>, and <strong>maximum comfort accessories</strong> designed for their daily happiness.",
    heroBadge1: "💧 3-in-1 Water Bowls & Bottles",
    heroBadge2: "🧹 360° Silicone Paw Cleaners",
    heroBadge3: "🦮 No-Pull Tactical Harnesses",
    btnExplore: "🛒 BROWSE PRODUCT CATALOG",
    btnMission: "🌟 OUR MISSION",
    topCardTag: "LEASHES & HARNESSES",
    topCardTitle: "PaDog Pro® No-Pull Tactical Harness",
    topCardReviews: "",
    btnBuyTop: "⚡ BUY NOW WITH 35% OFF",
    catSubtitle: "EXCLUSIVE PADOG.COM CATALOG",
    catTitle: "Our Featured <span>Collection</span>",
    catDesc: "Hand-picked products and tools to ensure your dog's health, cleanliness, and joy.",
    filterAll: "All Products",
    filterUtensils: "🧹 Tools & Grooming",
    filterWater: "💧 Bowls & Water",
    filterLeashes: "🦮 Leashes & Harnesses",
    filterToys: "🎾 Toys",
    filterPacks: "🎁 Saver Bundles",
    searchPlaceholder: "Search a product...",
    btnAddToCart: "🛒 Buy Now",
    btnQuickView: "👁️ QUICK VIEW",
    whySubtitle: "THE PADOG COMMITMENT",
    whyTitle: "Why owners choose <span>PADOG.com</span>",
    whyDesc: "We are dedicated to building the finest experience for you and your dog with premium quality gear.",
    feat1Title: "100% Pet-Safe Materials",
    feat1Desc: "BPA-free medical grade silicone and ultra-durable tactical nylon.",
    feat2Title: "Direct Doorstep Delivery",
    feat2Desc: "Fast shipping with real-time tracking number emailed directly to you.",
    feat3Title: "30-Day Total Guarantee",
    feat3Desc: "If the product doesn't meet your expectations or fit properly, we exchange it free.",
    feat4Title: "100% Real Photos",
    feat4Desc: "Every photo is the actual product you'll receive, straight from our supplier — no stock images, no exaggerated promises.",
    reviewsSubtitle: "THE PADOG COMMITMENT",
    reviewsTitle: "Why trust <span>PADOG</span>",
    reviewsDesc: "We're a new store — instead of making up reviews, here's exactly how we work.",
    cartTitle: "🛒 Your Shopping Cart",
    cartEmptyTitle: "Your cart is empty",
    cartEmptyDesc: "Select your favorite dog gear and place your order!",
    freeShippingBar: (rem) => rem <= 0 ? "🎉 <strong>Congratulations! Your order qualifies for FREE SHIPPING.</strong>" : `🚚 Add <strong>$${rem.toFixed(2)}</strong> more to get <strong>FREE SHIPPING</strong>.`,
    checkoutBtn: "🚀 CHECKOUT NOW",
    modalCheckoutTitle: "💳 Complete Checkout",
    checkoutSubtitle: "PADOG.com - Secure Payment",
    checkoutTotal: "Total to Pay",
    labelName: "Full Name",
    placeholderName: "Roberto Cordero",
    labelEmail: "Email for Invoice",
    placeholderEmail: "your-email@gmail.com",
    labelStreet: "Street Address",
    placeholderStreet: "Street 123, Apt 4B",
    labelCity: "City",
    placeholderCity: "New York",
    labelState: "State/Province",
    placeholderState: "NY",
    labelPostal: "Postal Code",
    placeholderPostal: "10001",
    labelCardData: "💳 Card Details",
    cardSecurityMsg: "🔒 Encrypted by Stripe - Your card is 100% safe",
    btnPayNow: "🔒 PAY NOW & PLACE ORDER",
    processingPayment: "⏳ Processing payment...",
    paymentSuccess: "✓ Payment completed",
    paymentError: "Error: ",
    btnBuyThisProduct: "BUY THIS PRODUCT",
    emptyCartCheckoutError: "Your cart is empty. Add products before checking out.",
    freeShippingApplied: "FREE SHIPPING APPLIED!",
    labelShipping: "Shipping",
    fillAllFieldsError: "Please fill in all fields.",
    orderNumberLabel: "Order Number",
    totalLabel: "Total",
    orderConfirmationEmail: "Order details will be sent to",
    addToCartToast: (name) => `Added ${name} to cart!`
  }
};

// Validation utilities
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPostalCode(postal) {
  return /^\d{5}(-\d{4})?$/.test(postal) || /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/.test(postal) || postal.length >= 3;
}

function isValidPhone(phone) {
  return /^[\d\s\-\+\(\)]{10,}$/.test(phone.replace(/\s/g, ''));
}

function validateAddress(street, city, state, postal) {
  if (street.length < 5 || street.length > 100) return false;
  if (city.length < 2 || city.length > 50) return false;
  if (state.length < 2 || state.length > 50) return false;
  if (postal.length < 3 || postal.length > 10) return false;
  return true;
}

const PRODUCTS = [
  {
    id: 1,
    name_es: "Arnés Táctico PaDog Pro® Anti-Tirones",
    name_en: "PaDog Pro® No-Pull Tactical Harness",
    category: "leashes",
    categoryName_es: "Correas & Arneses",
    categoryName_en: "Leashes & Harnesses",
    price: 34.99,
    cost: 12.50,
    oldPrice: 55.00,
    badge_es: "ARNÉS PRO ☁️",
    badge_en: "PRO HARNESS ☁️",
    imgUrl: "img/cj_real_harness.jpg",
    cjSku: "CJPH3041658",
    cjVid: "2085294124968763394",
    desc_es: "Arnés ergonómico de nylon con costuras reflectivas, broche metálico para cinturón de auto y manija de control rápido superior.",
    desc_en: "Ergonomic nylon harness with reflective stitching, car seatbelt buckle clip, and quick control top handle."
  },
  {
    id: 2,
    name_es: "Botella Dispensadora Plegable PaDog HydroGo®",
    name_en: "PaDog HydroGo® Foldable Dispenser Bottle",
    category: "water",
    categoryName_es: "Panas & Agua",
    categoryName_en: "Bowls & Water",
    price: 24.99,
    cost: 9.00,
    oldPrice: 38.00,
    badge_es: "TOP HIDRATACIÓN 💧",
    badge_en: "TOP HYDRATION 💧",
    imgUrl: "img/cj_real_water_bottle.jpg",
    cjSku: "CJYD3038269",
    cjVid: "2608050713071626200",
    desc_es: "Botella plegable que se convierte en bebedero portátil en segundos — ideal para llevar agua en cada paseo.",
    desc_en: "Foldable bottle that becomes a portable water bowl in seconds — perfect for every walk."
  },
  {
    id: 3,
    name_es: "Limpiador Automático de Patas PaDog PawClean® Pro",
    name_en: "PaDog PawClean® Pro Automatic Silicone Paw Cleaner",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 22.99,
    cost: 8.50,
    oldPrice: 35.00,
    badge_es: "UTENSILIO ESTRELLA 🧹",
    badge_en: "STAR TOOL 🧹",
    imgUrl: "img/cj_real_paw_cleaner.jpg",
    cjSku: "CJSP3039849",
    cjVid: "2085205202347548674",
    desc_es: "Vaso limpiapatas con cerdas de silicona de 360°. Elimina lodo y tierra de las patas en segundos tras el paseo.",
    desc_en: "360° silicone bristle paw washer cup. Removes mud and dirt from paws in seconds after walks."
  },
  {
    id: 4,
    name_es: "Set Doble Comedero Portátil PaDog Duo",
    name_en: "PaDog Duo Portable Double Feeding Set",
    category: "water",
    categoryName_es: "Panas & Agua",
    categoryName_en: "Bowls & Water",
    price: 27.50,
    cost: 10.00,
    oldPrice: 39.99,
    badge_es: "DÚO PORTÁTIL 🎒",
    badge_en: "PORTABLE DUO 🎒",
    imgUrl: "img/cj_real_dual_bowls.jpeg",
    cjSku: "CJYD3040266",
    cjVid: "2608060547081600200",
    desc_es: "Set plegable con comedero de agua y de comida en uno solo — un solo accesorio para cada salida.",
    desc_en: "Foldable set with a water bowl and a food bowl in one — a single accessory for every outing."
  },
  {
    id: 5,
    name_es: "Comedero Lento Cerámico PaDog SlowFeeder",
    name_en: "PaDog SlowFeeder Ceramic Anti-Choking Bowl",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 19.99,
    cost: 7.50,
    oldPrice: 29.99,
    badge_es: "ANTI-AHOGO 🥗",
    badge_en: "ANTI-CHOKING 🥗",
    imgUrl: "img/cj_real_slow_bowl.jpg",
    cjSku: "CJYD3033674",
    cjVid: "2608040336031618300",
    desc_es: "Plato de cerámica con relieves anti-ahogo. Obliga a comer más despacio y previene el vómito por comer rápido.",
    desc_en: "Ceramic bowl with anti-choking ridges. Slows down eating and helps prevent gulping-related vomiting."
  },
  {
    id: 6,
    name_es: "Correa Resistente PaDog Runner",
    name_en: "PaDog Runner Heavy-Duty Leash",
    category: "leashes",
    categoryName_es: "Correas & Arneses",
    categoryName_en: "Leashes & Harnesses",
    price: 31.99,
    cost: 11.50,
    oldPrice: 45.00,
    badge_es: "NYLON RESISTENTE 🏃",
    badge_en: "TOUGH NYLON 🏃",
    imgUrl: "img/cj_real_leash.jpg",
    cjSku: "CJYD3040274",
    cjVid: "2608060551221618000",
    desc_es: "Correa de nylon resistente con enganche firme, pensada para paseos largos sin que se deshilache o se suelte.",
    desc_en: "Sturdy nylon leash with a secure clip, built for long walks without fraying or coming loose."
  },
  {
    id: 7,
    name_es: "Lentes Protectores PaDog SunShield®",
    name_en: "PaDog SunShield® Protective Goggles",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 18.99,
    cost: 7.00,
    oldPrice: 29.99,
    badge_es: "PROTECCIÓN UV 🕶️",
    badge_en: "UV PROTECTION 🕶️",
    imgUrl: "img/cj_real_goggles.jpg",
    cjSku: "CJPG3038979",
    cjVid: "2084948428033937410",
    desc_es: "Lente transparente que protege del sol, el viento y la tierra en moto, auto o senderismo, sin taparle la vista.",
    desc_en: "Clear lens that shields eyes from sun, wind, and dust on rides or hikes, without blocking their vision."
  },
  {
    id: 8,
    name_es: "Esmeril de Precisión con Luz LED PaDog SafeNail®",
    name_en: "PaDog SafeNail® LED Precision Nail Grinder",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 16.99,
    cost: 6.50,
    oldPrice: 25.00,
    badge_es: "LIMADO SEGURO 🔦",
    badge_en: "SAFE GRINDING 🔦",
    imgUrl: "img/cj_real_nail_grinder.jpg",
    cjSku: "CJNP3039444",
    cjVid: "2085182559850385410",
    desc_es: "Esmeril eléctrico y silencioso con luz que ayuda a ver mejor la vena, para limar la uña sin el riesgo de un corte.",
    desc_en: "Quiet electric grinder with a light that helps you see the quick, filing the nail without the risk of a cut."
  },
  {
    id: 9,
    name_es: "Cepillo Despeluzador & Masajeador PaDog Groom Brush",
    name_en: "PaDog Groom Brush Deshedding & Massage Brush",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 14.50,
    cost: 5.50,
    oldPrice: 21.00,
    badge_es: "CEPILLO ANTI-PELO 🧹",
    badge_en: "ANTI-SHED BRUSH 🧹",
    imgUrl: "img/cj_real_groom_brush.jpg",
    cjSku: "CJHR3026512",
    cjVid: "2083289228909867010",
    desc_es: "Cepillo ergonómico con puntas suaves que sacan el pelo suelto sin lastimar la piel, con botón de limpieza rápida.",
    desc_en: "Ergonomic brush with soft pins that lift loose fur without hurting the skin, with a quick self-clean button."
  },
  {
    id: 10,
    name_es: "Pasta Dental Enzimática PaDog CleanTeeth®",
    name_en: "PaDog CleanTeeth® Enzymatic Pet Toothpaste",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 15.99,
    cost: 6.00,
    oldPrice: 22.00,
    badge_es: "ALIENTO FRESCO 🦷",
    badge_en: "FRESH BREATH 🦷",
    imgUrl: "img/cj_real_toothpaste.jpg",
    cjSku: "CJSP3039720",
    cjVid: "2085196564080005121",
    desc_es: "Pasta dental enzimática pensada para el gusto y la boca del perro. Remueve el sarro y combate el mal aliento.",
    desc_en: "Enzymatic toothpaste made for a dog's mouth and taste. Removes tartar and freshens breath."
  },
  {
    id: 11,
    name_es: "Manta Plegable PaDog TravelMat",
    name_en: "PaDog TravelMat Foldable Mat",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 12.99,
    cost: 5.00,
    oldPrice: 18.00,
    badge_es: "SENDERISMO 🎒",
    badge_en: "HIKING 🎒",
    imgUrl: "img/cj_real_foldable_mat.jpeg",
    cjSku: "CJYD3037946",
    cjVid: "2608050627001610800",
    desc_es: "Manta acolchada e impermeable de las cuatro estaciones. Se pliega en segundos para viajes y descansos al aire libre.",
    desc_en: "Padded, waterproof four-season mat. Folds up in seconds for trips and outdoor rest stops."
  },
  {
    id: 12,
    name_es: "Set Completo Paraíso Canino Explorer Kit",
    name_en: "Explorer Kit Complete Dog Adventure Bundle",
    category: "packs",
    categoryName_es: "Packs Ahorro",
    categoryName_en: "Saver Bundles",
    price: 64.99,
    cost: 35.00,
    oldPrice: 99.99,
    badge_es: "PACK CIELO 35% OFF ☁️",
    badge_en: "35% OFF BUNDLE ☁️",
    imgUrl: "img/cj_real_goggles.jpg",
    cjSku: "COMBO-1,2,3,7",
    cjVid: ["2085294124968763394", "2608050713071626200", "2085205202347548674", "2084948428033937410"],
    desc_es: "El kit completo de aventura. Incluye Arnés Táctico Pro + Botella HydroGo + Limpiapatas PawClean + Lentes SunShield.",
    desc_en: "The ultimate dog adventure kit. Includes Pro Tactical Harness + HydroGo Bottle + PawClean Cup + SunShield Goggles."
  },
  {
    id: 13,
    name_es: "Correa Retráctil Premium PaDog FlexLead®",
    name_en: "PaDog FlexLead® Premium Retractable Leash",
    category: "leashes",
    categoryName_es: "Correas & Arneses",
    categoryName_en: "Leashes & Harnesses",
    price: 28.99,
    cost: 10.00,
    oldPrice: 45.00,
    badge_es: "CORREA INTELIGENTE 🎯",
    badge_en: "SMART LEASH 🎯",
    imgUrl: "img/cj_real_leash.jpg",
    cjSku: "CJFL2847392",
    cjVid: "2084948428033937410",
    desc_es: "Correa retráctil con freno de seguridad integrado, ideal para paseos controlados.",
    desc_en: "Retractable leash with integrated safety brake, perfect for controlled walks."
  },
  {
    id: 14,
    name_es: "Comedero Térmico PaDog HeatBowl®",
    name_en: "PaDog HeatBowl® Self-Warming Food Bowl",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 32.99,
    cost: 12.00,
    oldPrice: 50.00,
    badge_es: "TECNOLOGÍA TÉRMICA ♨️",
    badge_en: "THERMAL TECH ♨️",
    imgUrl: "img/cj_real_bowl.jpg",
    cjSku: "CJHB4920384",
    cjVid: "2085205202347548674",
    desc_es: "Comedero autorregulable que mantiene la comida a temperatura ideal.",
    desc_en: "Self-regulating bowl that maintains optimal food temperature."
  },
  {
    id: 15,
    name_es: "Juguete de Goma Resistente PaDog ChewToy®",
    name_en: "PaDog ChewToy® Durable Rubber Toy",
    category: "toys",
    categoryName_es: "Juguetes",
    categoryName_en: "Toys",
    price: 14.99,
    cost: 5.00,
    oldPrice: 25.00,
    badge_es: "DIVERSIÓN DURABLES 🎾",
    badge_en: "DURABLE FUN 🎾",
    imgUrl: "img/cj_real_toy.jpg",
    cjSku: "CJCT3847293",
    cjVid: "2084948428033937411",
    desc_es: "Juguete resistente a los mordiscos, ideal para cachorros y perros adultos.",
    desc_en: "Chew-resistant toy, ideal for puppies and adult dogs."
  },
  {
    id: 16,
    name_es: "Cama Ortopédica Premium PaDog CloudBed®",
    name_en: "PaDog CloudBed® Premium Orthopedic Bed",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 59.99,
    cost: 22.00,
    oldPrice: 95.00,
    badge_es: "COMODIDAD MÁXIMA ☁️",
    badge_en: "MAX COMFORT ☁️",
    imgUrl: "img/cj_real_bed.jpg",
    cjSku: "CJCB5029384",
    cjVid: "2084948428033937412",
    desc_es: "Cama con soporte ortopédico para articulaciones sensibles.",
    desc_en: "Orthopedic support bed for sensitive joints."
  },
  {
    id: 17,
    name_es: "Mochila de Transporte PaDog BackPack®",
    name_en: "PaDog BackPack® Pet Carrier Backpack",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 44.99,
    cost: 16.00,
    oldPrice: 70.00,
    badge_es: "VIAJES CÓMODOS 🎒",
    badge_en: "TRAVEL READY 🎒",
    imgUrl: "img/cj_real_backpack.jpg",
    cjSku: "CJBP6020384",
    cjVid: "2084948428033937413",
    desc_es: "Mochila ventilada para transportar mascotas pequeñas con comodidad.",
    desc_en: "Ventilated backpack carrier for small pets."
  },
  {
    id: 18,
    name_es: "Collar LED Seguro PaDog SafeGlow®",
    name_en: "PaDog SafeGlow® LED Safety Collar",
    category: "leashes",
    categoryName_es: "Correas & Arneses",
    categoryName_en: "Leashes & Harnesses",
    price: 18.99,
    cost: 7.00,
    oldPrice: 32.00,
    badge_es: "VISIBILIDAD LED 💡",
    badge_en: "LED VISIBILITY 💡",
    imgUrl: "img/cj_real_collar.jpg",
    cjSku: "CJSG7291384",
    cjVid: "2084948428033937414",
    desc_es: "Collar LED brillante para visibilidad nocturna de tu mascota.",
    desc_en: "Bright LED collar for nighttime pet visibility."
  },
  {
    id: 19,
    name_es: "Cortaúñas Profesional PaDog NailPro®",
    name_en: "PaDog NailPro® Professional Nail Clipper",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 16.99,
    cost: 6.00,
    oldPrice: 28.00,
    badge_es: "GROOMING PRO ✂️",
    badge_en: "GROOMING PRO ✂️",
    imgUrl: "img/cj_real_clipper.jpg",
    cjSku: "CJNP8192384",
    cjVid: "2084948428033937415",
    desc_es: "Cortaúñas de precisión con protección anti-sobrecutting.",
    desc_en: "Precision clipper with anti-overcutting guard."
  },
  {
    id: 20,
    name_es: "Bandana Fashion PaDog StyleBand®",
    name_en: "PaDog StyleBand® Fashion Dog Bandana",
    category: "toys",
    categoryName_es: "Juguetes",
    categoryName_en: "Toys",
    price: 9.99,
    cost: 3.50,
    oldPrice: 18.00,
    badge_es: "ESTILO CANINO 🎀",
    badge_en: "DOG STYLE 🎀",
    imgUrl: "img/cj_real_bandana.jpg",
    cjSku: "CJSB9283847",
    cjVid: "2084948428033937416",
    desc_es: "Bandana fashion triangular con múltiples diseños.",
    desc_en: "Triangular fashion bandana with multiple designs."
  },
  {
    id: 21,
    name_es: "Dispensador de Golosinas PaDog TreatDispenser®",
    name_en: "PaDog TreatDispenser® Interactive Treat Toy",
    category: "toys",
    categoryName_es: "Juguetes",
    categoryName_en: "Toys",
    price: 21.99,
    cost: 8.00,
    oldPrice: 38.00,
    badge_es: "DIVERSIÓN INTELIGENTE 🧠",
    badge_en: "SMART FUN 🧠",
    imgUrl: "img/cj_real_treat.jpg",
    cjSku: "CJTP0384910",
    cjVid: "2084948428033937417",
    desc_es: "Juguete interactivo que dispensa golosinas con cada movimiento.",
    desc_en: "Interactive toy that dispenses treats with movement."
  },
  {
    id: 22,
    name_es: "Caseta Portátil PaDog Tent®",
    name_en: "PaDog Tent® Portable Dog Tent",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 49.99,
    cost: 18.00,
    oldPrice: 80.00,
    badge_es: "PROTECCIÓN OUTDOOR ⛺",
    badge_en: "OUTDOOR PROTECTION ⛺",
    imgUrl: "img/cj_real_tent.jpg",
    cjSku: "CJTN1485037",
    cjVid: "2084948428033937418",
    desc_es: "Caseta portátil transpirable para protección solar y clima.",
    desc_en: "Breathable portable tent for sun and weather protection."
  },
  {
    id: 23,
    name_es: "Cepillo Desmatan PaDog FurBrush®",
    name_en: "PaDog FurBrush® Deshedding Brush",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 19.99,
    cost: 7.50,
    oldPrice: 35.00,
    badge_es: "PELO SALUDABLE 💆",
    badge_en: "HEALTHY FUR 💆",
    imgUrl: "img/cj_real_brush.jpg",
    cjSku: "CJFB2936485",
    cjVid: "2084948428033937419",
    desc_es: "Cepillo desmate profesional para pelaje brillante.",
    desc_en: "Professional deshedding brush for shiny coat."
  },
  {
    id: 24,
    name_es: "Juego de Correas Múltiples PaDog LeashSet®",
    name_en: "PaDog LeashSet® Multi-Purpose Leash Set",
    category: "leashes",
    categoryName_es: "Correas & Arneses",
    categoryName_en: "Leashes & Harnesses",
    price: 39.99,
    cost: 14.00,
    oldPrice: 65.00,
    badge_es: "PACK DE 3 CORREAS 🔗",
    badge_en: "3-LEASH BUNDLE 🔗",
    imgUrl: "img/cj_real_leash_set.jpg",
    cjSku: "CJLS3847392",
    cjVid: "2084948428033937420",
    desc_es: "Pack de 3 correas de diferentes materiales y tamaños.",
    desc_en: "3-piece leash set with different materials and sizes."
  },
  {
    id: 25,
    name_es: "Rampa Plegable PaDog EasyRamp®",
    name_en: "PaDog EasyRamp® Foldable Pet Ramp",
    category: "utensils",
    categoryName_es: "Utensilios & Aseo",
    categoryName_en: "Tools & Grooming",
    price: 34.99,
    cost: 12.50,
    oldPrice: 55.00,
    badge_es: "MOVILIDAD FÁCIL 🚪",
    badge_en: "EASY ACCESS 🚪",
    imgUrl: "img/cj_real_ramp.jpg",
    cjSku: "CJER4028493",
    cjVid: "2084948428033937421",
    desc_es: "Rampa plegable para facilitar acceso a vehículos y muebles.",
    desc_en: "Foldable ramp for easy vehicle and furniture access."
  },
  {
    id: 26,
    name_es: "Botas Protectoras PaDog SafePaws®",
    name_en: "PaDog SafePaws® Protective Dog Boots",
    category: "toys",
    categoryName_es: "Juguetes",
    categoryName_en: "Toys",
    price: 24.99,
    cost: 9.00,
    oldPrice: 42.00,
    badge_es: "PROTECCIÓN PATAS 🐾",
    badge_en: "PAW PROTECTION 🐾",
    imgUrl: "img/cj_real_boots.jpg",
    cjSku: "CJSP5139485",
    cjVid: "2084948428033937422",
    desc_es: "Botas impermeables para proteger las patas en terrenos ásperos.",
    desc_en: "Waterproof boots for paw protection on rough terrain."
  },
  {
    id: 27,
    name_es: "Juguete Flotante PaDog AquaToy®",
    name_en: "PaDog AquaToy® Floating Water Toy",
    category: "toys",
    categoryName_es: "Juguetes",
    categoryName_en: "Toys",
    price: 11.99,
    cost: 4.50,
    oldPrice: 20.00,
    badge_es: "JUEGO EN AGUA 🌊",
    badge_en: "WATER PLAY 🌊",
    imgUrl: "img/cj_real_water_toy.jpg",
    cjSku: "CJAT6240596",
    cjVid: "2084948428033937423",
    desc_es: "Juguete flotante ideal para juegos en piscinas y playas.",
    desc_en: "Floating toy perfect for pool and beach play."
  }
];

// Current Language Preference (Default auto-detect)
let currentLang = localStorage.getItem("padog_lang") || (navigator.language.startsWith("en") ? "en" : "es");
let cart = [];

// Cupones/Descuentos disponibles
const COUPONS = {
  "WELCOME10": { discount: 0.10, name_es: "Bienvenida 10%", name_en: "Welcome 10%", active: true },
  "SUMMER20": { discount: 0.20, name_es: "Verano 20%", name_en: "Summer 20%", active: true },
  "LOYAL15": { discount: 0.15, name_es: "Cliente Leal 15%", name_en: "Loyal 15%", active: true },
  "FRIEND25": { discount: 0.25, name_es: "Referido 25%", name_en: "Referral 25%", active: true }
};

let appliedCoupon = null;

// Wishlist (localStorage)
let wishlist = JSON.parse(localStorage.getItem("padog_wishlist")) || [];
function toggleWishlist(productId) {
  const idx = wishlist.indexOf(productId);
  if (idx === -1) {
    wishlist.push(productId);
  } else {
    wishlist.splice(idx, 1);
  }
  localStorage.setItem("padog_wishlist", JSON.stringify(wishlist));
}

// Affiliate tracking from URL
const urlParams = new URLSearchParams(window.location.search);
const referralCode = urlParams.get('ref');
if (referralCode) {
  localStorage.setItem("padog_referral", referralCode);
}
const currentReferral = localStorage.getItem("padog_referral") || null;

// Newsletter subscription
function subscribeNewsletter(email) {
  if (!isValidEmail(email)) {
    alert(currentLang === 'es' ? 'Email inválido.' : 'Invalid email.');
    return;
  }
  fetch('/api/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, lang: currentLang })
  }).then(r => r.json()).then(data => {
    if (data.ok) {
      alert(currentLang === 'es' ? '¡Suscrito! Recibirás promociones.' : 'Subscribed! Youll get promotions.');
    }
  }).catch(e => console.error('Newsletter error:', e));
}
let activeCategory = "all";
let searchQuery = "";
let minPrice = 0;
let maxPrice = 999;
let sortBy = "default"; // default, price-asc, price-desc

// Calcular margen de ganancia por producto
function getProductMargin(product) {
  if (!product.cost) return 0;
  return Math.round(((product.price - product.cost) / product.cost) * 100);
}

// Validar productos y generar reporte
function validateProducts() {
  console.log("📊 REPORTE DE PRODUCTOS - PADOG.com\n");
  console.log("═".repeat(80));

  let totalRevenue = 0;
  let totalCost = 0;
  let missingFields = [];

  PRODUCTS.forEach((p, idx) => {
    const margin = getProductMargin(p);
    const revenue = p.price;
    const profit = revenue - (p.cost || 0);

    totalRevenue += revenue;
    totalCost += (p.cost || 0);

    // Validar campos requeridos
    if (!p.name_es || !p.name_en) missingFields.push(`Producto ${p.id}: falta nombre`);
    if (!p.price || !p.cost) missingFields.push(`Producto ${p.id}: falta precio o costo`);
    if (!p.imgUrl) missingFields.push(`Producto ${p.id}: falta imagen`);

    console.log(`\n${idx + 1}. ${p.name_es}`);
    console.log(`   Precio: $${p.price} | Costo: $${p.cost || 'N/A'} | Margen: ${margin}%`);
    console.log(`   Ganancia: $${profit.toFixed(2)} | Categoría: ${p.categoryName_es}`);
  });

  console.log("\n" + "═".repeat(80));
  console.log(`\n💰 TOTALES:`);
  console.log(`   Ingresos totales (precios): $${totalRevenue.toFixed(2)}`);
  console.log(`   Costo total de inventario: $${totalCost.toFixed(2)}`);
  console.log(`   Ganancia bruta potencial: $${(totalRevenue - totalCost).toFixed(2)}`);
  console.log(`   Margen promedio: ${Math.round((totalRevenue / totalCost - 1) * 100)}%`);

  if (missingFields.length > 0) {
    console.log("\n⚠️  PROBLEMAS ENCONTRADOS:");
    missingFields.forEach(p => console.log(`   - ${p}`));
  } else {
    console.log("\n✅ Todos los productos están correctamente configurados");
  }

  console.log("\n" + "═".repeat(80));
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    applyLanguage(currentLang);
    renderProducts();
    setupEventListeners();
    updateCartUI();
    // validateProducts(); // Comentado temporalmente
  } catch (e) {
    console.error("Error loading page:", e);
  }
});

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem("padog_lang", lang);
  applyLanguage(lang);
  updateCheckoutLanguage(lang);
  renderProducts();
  updateCartUI();
}

function applyLanguage(lang) {
  const t = TRANSLATIONS[lang];
  if (!t) return;

  // Language Switcher Buttons UI
  const btnEs = document.getElementById("langBtnEs");
  const btnEn = document.getElementById("langBtnEn");
  if (btnEs && btnEn) {
    if (lang === 'es') {
      btnEs.classList.add("active-lang");
      btnEn.classList.remove("active-lang");
    } else {
      btnEn.classList.add("active-lang");
      btnEs.classList.remove("active-lang");
    }
  }

  // Translate static content
  const el = (id, text) => {
    const target = document.getElementById(id);
    if (target) target.innerHTML = text;
  };

  el("announcementText", t.announcement);
  el("navHome", t.navHome);
  el("navProducts", t.navProducts);
  el("navWhyUs", t.navWhyUs);
  el("navGuarantee", t.navGuarantee);
  el("navReviews", t.navReviews);
  el("heroTag", t.heroTag);
  el("heroTitle", t.heroTitle);
  el("heroDesc", t.heroDesc);
  el("heroBadge1", t.heroBadge1);
  el("heroBadge2", t.heroBadge2);
  el("heroBadge3", t.heroBadge3);
  el("btnExplore", t.btnExplore);
  el("btnMission", t.btnMission);
  el("topCardTag", t.topCardTag);
  el("topCardTitle", t.topCardTitle);
  el("topCardReviews", t.topCardReviews);
  el("btnBuyTop", t.btnBuyTop);
  el("catSubtitle", t.catSubtitle);
  el("catTitle", t.catTitle);
  el("catDesc", t.catDesc);

  // Filter tabs
  const tabAll = document.querySelector('[data-category="all"]');
  if (tabAll) tabAll.innerText = t.filterAll;
  const tabUtensils = document.querySelector('[data-category="utensils"]');
  if (tabUtensils) tabUtensils.innerText = t.filterUtensils;
  const tabWater = document.querySelector('[data-category="water"]');
  if (tabWater) tabWater.innerText = t.filterWater;
  const tabLeashes = document.querySelector('[data-category="leashes"]');
  if (tabLeashes) tabLeashes.innerText = t.filterLeashes;
  const tabToys = document.querySelector('[data-category="toys"]');
  if (tabToys) tabToys.innerText = t.filterToys;
  const tabPacks = document.querySelector('[data-category="packs"]');
  if (tabPacks) tabPacks.innerText = t.filterPacks;

  const searchInput = document.getElementById("searchInput");
  if (searchInput) searchInput.placeholder = t.searchPlaceholder;

  el("whySubtitle", t.whySubtitle);
  el("whyTitle", t.whyTitle);
  el("whyDesc", t.whyDesc);
  el("feat1Title", t.feat1Title);
  el("feat1Desc", t.feat1Desc);
  el("feat2Title", t.feat2Title);
  el("feat2Desc", t.feat2Desc);
  el("feat3Title", t.feat3Title);
  el("feat3Desc", t.feat3Desc);
  el("feat4Title", t.feat4Title);
  el("feat4Desc", t.feat4Desc);

  el("reviewsSubtitle", t.reviewsSubtitle);
  el("reviewsTitle", t.reviewsTitle);
  el("reviewsDesc", t.reviewsDesc);

  el("cartDrawerTitle", t.cartTitle);
  el("checkoutBtn", t.checkoutBtn);
  el("modalCheckoutTitle", t.modalCheckoutTitle);
  el("labelName", t.labelName);
  el("labelEmail", t.labelEmail);
  el("labelAddress", t.labelAddress);
  el("btnPayNow", t.btnPayNow);

  // Checkout Modal Translations
  const custName = document.getElementById("custName");
  if (custName) custName.placeholder = t.placeholderName || "Name";

  const custEmail = document.getElementById("custEmail");
  if (custEmail) custEmail.placeholder = t.placeholderEmail || "Email";

  const custAddress = document.getElementById("custAddress");
  if (custAddress) custAddress.placeholder = t.placeholderAddress || "Address";

  // Update checkout modal labels
  const modalTitle = document.getElementById("modalCheckoutTitle");
  if (modalTitle) modalTitle.innerText = t.modalCheckoutTitle;

  const labelElements = document.querySelectorAll('[id^="label"]');
  labelElements.forEach(label => {
    const key = 'label' + label.id.charAt(5).toUpperCase() + label.id.slice(6);
    if (t[key]) label.innerText = t[key];
  });
}

function updateCheckoutLanguage(lang) {
  const t = TRANSLATIONS[lang];
  if (!t) return;

  // Update input placeholders
  const custName = document.getElementById("custName");
  if (custName) custName.placeholder = t.placeholderName || "Name";

  const custEmail = document.getElementById("custEmail");
  if (custEmail) custEmail.placeholder = t.placeholderEmail || "Email";

  const custStreet = document.getElementById("custStreet");
  if (custStreet) custStreet.placeholder = t.placeholderStreet || "Street";

  const custCity = document.getElementById("custCity");
  if (custCity) custCity.placeholder = t.placeholderCity || "City";

  const custState = document.getElementById("custState");
  if (custState) custState.placeholder = t.placeholderState || "State";

  const custPostal = document.getElementById("custPostal");
  if (custPostal) custPostal.placeholder = t.placeholderPostal || "Postal";

  // Update labels
  const labelName = document.getElementById("labelName");
  if (labelName) labelName.innerText = t.labelName;

  const labelEmail = document.getElementById("labelEmail");
  if (labelEmail) labelEmail.innerText = t.labelEmail;

  const labelStreet = document.getElementById("labelStreet");
  if (labelStreet) labelStreet.innerText = t.labelStreet;

  const labelCity = document.getElementById("labelCity");
  if (labelCity) labelCity.innerText = t.labelCity;

  const labelState = document.getElementById("labelState");
  if (labelState) labelState.innerText = t.labelState;

  const labelPostal = document.getElementById("labelPostal");
  if (labelPostal) labelPostal.innerText = t.labelPostal;

  const labelCardData = document.getElementById("labelCardData");
  if (labelCardData) labelCardData.innerText = t.labelCardData;

  // Update button
  const btnPayNow = document.getElementById("btnPayNow");
  if (btnPayNow) btnPayNow.innerText = t.btnPayNow;

  // Update modal title and subtitle
  const modalCheckoutTitle = document.getElementById("modalCheckoutTitle");
  if (modalCheckoutTitle) modalCheckoutTitle.innerText = t.modalCheckoutTitle;

  const checkoutSubtitle = document.getElementById("checkoutSubtitle");
  if (checkoutSubtitle) checkoutSubtitle.innerText = t.checkoutSubtitle;

  const checkoutTotalLabel = document.getElementById("checkoutTotalLabel");
  if (checkoutTotalLabel) checkoutTotalLabel.innerText = t.checkoutTotal;

  const cardSecurityMsg = document.getElementById("cardSecurityMsg");
  if (cardSecurityMsg) cardSecurityMsg.innerText = t.cardSecurityMsg;
}

function updateQuickViewLanguage(lang, product) {
  if (!product) return;
  const name = product[`name_${lang}`] || product.name_es;
  const desc = product[`desc_${lang}`] || product.desc_es;
  const category = product[`categoryName_${lang}`] || product.categoryName_es;

  const quickViewTitle = document.querySelector('#quickViewBody h3');
  if (quickViewTitle) quickViewTitle.innerText = name;

  const quickViewDesc = document.querySelector('#quickViewBody p');
  if (quickViewDesc) quickViewDesc.innerText = desc;

  const quickViewCategory = document.querySelector('#quickViewBody [data-category-display]');
  if (quickViewCategory) quickViewCategory.innerText = category;
}

function setupEventListeners() {
  const tabBtns = document.querySelectorAll(".filter-tab-btn");
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.dataset.category;
      renderProducts();
    });
  });

  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderProducts();
    });
  }

  const navToggle = document.getElementById("navToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", () => {
      mobileNav.classList.toggle("is-open");
    });
  }

  const cartTrigger = document.getElementById("cartTrigger");
  const cartDrawerClose = document.getElementById("cartDrawerClose");
  const cartOverlay = document.getElementById("cartDrawerOverlay");
  const cartDrawer = document.getElementById("cartDrawer");

  if (cartTrigger && cartDrawer && cartOverlay) {
    cartTrigger.addEventListener("click", openCart);
    cartDrawerClose.addEventListener("click", closeCart);
    cartOverlay.addEventListener("click", closeCart);
  }
}

function openCart() {
  document.getElementById("cartDrawer").classList.add("active");
  document.getElementById("cartDrawerOverlay").classList.add("active");
}

function closeCart() {
  document.getElementById("cartDrawer").classList.remove("active");
  document.getElementById("cartDrawerOverlay").classList.remove("active");
}

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  const t = TRANSLATIONS[currentLang];

  let filtered = PRODUCTS.filter(p => {
    const name = p[`name_${currentLang}`] || p.name_es;
    const desc = p[`desc_${currentLang}`] || p.desc_es;
    const badge = p[`badge_${currentLang}`] || p.badge_es;

    const matchesCategory = activeCategory === "all" || p.category === activeCategory;
    const matchesSearch = name.toLowerCase().includes(searchQuery) ||
                         desc.toLowerCase().includes(searchQuery) ||
                         badge.toLowerCase().includes(searchQuery);
    const matchesPrice = p.price >= minPrice && p.price <= maxPrice;

    return matchesCategory && matchesSearch && matchesPrice;
  });

  // Apply sorting
  if (sortBy === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem;">
        <div style="font-size: 3rem; margin-bottom: 0.5rem;">🐾</div>
        <h3 style="font-family: var(--font-title); font-size: 1.4rem; color: var(--text-dark);">${currentLang === 'es' ? 'No encontramos productos' : 'No products found'}</h3>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 0.5rem;">${currentLang === 'es' ? 'Intenta ajustar los filtros' : 'Try adjusting your filters'}</p>
      </div>
    `;
    return;
  }

  // Add result counter
  const resultCount = document.getElementById("productsResultCount");
  if (resultCount) {
    resultCount.innerText = currentLang === 'es'
      ? `${filtered.length} producto${filtered.length !== 1 ? 's' : ''}`
      : `${filtered.length} product${filtered.length !== 1 ? 's' : ''}`;
  }

  grid.innerHTML = filtered.map(p => {
    const name = p[`name_${currentLang}`] || p.name_es;
    const categoryName = p[`categoryName_${currentLang}`] || p.categoryName_es;
    const badge = p[`badge_${currentLang}`] || p.badge_es;

    return `
      <div class="product-card">
        <div class="product-thumb-wrap">
          <span class="product-badge-tag">${badge}</span>
          <img src="${p.imgUrl}" alt="${name}" class="product-img-real" loading="lazy">
          <button class="quick-view-trigger" onclick="openQuickView(${p.id})">${t.btnQuickView}</button>
        </div>

        <div class="product-info">
          <div>
            <div class="product-category-tag">${categoryName}</div>
            <h3 class="product-title">${name}</h3>
          </div>

          <div class="price-row">
            <div class="price-wrap">
              <span class="price-current">$${p.price.toFixed(2)}</span>
              <span class="price-old">$${p.oldPrice.toFixed(2)}</span>
            </div>
            <button class="add-cart-btn" onclick="addToCart(${p.id})">
              ${t.btnAddToCart}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// Fires an event to whichever ad pixels are actually loaded (they no-op
// safely if a real ID hasn't been set yet in index.html). Deliberately
// never called with a "Purchase"-type event — see the note in index.html.
function trackEvent(metaName, tiktokName, gaName, params) {
  try {
    if (typeof fbq === 'function' && metaName) fbq('track', metaName, params);
    if (typeof ttq !== 'undefined' && tiktokName) ttq.track(tiktokName, params);
    if (typeof gtag === 'function' && gaName) gtag('event', gaName, params);
  } catch (e) {
    // Tracking must never break the actual purchase flow.
  }
}

function addToCart(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const existingItem = cart.find(item => item.id === productId);
  if (existingItem) {
    existingItem.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }

  updateCartUI();
  const name = product[`name_${currentLang}`] || product.name_es;
  const t = TRANSLATIONS[currentLang];
  showToast(t.addToCartToast(name));
  openCart();

  trackEvent('AddToCart', 'AddToCart', 'add_to_cart', {
    content_name: name,
    content_ids: [String(product.id)],
    value: product.price,
    currency: 'USD'
  });
}

function removeFromCart(productId) {
  cart = cart.filter(item => item.id !== productId);
  updateCartUI();
}

function applyCoupon(code) {
  const coupon = COUPONS[code.toUpperCase()];
  if (!coupon || !coupon.active) {
    const t = TRANSLATIONS[currentLang];
    alert(currentLang === 'es' ? 'Cupón inválido o expirado.' : 'Invalid or expired coupon.');
    return false;
  }
  appliedCoupon = { code: code.toUpperCase(), ...coupon };
  updateCartUI();
  return true;
}

function removeCoupon() {
  appliedCoupon = null;
  updateCartUI();
}

function changeQty(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(productId);
  } else {
    updateCartUI();
  }
}

function updateCartUI() {
  const badge = document.getElementById("cartBadge");
  const itemsContainer = document.getElementById("cartItemsBody");
  const subtotalEl = document.getElementById("cartSubtotal");
  const freeShippingBar = document.getElementById("cartFreeShipping");

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  if (badge) badge.innerText = totalQty;
  if (subtotalEl) subtotalEl.innerText = `$${subtotal.toFixed(2)}`;

  if (freeShippingBar) {
    const remaining = 50.00 - subtotal;
    const t = TRANSLATIONS[currentLang];
    freeShippingBar.innerHTML = t.freeShippingBar(remaining);
  }

  if (!itemsContainer) return;

  const t = TRANSLATIONS[currentLang];

  if (cart.length === 0) {
    itemsContainer.innerHTML = `
      <div style="text-align: center; padding: 3rem 1rem;">
        <div style="font-size: 3rem; margin-bottom: 0.5rem;">🐕</div>
        <h4 style="font-family: var(--font-title); color: var(--text-dark);">${t.cartEmptyTitle}</h4>
        <p style="color: var(--text-muted); font-size: 0.88rem; margin-top: 0.25rem;">${t.cartEmptyDesc}</p>
      </div>
    `;
    return;
  }

  itemsContainer.innerHTML = cart.map(item => {
    const name = item[`name_${currentLang}`] || item.name_es;
    return `
      <div class="cart-item-row">
        <div class="cart-item-img">
          <img src="${item.imgUrl}" alt="${name}">
        </div>
        <div class="cart-item-details">
          <div class="cart-item-title">${name}</div>
          <div class="cart-item-price">$${(item.price * item.qty).toFixed(2)}</div>
          <div class="cart-qty-controls">
            <button class="cart-qty-btn" onclick="changeQty(${item.id}, -1)">-</button>
            <span style="font-family: var(--font-title); font-size: 0.85rem; font-weight: 700; color: var(--text-dark);">${item.qty}</span>
            <button class="cart-qty-btn" onclick="changeQty(${item.id}, 1)">+</button>
          </div>
        </div>
        <button style="background:none; border:none; color:var(--text-dim); cursor:pointer; font-size:1.1rem;" onclick="removeFromCart(${item.id})">🗑️</button>
      </div>
    `;
  }).join("");
}

function openQuickView(productId) {
  const p = PRODUCTS.find(prod => prod.id === productId);
  if (!p) return;

  const modal = document.getElementById("quickViewModal");
  const body = document.getElementById("quickViewBody");
  if (!modal || !body) return;

  const name = p[`name_${currentLang}`] || p.name_es;
  const categoryName = p[`categoryName_${currentLang}`] || p.categoryName_es;
  const desc = p[`desc_${currentLang}`] || p.desc_es;

  body.innerHTML = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.75rem; align-items: center;">
      <div style="border-radius: 14px; overflow: hidden; height: 260px; border:1px solid #cbd5e1; background:#f8fafc;">
        <img src="${p.imgUrl}" alt="${name}" style="width:100%; height:100%; object-fit:cover;">
      </div>
      <div>
        <span style="font-family: var(--font-title); font-size: 0.75rem; font-weight: 800; color: var(--sky-blue); text-transform: uppercase;">${categoryName}</span>
        <h2 style="font-family: var(--font-title); font-size: 1.4rem; color: var(--text-dark); margin: 0.25rem 0 0.75rem;">${name}</h2>
        <p style="font-size: 0.9rem; color: var(--text-muted); line-height: 1.5; margin-bottom: 1.25rem;">${desc}</p>
        <div style="font-family: var(--font-title); font-size: 1.6rem; font-weight: 900; color: var(--heavenly-gold); margin-bottom: 1.25rem;">
          $${p.price.toFixed(2)} <del style="font-size: 0.95rem; color: var(--text-dim); margin-left: 0.4rem;">$${p.oldPrice.toFixed(2)}</del>
        </div>
        <button class="btn btn-primary" style="width: 100%;" onclick="addToCart(${p.id}); closeQuickView();">
          🛒 ${TRANSLATIONS[currentLang].btnBuyThisProduct}
        </button>
      </div>
    </div>
  `;

  modal.classList.add("active");
}

function closeQuickView() {
  const modal = document.getElementById("quickViewModal");
  if (modal) modal.classList.remove("active");
}

function checkoutSimulate() {
  if (cart.length === 0) {
    const t = TRANSLATIONS[currentLang];
    alert(t.emptyCartCheckoutError);
    return;
  }
  const modal = document.getElementById("checkoutModal");
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const discount = appliedCoupon ? subtotal * appliedCoupon.discount : 0;
  const subtotalAfterDiscount = subtotal - discount;
  const shipping = subtotalAfterDiscount >= 50.00 ? 0 : 4.99;
  const grandTotal = subtotalAfterDiscount + shipping;

  const checkoutAmount = document.getElementById("checkoutTotalDisplay");
  if (checkoutAmount) {
    const t = TRANSLATIONS[currentLang];
    let html = `$${grandTotal.toFixed(2)}`;
    if (appliedCoupon) {
      html += ` <span style="color:#10b981; font-size:0.75rem; font-weight:800;">-$${discount.toFixed(2)}</span>`;
    }
    html += ` ${shipping === 0 ? `<span style="color:#10b981; font-size:0.85rem; font-weight:800;">(${t.freeShippingApplied})</span>` : `<span style="color:var(--text-muted); font-size:0.85rem;">(+$4.99 ${t.labelShipping})</span>`}`;
    checkoutAmount.innerHTML = html;
  }

  // Close cart drawer and open checkout modal
  const cartDrawer = document.getElementById("cartDrawer");
  if (cartDrawer) cartDrawer.classList.remove("active");
  const cartOverlay = document.getElementById("cartDrawerOverlay");
  if (cartOverlay) cartOverlay.classList.remove("active");

  if (modal) modal.classList.add("active");

  // Mount Stripe Card Element
  if (stripe && elements) {
    const cardContainer = document.getElementById("payment-element");
    if (cardContainer) {
      try {
        // Clear container first
        cardContainer.innerHTML = '';

        // Create card element with professional styling
        if (!cardElement) {
          const cardStyle = {
            base: {
              fontSize: '16px',
              color: '#424770',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              '::placeholder': { color: '#9ca3af' }
            },
            invalid: { color: '#ef4444' }
          };
          cardElement = elements.create('card', { style: cardStyle });
        }

        cardElement.mount(cardContainer);

        // Handle card errors
        cardElement.addEventListener('change', function(event) {
          const displayError = document.getElementById('card-errors');
          if (displayError) {
            displayError.textContent = event.error ? event.error.message : '';
          }
        });
      } catch (e) {
        console.error('Card mount error:', e.message);
      }
    }
  }

  trackEvent('InitiateCheckout', 'InitiateCheckout', 'begin_checkout', {
    value: grandTotal,
    currency: 'USD',
    content_ids: cart.map(i => String(i.id)),
    num_items: cart.reduce((sum, i) => sum + i.qty, 0)
  });
}

function closeCheckout() {
  const modal = document.getElementById("checkoutModal");
  if (modal) modal.classList.remove("active");
}

async function processOrder(e) {
  e.preventDefault();

  const customerName = document.getElementById("custName").value;
  const customerEmail = document.getElementById("custEmail").value;
  const customerStreet = document.getElementById("custStreet").value;
  const customerCity = document.getElementById("custCity").value;
  const customerState = document.getElementById("custState").value;
  const customerPostal = document.getElementById("custPostal").value;
  const btn = document.getElementById("btnPayNow");
  const btnOriginalText = btn.innerText;

  const t = TRANSLATIONS[currentLang];

  if (!customerName || !customerEmail || !customerStreet || !customerCity || !customerState || !customerPostal) {
    alert(t.fillAllFieldsError);
    return;
  }

  if (!isValidEmail(customerEmail)) {
    alert(currentLang === 'es' ? 'Por favor ingresa un email válido.' : 'Please enter a valid email address.');
    return;
  }

  if (!validateAddress(customerStreet, customerCity, customerState, customerPostal)) {
    alert(currentLang === 'es' ? 'Por favor verifica los datos de dirección (5-100 caracteres para calle, 2-50 para ciudad/estado, 3-10 para código postal).' : 'Please verify address details (5-100 chars street, 2-50 for city/state, 3-10 for postal).');
    return;
  }

  if (!isValidPostalCode(customerPostal)) {
    alert(currentLang === 'es' ? 'Código postal inválido. Usa formato como 28001 o 90210-1234.' : 'Invalid postal code. Use format like 10001 or 90210-1234.');
    return;
  }

  btn.disabled = true;
  btn.style.opacity = '0.6';
  btn.style.cursor = 'not-allowed';
  const originalText = btn.innerText;
  btn.innerText = currentLang === 'es' ? '⏳ Procesando pago...' : '⏳ Processing payment...';

  try {
    // Step 1: Create payment intent
    const customerData = {
      name: customerName,
      email: customerEmail,
      street: customerStreet,
      city: customerCity,
      state: customerState,
      postal: customerPostal
    };
    const createRes = await fetch('/api/create-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: customerData,
        items: cart
      })
    });

    const createData = await createRes.json();
    if (!createData.ok) {
      throw new Error(createData.error || 'Failed to create payment intent');
    }

    currentPaymentIntent = createData.clientSecret;
    const paymentIntentId = currentPaymentIntent.split('_secret_')[0];

    // Step 2: Confirm payment with Stripe using Card Element
    const { paymentIntent, error: confirmError } = await stripe.confirmCardPayment(currentPaymentIntent, {
      payment_method: {
        card: cardElement,
        billing_details: {
          name: customerName,
          email: customerEmail
        }
      }
    });

    if (confirmError) {
      throw new Error(confirmError.message);
    }

    if (!paymentIntent) {
      throw new Error('Payment intent not found');
    }

    // Check if payment was successful
    if (paymentIntent.status !== 'succeeded') {
      throw new Error(`Payment failed with status: ${paymentIntent.status}`);
    }

    // Step 3: Confirm order on backend
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const discountAmount = appliedCoupon ? subtotal * appliedCoupon.discount : 0;

    const orderData = {
      customer: {
        name: customerName,
        email: customerEmail,
        street: customerStreet,
        city: customerCity,
        state: customerState,
        postal: customerPostal,
        coupon: appliedCoupon?.code || null,
        referralCode: currentReferral,
        discountAmount: discountAmount
      },
      items: cart.map(i => ({ id: i.id, name: i[`name_${currentLang}`] || i.name_es, price: i.price, qty: i.qty, cjSku: i.cjSku, cjVid: i.cjVid })),
      paymentIntentId: paymentIntentId
    };

    const checkoutRes = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData)
    });

    const checkoutData = await checkoutRes.json();
    if (checkoutData.ok) {
      const t = TRANSLATIONS[currentLang];
      alert(`${t.paymentSuccess}\n\n${t.orderNumberLabel}: ${checkoutData.order.id}\n${t.totalLabel}: $${checkoutData.order.total.toFixed(2)}\n\n${t.orderConfirmationEmail} ${customerEmail}`);

      trackEvent('Purchase', 'CompletePayment', 'stripe_payment_success', {
        value: checkoutData.order.total,
        currency: 'USD',
        content_ids: checkoutData.order.items.map(i => String(i.id))
      });

      cart = [];
      updateCartUI();
      closeCheckout();
      closeCart();
    } else {
      throw new Error(checkoutData.message || 'Failed to complete order');
    }
  } catch (err) {
    console.error('Order processing error:', err);
    alert(currentLang === 'es'
      ? `Error: ${err.message}`
      : `Error: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
    btn.innerText = originalText || btnOriginalText;
  }
}

function showToast(message) {
  let container = document.getElementById("toastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<span>☁️🐕</span> ${message}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}
