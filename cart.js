/* PADOGS — Carrito (fase 2): estado en localStorage + drawer con marca PADOGS */
(function () {
  "use strict";

  var SIZES = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];
  var PRICES = { tee: 27.99, hoodie: 49.99 };

  var STR = {
    es: {
      cart_title: "Tu carrito",
      cart_empty: "Tu carrito está vacío. El arte te espera en la espalda.",
      cart_subtotal: "Subtotal",
      cart_shipping_note: "El envío se calcula en el siguiente paso.",
      cart_checkout: "Ir a pagar",
      cart_continue: "Seguir viendo la colección",
      cart_remove: "Quitar",
      tee: "Camiseta",
      hoodie: "Hoodie",
      size: "Talla",
      added: "Agregado al carrito 🐾",
      choose_size: "Elige tu talla",
      add_to_cart: "Agregar al carrito",
      qty: "Cant."
    },
    en: {
      cart_title: "Your cart",
      cart_empty: "Your cart is empty. The art is waiting for your back.",
      cart_subtotal: "Subtotal",
      cart_shipping_note: "Shipping is calculated in the next step.",
      cart_checkout: "Go to checkout",
      cart_continue: "Keep browsing the collection",
      cart_remove: "Remove",
      tee: "Tee",
      hoodie: "Hoodie",
      size: "Size",
      added: "Added to cart 🐾",
      choose_size: "Choose your size",
      add_to_cart: "Add to cart",
      qty: "Qty"
    }
  };

  function lang() {
    return localStorage.getItem("padogs-lang") || "es";
  }
  function t(k) {
    return (STR[lang()] && STR[lang()][k]) || STR.es[k] || k;
  }
  function money(n) {
    return "$" + n.toFixed(2);
  }

  /* ===== Estado ===== */
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem("padogs-cart") || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }
  function save(items) {
    localStorage.setItem("padogs-cart", JSON.stringify(items));
  }
  var items = load();

  function keyOf(it) {
    return it.slug + "|" + it.garment + "|" + it.size;
  }
  function add(item) {
    var k = keyOf(item);
    var found = items.filter(function (i) { return keyOf(i) === k; })[0];
    if (found) found.qty = Math.min(20, found.qty + (item.qty || 1));
    else items.push({ slug: item.slug, garment: item.garment, size: item.size, qty: item.qty || 1, name_es: item.name_es, name_en: item.name_en, img: item.img });
    save(items);
    render();
    openDrawer(); // el drawer abierto es la confirmación visual
  }
  function setQty(k, qty) {
    items = items
      .map(function (i) { return keyOf(i) === k ? Object.assign({}, i, { qty: qty }) : i; })
      .filter(function (i) { return i.qty > 0; });
    save(items);
    render();
  }
  function clear() {
    items = [];
    save(items);
    render();
  }
  function count() {
    return items.reduce(function (a, i) { return a + i.qty; }, 0);
  }
  function subtotal() {
    return items.reduce(function (a, i) { return a + PRICES[i.garment] * i.qty; }, 0);
  }

  /* ===== UI: botón en el header + drawer ===== */
  var drawer, overlay, listEl, subtotalEl, countEl, toastEl;

  function buildUI() {
    // Botón del carrito en el header (si la página lo tiene)
    var actions = document.querySelector(".header-actions");
    if (actions && !document.getElementById("cartBtn")) {
      var btn = document.createElement("button");
      btn.className = "cart-btn";
      btn.id = "cartBtn";
      btn.type = "button";
      btn.setAttribute("aria-label", "Carrito");
      btn.innerHTML = '🛒 <span class="cart-count" id="cartCount">0</span>';
      actions.insertBefore(btn, actions.firstChild);
      btn.addEventListener("click", openDrawer);
    }

    overlay = document.createElement("div");
    overlay.className = "cart-overlay";
    overlay.hidden = true;
    drawer = document.createElement("aside");
    drawer.className = "cart-drawer";
    drawer.setAttribute("aria-label", t("cart_title"));
    drawer.innerHTML =
      '<div class="cart-head">' +
        '<div class="cart-head-brand"><img src="img/logo.png" alt="" class="cart-logo"><h3 id="cartTitle"></h3></div>' +
        '<button class="cart-close" id="cartClose" type="button" aria-label="Cerrar">✕</button>' +
      "</div>" +
      '<div class="cart-items" id="cartItems"></div>' +
      '<div class="cart-foot">' +
        '<div class="cart-row"><span id="cartSubtotalLabel"></span><strong id="cartSubtotal"></strong></div>' +
        '<p class="cart-note" id="cartShipNote"></p>' +
        '<a class="btn btn-primary cart-checkout-btn" id="cartCheckoutBtn" href="checkout.html"></a>' +
        '<button class="cart-continue" id="cartContinue" type="button"></button>' +
      "</div>";
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    toastEl = document.createElement("div");
    toastEl.className = "cart-toast";
    toastEl.hidden = true;
    document.body.appendChild(toastEl);

    listEl = drawer.querySelector("#cartItems");
    subtotalEl = drawer.querySelector("#cartSubtotal");
    countEl = document.getElementById("cartCount");

    drawer.querySelector("#cartClose").addEventListener("click", closeDrawer);
    drawer.querySelector("#cartContinue").addEventListener("click", closeDrawer);
    overlay.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeDrawer();
    });
    window.addEventListener("padogs:lang", render);
  }

  function render() {
    if (!drawer) return;
    drawer.querySelector("#cartTitle").textContent = t("cart_title");
    drawer.querySelector("#cartSubtotalLabel").textContent = t("cart_subtotal");
    drawer.querySelector("#cartShipNote").textContent = t("cart_shipping_note");
    drawer.querySelector("#cartCheckoutBtn").textContent = t("cart_checkout");
    drawer.querySelector("#cartContinue").textContent = t("cart_continue");
    subtotalEl.textContent = money(subtotal());
    if (countEl) countEl.textContent = String(count());

    if (items.length === 0) {
      listEl.innerHTML = '<p class="cart-empty">' + t("cart_empty") + "</p>";
      drawer.querySelector("#cartCheckoutBtn").classList.add("disabled");
      return;
    }
    drawer.querySelector("#cartCheckoutBtn").classList.remove("disabled");
    listEl.innerHTML = "";
    items.forEach(function (i) {
      var k = keyOf(i);
      var row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML =
        '<img class="cart-item-img" src="' + (i.img || "") + '" alt="">' +
        '<div class="cart-item-info">' +
          '<p class="cart-item-name">' + (lang() === "en" ? i.name_en : i.name_es) + "</p>" +
          '<p class="cart-item-meta">' + t(i.garment) + " · " + t("size") + " " + i.size + " · Negro</p>" +
          '<div class="cart-qty">' +
            '<button type="button" data-dec aria-label="-">−</button>' +
            '<span>' + i.qty + "</span>" +
            '<button type="button" data-inc aria-label="+">+</button>' +
          "</div>" +
        "</div>" +
        '<div class="cart-item-side">' +
          '<strong>' + money(PRICES[i.garment] * i.qty) + "</strong>" +
          '<button class="cart-remove" type="button">' + t("cart_remove") + "</button>" +
        "</div>";
      row.querySelector("[data-dec]").addEventListener("click", function () { setQty(k, i.qty - 1); });
      row.querySelector("[data-inc]").addEventListener("click", function () { setQty(k, Math.min(20, i.qty + 1)); });
      row.querySelector(".cart-remove").addEventListener("click", function () { setQty(k, 0); });
      listEl.appendChild(row);
    });
  }

  function openDrawer() {
    render();
    overlay.hidden = false;
    drawer.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeDrawer() {
    if (!drawer) return;
    overlay.hidden = true;
    drawer.classList.remove("open");
    document.body.style.overflow = "";
  }

  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }

  /* ===== Selector de talla (para el modal de producto) ===== */
  function sizePicker(selected) {
    var wrap = document.createElement("div");
    wrap.className = "size-picker";
    var label = document.createElement("p");
    label.className = "size-label";
    label.textContent = t("choose_size");
    wrap.appendChild(label);
    var row = document.createElement("div");
    row.className = "size-row";
    SIZES.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "size-pill" + (s === selected ? " active" : "");
      b.textContent = s;
      b.setAttribute("data-size", s);
      b.addEventListener("click", function () {
        row.querySelectorAll(".size-pill").forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        wrap.setAttribute("data-selected", s);
      });
      row.appendChild(b);
    });
    wrap.setAttribute("data-selected", selected || "M");
    wrap.appendChild(row);
    return wrap;
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildUI();
    render();
  });

  window.PadogsCart = {
    add: add,
    clear: clear,
    items: function () { return items.slice(); },
    count: count,
    subtotal: subtotal,
    open: openDrawer,
    close: closeDrawer,
    sizePicker: sizePicker,
    PRICES: PRICES,
    SIZES: SIZES,
    t: t,
  };
})();
