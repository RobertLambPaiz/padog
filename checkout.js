/* PADOGS — Checkout (fase 2): datos + envío Printify + pago Stripe */
(function () {
  "use strict";

  var T = {
    es: {
      hero_tagline: "Del pasado al streetwear",
      co_title: "Finalizar compra",
      co_contact: "Tus datos",
      co_name: "Nombre completo",
      co_email: "Correo electrónico",
      co_phone: "Teléfono",
      co_address: "Dirección de envío",
      co_addr1: "Calle y número",
      co_addr2: "Apto / suite (opcional)",
      co_city: "Ciudad",
      co_state: "Estado / provincia",
      co_zip: "Código postal",
      co_country: "País",
      co_calc_shipping: "Calcular envío",
      co_continue: "Continuar al pago",
      co_card: "Tu tarjeta",
      co_pay: "Pagar ahora",
      co_secure: "🔒 Pago seguro con tarjeta · Producción bajo pedido · El arte va en la espalda, la firma en el corazón.",
      co_summary: "Tu pedido",
      co_subtotal: "Subtotal",
      co_shipping: "Envío",
      co_tax_note: "Los impuestos, si aplican, se calculan al pagar.",
      co_back: "← Seguir viendo la colección",
      co_back2: "Ver la colección Japón",
      co_empty: "Tu carrito está vacío. El arte te espera en la espalda.",
      foot_shipping: "Envíos y devoluciones",
      foot_privacy: "Privacidad",
      foot_terms: "Términos",
      tee: "Camiseta",
      hoodie: "Hoodie",
      size: "Talla",
      calc_loading: "Calculando…",
      pay_loading: "Abriendo el pago seguro…",
      pay_processing: "Procesando pago…",
      err_card: "Revisa los datos de tu tarjeta e inténtalo de nuevo.",
      err_fields: "Completa los campos marcados para calcular el envío.",
      err_shipping: "No se pudo calcular el envío. Revisa la dirección e inténtalo de nuevo.",
      err_pay: "No se pudo iniciar el pago. Inténtalo de nuevo.",
      err_not_configured: "El pago en esta página todavía se está configurando. Mientras tanto puedes comprar en nuestra tienda:",
      err_store_link: "Ir a la tienda PADOGS"
    },
    en: {
      hero_tagline: "From the past to streetwear",
      co_title: "Checkout",
      co_contact: "Your details",
      co_name: "Full name",
      co_email: "Email",
      co_phone: "Phone",
      co_address: "Shipping address",
      co_addr1: "Street address",
      co_addr2: "Apt / suite (optional)",
      co_city: "City",
      co_state: "State / province",
      co_zip: "ZIP / postal code",
      co_country: "Country",
      co_calc_shipping: "Calculate shipping",
      co_continue: "Continue to payment",
      co_card: "Your card",
      co_pay: "Pay now",
      co_secure: "🔒 Secure card payment · Made to order · The art on your back, the signature on your heart.",
      co_summary: "Your order",
      co_subtotal: "Subtotal",
      co_shipping: "Shipping",
      co_tax_note: "Taxes, if applicable, are calculated at payment.",
      co_back: "← Keep browsing the collection",
      co_back2: "Shop the Japan collection",
      co_empty: "Your cart is empty. The art is waiting for your back.",
      foot_shipping: "Shipping & returns",
      foot_privacy: "Privacy",
      foot_terms: "Terms",
      tee: "Tee",
      hoodie: "Hoodie",
      size: "Size",
      calc_loading: "Calculating…",
      pay_loading: "Opening secure payment…",
      pay_processing: "Processing payment…",
      err_card: "Check your card details and try again.",
      err_fields: "Fill in the highlighted fields to calculate shipping.",
      err_shipping: "Couldn't calculate shipping. Check the address and try again.",
      err_pay: "Couldn't start the payment. Please try again.",
      err_not_configured: "Payment on this page is still being set up. In the meantime you can buy in our store:",
      err_store_link: "Go to the PADOGS store"
    }
  };

  var lang = localStorage.getItem("padogs-lang") || "es";
  function t(k) { return (T[lang] && T[lang][k]) || T.es[k] || k; }
  function money(cents) { return "$" + (cents / 100).toFixed(2); }

  var form = document.getElementById("checkoutForm");
  var shipBtn = document.getElementById("shipBtn");
  var payBtn = document.getElementById("payBtn");
  var continueBtn = document.getElementById("continueBtn");
  var paymentSection = document.getElementById("paymentSection");
  var ratesEl = document.getElementById("shipRates");
  var errEl = document.getElementById("checkoutError");

  /* ===== Pago embebido (Stripe Payment Element en nuestra página) ===== */
  var stripe = null;
  var elements = null;
  var clientSecret = null;

  function invalidatePayment() {
    // Cambió el envío o la dirección: el PaymentIntent ya no vale.
    clientSecret = null;
    elements = null;
    paymentSection.hidden = true;
    continueBtn.hidden = false;
    payBtn.disabled = true;
    document.getElementById("paymentElement").innerHTML = "";
  }

  continueBtn.addEventListener("click", function () {
    hideError();
    if (!chosenRate) return;
    continueBtn.disabled = true;
    continueBtn.textContent = t("pay_loading");
    fetch("/api/config")
      .then(function (r) { return r.json(); })
      .then(function (cfg) {
        if (!cfg.publishableKey) throw new Error("no-config");
        if (!stripe) stripe = Stripe(cfg.publishableKey);
        return fetch("/api/payment-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cartItems(),
            address: formAddress(),
            shipping: { method: chosenRate.method, amount_cents: chosenRate.amount_cents },
            lang: lang,
          }),
        });
      })
      .then(function (r) {
        return r.json().then(function (data) { return { status: r.status, data: data }; });
      })
      .then(function (res) {
        continueBtn.disabled = false;
        continueBtn.textContent = t("co_continue");
        if (res.status === 200 && res.data.clientSecret) {
          clientSecret = res.data.clientSecret;
          elements = stripe.elements({
            clientSecret: clientSecret,
            appearance: {
              theme: "night",
              variables: {
                colorPrimary: "#e03c31",
                colorBackground: "#111111",
                colorText: "#f5f5f5",
                colorDanger: "#ff6b61",
                fontFamily: "'Noto Sans', sans-serif",
                borderRadius: "10px",
              },
            },
          });
          elements.create("payment", { layout: "tabs" }).mount("#paymentElement");
          paymentSection.hidden = false;
          continueBtn.hidden = true;
          payBtn.disabled = false;
          paymentSection.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        if (res.status === 503) showError(t("err_not_configured"), true);
        else showError(t("err_pay"));
      })
      .catch(function () {
        continueBtn.disabled = false;
        continueBtn.textContent = t("co_continue");
        showError(t("err_pay"));
      });
  });
  var chosenRate = null;

  function cartItems() {
    return window.PadogsCart ? window.PadogsCart.items() : [];
  }

  function renderSummary() {
    var items = cartItems();
    var box = document.getElementById("summaryItems");
    box.innerHTML = "";
    var subtotal = 0;
    items.forEach(function (i) {
      var price = window.PadogsCart.PRICES[i.garment];
      subtotal += price * i.qty;
      var row = document.createElement("div");
      row.className = "summary-item";
      row.innerHTML =
        '<img src="' + (i.img || "") + '" alt="">' +
        '<div><p class="summary-item-name">' + (lang === "en" ? i.name_en : i.name_es) + "</p>" +
        '<p class="summary-item-meta">' + t(i.garment) + " · " + t("size") + " " + i.size + " · Negro ×" + i.qty + "</p></div>" +
        "<strong>" + money(price * 100 * i.qty) + "</strong>";
      box.appendChild(row);
    });
    document.getElementById("sumSubtotal").textContent = money(Math.round(subtotal * 100));
    updateTotal();
  }

  function updateTotal() {
    var subtotal = Math.round(window.PadogsCart.subtotal() * 100);
    var ship = chosenRate ? chosenRate.amount_cents : 0;
    document.getElementById("sumShipping").textContent = chosenRate ? money(ship) : "—";
    document.getElementById("sumTotal").textContent = money(subtotal + ship);
    continueBtn.disabled = !chosenRate;
  }

  function showError(msg, withStoreLink) {
    errEl.hidden = false;
    errEl.innerHTML = "";
    errEl.appendChild(document.createTextNode(msg));
    if (withStoreLink) {
      var a = document.createElement("a");
      a.href = "https://padogs.printify.me";
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = " " + t("err_store_link");
      errEl.appendChild(a);
    }
  }
  function hideError() { errEl.hidden = true; }

  function formAddress() {
    var fd = new FormData(form);
    return {
      name: String(fd.get("name") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      address1: String(fd.get("address1") || "").trim(),
      address2: String(fd.get("address2") || "").trim(),
      city: String(fd.get("city") || "").trim(),
      state: String(fd.get("state") || "").trim(),
      zip: String(fd.get("zip") || "").trim(),
      country: String(fd.get("country") || "US").trim(),
    };
  }

  function markInvalid() {
    var ok = true;
    form.querySelectorAll("[required]").forEach(function (input) {
      var bad = !String(input.value || "").trim() ||
        (input.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value));
      input.classList.toggle("invalid", bad);
      if (bad) ok = false;
    });
    return ok;
  }

  shipBtn.addEventListener("click", function () {
    hideError();
    if (!markInvalid()) {
      showError(t("err_fields"));
      return;
    }
    shipBtn.disabled = true;
    var original = shipBtn.textContent;
    shipBtn.textContent = t("calc_loading");
    fetch("/api/shipping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cartItems(), address: formAddress() }),
    })
      .then(function (r) {
        return r.json().then(function (data) { return { status: r.status, data: data }; });
      })
      .then(function (res) {
        shipBtn.disabled = false;
        shipBtn.textContent = original;
        if (res.status === 503) {
          showError(t("err_not_configured"), true);
          return;
        }
        if (res.status !== 200 || !res.data.rates) {
          showError(t("err_shipping"));
          return;
        }
        renderRates(res.data.rates);
      })
      .catch(function () {
        shipBtn.disabled = false;
        shipBtn.textContent = original;
        showError(t("err_shipping"));
      });
  });

  function renderRates(rates) {
    ratesEl.hidden = false;
    ratesEl.innerHTML = "";
    rates.forEach(function (rate, idx) {
      var label = document.createElement("label");
      label.className = "ship-rate";
      label.innerHTML =
        '<input type="radio" name="shipMethod" value="' + rate.method + '"' + (idx === 0 ? " checked" : "") + ">" +
        "<span>" + (lang === "en" ? rate.label_en : rate.label_es) + "</span>" +
        "<strong>" + money(rate.amount_cents) + "</strong>";
      label.querySelector("input").addEventListener("change", function () {
        chosenRate = rate;
        invalidatePayment();
        updateTotal();
      });
      ratesEl.appendChild(label);
    });
    chosenRate = rates[0];
    invalidatePayment();
    updateTotal();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    hideError();
    if (!stripe || !elements || !clientSecret) return;
    payBtn.disabled = true;
    payBtn.textContent = t("pay_processing");
    stripe
      .confirmPayment({
        elements: elements,
        clientSecret: clientSecret,
        confirmParams: {
          return_url: window.location.origin + "/success.html",
        },
        redirect: "if_required",
      })
      .then(function (result) {
        if (result.error) {
          payBtn.disabled = false;
          payBtn.textContent = t("co_pay");
          showError(result.error.message || t("err_card"));
          return;
        }
        var pi = result.paymentIntent;
        if (pi && pi.status === "succeeded") {
          window.location.href = "success.html?payment_intent=" + encodeURIComponent(pi.id);
          return;
        }
        // processing u otro estado: la página de éxito consulta el estado real.
        if (pi) {
          window.location.href = "success.html?payment_intent=" + encodeURIComponent(pi.id);
          return;
        }
        payBtn.disabled = false;
        payBtn.textContent = t("co_pay");
        showError(t("err_card"));
      })
      .catch(function () {
        payBtn.disabled = false;
        payBtn.textContent = t("co_pay");
        showError(t("err_pay"));
      });
  });

  /* ===== Idioma ===== */
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (T[lang][key]) el.textContent = T[lang][key];
    });
    document.getElementById("langBtn").textContent = lang === "es" ? "EN" : "ES";
    renderSummary();
  }
  document.getElementById("langBtn").addEventListener("click", function () {
    lang = lang === "es" ? "en" : "es";
    localStorage.setItem("padogs-lang", lang);
    applyLang();
    window.dispatchEvent(new CustomEvent("padogs:lang", { detail: lang }));
  });

  document.addEventListener("DOMContentLoaded", function () {
    if (cartItems().length === 0) {
      document.querySelector(".checkout-grid").hidden = true;
      document.getElementById("checkoutEmpty").hidden = false;
    }
    applyLang();
  });
})();
