/* PADOGS v1 — grilla de productos, modal de detalle, voto local y motor ES/EN */
(function () {
  "use strict";

  var T = {
    es: {
      nav_collection: "Colección Japón",
      nav_next: "¿Cuál sigue?",
      nav_brand: "La marca",
      hero_tagline: "Del pasado al streetwear",
      hero_sub: "Colecciones de civilizaciones antiguas, una a la vez. Arte de hace siglos en tu espalda, nuestro dálmata en el pecho. Japón es la primera.",
      hero_cta: "Ver la colección Japón",
      col_kicker: "Colección 01",
      col_title: "Japón",
      col_sub: "Grabados ukiyo-e de hace 200 años, de maestros como Hokusai, Hiroshige y Kuniyoshi, impresos en grande en tu espalda. El dálmata va pequeño, sobre el corazón.",
      col_note: "Camiseta $27.99 · Hoodie $49.99 · Tallas S a 5XL · Pago seguro con Stripe, sin salir de PADOGS.",
      next_kicker: "Tú decides",
      next_title: "Japón fue la primera. ¿Cuál sigue?",
      next_sub: "PADOGS hace una colección por civilización antigua. Vota por la siguiente: la más votada es la próxima colección.",
      vote_china: "China",
      vote_china_d: "Dragones, tinta y dinastías",
      vote_vikings: "Vikingos",
      vote_vikings_d: "Runas, cuervos y mares del norte",
      vote_egypt: "Egipto",
      vote_egypt_d: "Faraones, oro y jeroglíficos",
      vote_greece: "Grecia",
      vote_grecia_d: "Dioses, héroes y mármol",
      next_social: "También puedes votar en nuestras redes: busca @padogsclub en Instagram y TikTok y deja tu voto en los comentarios.",
      brand_kicker: "La marca",
      brand_title: "El arte en la espalda. La firma en el corazón.",
      brand_p1: "PADOGS lleva las civilizaciones antiguas al streetwear. Cada colección rescata el arte de una civilización —empezamos con Japón y sus grabados ukiyo-e de hace 200 años— y lo imprime en grande en la espalda de camisetas y hoodies negros.",
      brand_p2: "Nuestro dálmata va pequeño, sobre el corazón, como firma. Sin logos gigantes. Sin ruido. Solo la firma.",
      brand_p3: "Después de Japón vienen China, Mesoamérica, los vikingos, Egipto, Grecia, Roma, Persia, India y los celtas. Una civilización a la vez, y el orden lo decides tú con tu voto.",
      foot_shipping: "Envíos y devoluciones",
      foot_privacy: "Privacidad",
      foot_terms: "Términos",
      modal_sizes: "Tallas S a 5XL · Negro · Estampado grande en la espalda, dálmata en el pecho",
      modal_note: "Pago seguro con Stripe. Producción bajo pedido con Printify.",
      buy_tee: "Camiseta $27.99",
      buy_hoodie: "Hoodie $49.99",
      filter_tee: "Camisetas",
      filter_hoodie: "Hoodies",
      buy_btn_tee: "Comprar camiseta · $27.99",
      buy_btn_hoodie: "Comprar hoodie · $49.99",
      garment_tee: "Camiseta",
      garment_hoodie: "Hoodie",
      price_tee: "$27.99",
      price_hoodie: "$49.99",
      view_detail: "Ver la historia",
      price_line: "Camiseta $27.99 · Hoodie $49.99",
      vote_thanks: "¡Voto registrado! Gracias por decidir la próxima colección. 🐾",
      vote_changed: "¡Voto actualizado! Gracias por decidir la próxima colección. 🐾",
      vote_names: { china: "China", vikingos: "Vikingos", egipto: "Egipto", grecia: "Grecia" },
      thumb_art: "La obra",
      thumb_tee_back: "Camiseta espalda",
      thumb_tee_front: "Camiseta frente",
      thumb_hoodie_back: "Hoodie espalda",
      thumb_hoodie_front: "Hoodie frente"
    },
    en: {
      nav_collection: "Japan Collection",
      nav_next: "What's next?",
      nav_brand: "The brand",
      hero_tagline: "From the past to streetwear",
      hero_sub: "Collections from ancient civilizations, one at a time. Centuries-old art on your back, our Dalmatian on your chest. Japan is the first.",
      hero_cta: "Shop the Japan collection",
      col_kicker: "Collection 01",
      col_title: "Japan",
      col_sub: "200-year-old ukiyo-e prints by masters like Hokusai, Hiroshige and Kuniyoshi, printed large on your back. The Dalmatian goes small, over your heart.",
      col_note: "Tee $27.99 · Hoodie $49.99 · Sizes S to 5XL · Secure payment with Stripe, without leaving PADOGS.",
      next_kicker: "You decide",
      next_title: "Japan was the first. What's next?",
      next_sub: "PADOGS makes one collection per ancient civilization. Vote for the next one: the most voted becomes the next collection.",
      vote_china: "China",
      vote_china_d: "Dragons, ink and dynasties",
      vote_vikings: "Vikings",
      vote_vikings_d: "Runes, ravens and northern seas",
      vote_egypt: "Egypt",
      vote_egypt_d: "Pharaohs, gold and hieroglyphs",
      vote_greece: "Greece",
      vote_grecia_d: "Gods, heroes and marble",
      next_social: "You can also vote on our socials: find @padogsclub on Instagram and TikTok and leave your vote in the comments.",
      brand_kicker: "The brand",
      brand_title: "The art on your back. The signature on your heart.",
      brand_p1: "PADOGS brings ancient civilizations to streetwear. Each collection rescues the art of one civilization — we started with Japan and its 200-year-old ukiyo-e prints — and prints it large on the back of black tees and hoodies.",
      brand_p2: "Our Dalmatian goes small, over your heart, as a signature. No giant logos. No noise. Just the signature.",
      brand_p3: "After Japan come China, Mesoamerica, the Vikings, Egypt, Greece, Rome, Persia, India and the Celts. One civilization at a time, and you decide the order with your vote.",
      foot_shipping: "Shipping & returns",
      foot_privacy: "Privacy",
      foot_terms: "Terms",
      modal_sizes: "Sizes S to 5XL · Black · Large back print, Dalmatian on the chest",
      modal_note: "Secure payment with Stripe. Made to order with Printify.",
      buy_tee: "Tee $27.99",
      buy_hoodie: "Hoodie $49.99",
      filter_tee: "Tees",
      filter_hoodie: "Hoodies",
      buy_btn_tee: "Buy tee · $27.99",
      buy_btn_hoodie: "Buy hoodie · $49.99",
      garment_tee: "Tee",
      garment_hoodie: "Hoodie",
      price_tee: "$27.99",
      price_hoodie: "$49.99",
      view_detail: "Read the story",
      price_line: "Tee $27.99 · Hoodie $49.99",
      vote_thanks: "Vote saved! Thanks for deciding the next collection. 🐾",
      vote_changed: "Vote updated! Thanks for deciding the next collection. 🐾",
      vote_names: { china: "China", vikingos: "Vikings", egipto: "Egypt", grecia: "Greece" },
      thumb_art: "The artwork",
      thumb_tee_back: "Tee back",
      thumb_tee_front: "Tee front",
      thumb_hoodie_back: "Hoodie back",
      thumb_hoodie_front: "Hoodie front"
    }
  };

  var lang = localStorage.getItem("padogs-lang") || "es";
  var products = [];
  var currentProduct = null;
  var gridGarment = "tee"; /* prenda elegida en el filtro de la grilla */

  function t(key) { return (T[lang] && T[lang][key]) || T.es[key] || key; }
  function field(p, base) { return p[base + "_" + lang] || p[base + "_es"]; }
  function artistName(p) {
    if (lang === "en" && p.artist === "Escuela de Hokusai") return "Hokusai School";
    return p.artist;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (T[lang][key]) el.textContent = T[lang][key];
    });
    document.getElementById("langBtn").textContent = lang === "es" ? "EN" : "ES";
    renderGrid();
    if (currentProduct) fillModal(currentProduct);
    paintVote();
    window.dispatchEvent(new CustomEvent("padogs:lang", { detail: lang }));
  }

  /* ===== Grilla ===== */
  function cardImage(p) {
    if (gridGarment === "hoodie") return p.hoodie_back || p.hoodie_front || p.tee_back;
    return p.tee_back;
  }

  function renderGrid() {
    var grid = document.getElementById("productGrid");
    grid.innerHTML = "";
    products.forEach(function (p) {
      var card = document.createElement("article");
      card.className = "card";
      card.innerHTML =
        '<div class="card-media" data-open="' + p.slug + '">' +
          '<img src="' + cardImage(p) + '" alt="' + field(p, "name") + '" loading="lazy">' +
        "</div>" +
        '<div class="card-body">' +
          '<p class="card-hook">' + field(p, "hook") + "</p>" +
          '<p class="card-name">' + field(p, "name") + "</p>" +
          '<p class="card-credit">' + artistName(p) + " · " + p.year + "</p>" +
          '<p class="card-price">' + t("garment_" + gridGarment) + " · " + t("price_" + gridGarment) + "</p>" +
          '<div class="card-actions">' +
            '<button class="btn btn-primary" type="button" data-buy="' + p.slug + '" data-garment="' + gridGarment + '">' + t("buy_btn_" + gridGarment) + "</button>" +
            '<button class="card-detail-link" type="button" data-open="' + p.slug + '">' + t("view_detail") + "</button>" +
          "</div>" +
        "</div>";
      grid.appendChild(card);
    });
    grid.querySelectorAll("[data-open]").forEach(function (el) {
      el.addEventListener("click", function () {
        var slug = el.getAttribute("data-open");
        var p = products.filter(function (x) { return x.slug === slug; })[0];
        if (p) openModal(p, gridGarment);
      });
    });
    grid.querySelectorAll("[data-buy]").forEach(function (el) {
      el.addEventListener("click", function () {
        var slug = el.getAttribute("data-buy");
        var p = products.filter(function (x) { return x.slug === slug; })[0];
        if (p) openModal(p, el.getAttribute("data-garment"));
      });
    });
  }

  /* ===== Filtro de prenda (camisetas / hoodies) ===== */
  var garmentFilter = document.getElementById("garmentFilter");
  if (garmentFilter) {
    garmentFilter.querySelectorAll(".filter-pill").forEach(function (b) {
      b.addEventListener("click", function () {
        gridGarment = b.getAttribute("data-filter") === "hoodie" ? "hoodie" : "tee";
        garmentFilter.querySelectorAll(".filter-pill").forEach(function (x) {
          x.classList.toggle("active", x === b);
        });
        renderGrid();
      });
    });
  }

  /* ===== Modal ===== */
  var overlay = document.getElementById("modalOverlay");
  var modalImg = document.getElementById("modalImg");
  var modalThumbs = document.getElementById("modalThumbs");

  function modalImages(p) {
    /* Galería separada por prenda: solo las fotos de la prenda elegida + la obra */
    var back = modalGarment === "hoodie" ? (p.hoodie_back || p.hoodie_front) : p.tee_back;
    var front = modalGarment === "hoodie" ? p.hoodie_front : p.tee_front;
    var imgs = [{ src: back, label: t("thumb_" + modalGarment + "_back") }];
    if (front && front !== back) imgs.push({ src: front, label: t("thumb_" + modalGarment + "_front") });
    imgs.push({ src: p.art, label: t("thumb_art") });
    return imgs;
  }

  function renderModalGallery(p) {
    var imgs = modalImages(p);
    modalImg.src = imgs[0].src;
    modalImg.alt = field(p, "name");
    modalThumbs.innerHTML = "";
    imgs.forEach(function (im, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.title = im.label;
      if (i === 0) b.className = "active";
      b.innerHTML = '<img src="' + im.src + '" alt="' + im.label + '">';
      b.addEventListener("click", function () {
        modalImg.src = im.src;
        modalThumbs.querySelectorAll("button").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
      });
      modalThumbs.appendChild(b);
    });
  }

  var modalGarment = "tee";

  function fillModal(p) {
    document.getElementById("modalHook").textContent = field(p, "hook");
    document.getElementById("modalTitle").textContent = field(p, "name");
    document.getElementById("modalCredit").textContent =
      field(p, "title") + " — " + artistName(p) + ", " + p.year;
    document.getElementById("modalStory").textContent = field(p, "story");

    // Selector de prenda (camiseta / hoodie) con precios
    var toggle = document.getElementById("modalGarmentToggle");
    toggle.querySelectorAll(".garment-pill").forEach(function (b) {
      var g = b.getAttribute("data-garment");
      b.textContent = g === "tee" ? t("buy_tee") : t("buy_hoodie");
      b.classList.toggle("active", g === modalGarment);
      b.onclick = function () {
        modalGarment = g;
        toggle.querySelectorAll(".garment-pill").forEach(function (x) {
          x.classList.toggle("active", x.getAttribute("data-garment") === g);
        });
        renderModalGallery(p);
      };
    });

    // Selector de talla + botón de agregar al carrito
    var pickerWrap = document.getElementById("modalSizePicker");
    pickerWrap.innerHTML = "";
    var picker = window.PadogsCart
      ? window.PadogsCart.sizePicker("M")
      : document.createElement("div");
    pickerWrap.appendChild(picker);

    var addBtn = document.getElementById("modalAddBtn");
    addBtn.textContent = window.PadogsCart ? window.PadogsCart.t("add_to_cart") : "Agregar al carrito";
    addBtn.onclick = function () {
      if (!window.PadogsCart) return;
      var size = picker.getAttribute("data-selected") || "M";
      window.PadogsCart.add({
        slug: p.slug,
        garment: modalGarment,
        size: size,
        qty: 1,
        name_es: p.name_es,
        name_en: p.name_en,
        img: modalGarment === "tee" ? p.tee_back : (p.hoodie_back || p.hoodie_front),
      });
      closeModal();
    };

    renderModalGallery(p);
  }

  function openModal(p, garment) {
    currentProduct = p;
    modalGarment = garment === "hoodie" ? "hoodie" : "tee";
    fillModal(p);
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    overlay.hidden = true;
    currentProduct = null;
    document.body.style.overflow = "";
  }
  document.getElementById("modalClose").addEventListener("click", closeModal);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeModal(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

  /* ===== Voto (local, sin backend en v1) ===== */
  var voteMsg = document.getElementById("voteMsg");
  function paintVote() {
    var v = localStorage.getItem("padogs-vote");
    document.querySelectorAll(".vote-card").forEach(function (c) {
      c.classList.toggle("voted", c.getAttribute("data-vote") === v);
    });
  }
  document.querySelectorAll(".vote-card").forEach(function (c) {
    c.addEventListener("click", function () {
      var prev = localStorage.getItem("padogs-vote");
      var v = c.getAttribute("data-vote");
      localStorage.setItem("padogs-vote", v);
      paintVote();
      voteMsg.textContent = prev && prev !== v ? t("vote_changed") : t("vote_thanks");
    });
  });

  /* ===== Menú móvil e idioma ===== */
  var menuBtn = document.getElementById("menuBtn");
  var nav = document.getElementById("mainNav");
  menuBtn.addEventListener("click", function () {
    var open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { nav.classList.remove("open"); });
  });
  document.getElementById("langBtn").addEventListener("click", function () {
    lang = lang === "es" ? "en" : "es";
    localStorage.setItem("padogs-lang", lang);
    applyLang();
  });

  /* ===== Carga de productos ===== */
  fetch("products.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      products = data.products || [];
      applyLang();
    })
    .catch(function (err) {
      document.getElementById("productGrid").innerHTML =
        '<p style="color:#aaa">No se pudo cargar la colección. Recarga la página.</p>';
      console.error(err);
    });
})();
