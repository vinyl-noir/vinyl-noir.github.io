/* VINYL NOIR — интерфейс магазина */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const DATA = window.VN_DATA;
  const PRODUCTS = DATA.products;
  const CART_KEY = "vn_cart_v1";
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const money = (n) => new Intl.NumberFormat("ru-RU").format(n) + " ₽";
  const esc = (s) =>
    String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const getProduct = (id) => PRODUCTS.find((p) => p.id === id) || null;
  const indexOfProduct = (id) => PRODUCTS.findIndex((p) => p.id === id);
  const lotNo = (p) => "VN—" + String(indexOfProduct(p.id) + 1).padStart(3, "0");

  /* ---------------- Cart ---------------- */
  let cart = loadCart();
  let lastFocus = null;

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return Array.from(new Set(raw.filter((id) => getProduct(id))));
    } catch (e) {
      return [];
    }
  }
  function saveCart() {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
  }
  function cartTotal() {
    return cart.reduce((sum, id) => {
      const p = getProduct(id);
      return sum + (p ? p.price : 0);
    }, 0);
  }

  function updateCartUI() {
    $$("[data-cart-count]").forEach((el) => {
      el.textContent = String(cart.length);
      el.classList.toggle("is-zero", cart.length === 0);
    });
    renderDrawer();
    renderCheckoutSummary();
    syncProductButton();
    $$("[data-add]").forEach((btn) => {
      const inCart = cart.includes(btn.getAttribute("data-add"));
      btn.classList.toggle("is-added", inCart);
      if (btn.classList.contains("quick-add")) btn.textContent = inCart ? "✓" : "+";
    });
  }

  function addToCart(id) {
    const p = getProduct(id);
    if (!p) return;
    if (cart.includes(id)) {
      showToast("Этот лот уже в корзине");
      openDrawer();
      return;
    }
    cart.push(id);
    saveCart();
    updateCartUI();
    showToast(p.artist + " — " + p.title + " · добавлено");
    openDrawer();
  }

  function removeFromCart(id) {
    cart = cart.filter((x) => x !== id);
    saveCart();
    updateCartUI();
    showToast("Лот убран из корзины");
  }

  function openDrawer() {
    const drawer = $("#cartDrawer");
    const overlay = $("#overlay");
    if (!drawer) return;
    lastFocus = document.activeElement;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    if (overlay) overlay.classList.add("is-open");
    document.body.classList.add("is-locked");
    const close = drawer.querySelector(".drawer__close");
    if (close) setTimeout(() => close.focus(), 60);
  }
  function closeDrawer() {
    const drawer = $("#cartDrawer");
    const overlay = $("#overlay");
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    if (overlay) overlay.classList.remove("is-open");
    if (!$("#checkoutModal") || !$("#checkoutModal").classList.contains("is-open")) {
      document.body.classList.remove("is-locked");
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function renderDrawer() {
    const body = $("#drawerBody");
    if (!body) return;
    const countEl = $("#drawerCount");
    if (countEl) countEl.textContent = cart.length ? "(" + cart.length + ")" : "(0)";

    if (!cart.length) {
      body.innerHTML =
        '<div class="cart-empty">' +
        '<p class="eyebrow muted">Корзина пуста</p>' +
        '<p class="display">Тишина.</p>' +
        '<p>Каждый лот существует в единственном экземпляре. Найдите свой — остальное подождёт.</p>' +
        '<a class="btn" href="catalog.html">Открыть коллекцию <span class="arr">→</span></a>' +
        "</div>";
    } else {
      body.innerHTML = cart
        .map((id) => {
          const p = getProduct(id);
          if (!p) return "";
          return (
            '<article class="cart-item">' +
            '<a href="product.html?id=' + encodeURIComponent(p.id) + '">' +
            '<img class="cart-item__img" src="' + esc(p.image) + '" alt="' + esc(p.artist + " — " + p.title) + '" width="78" height="96" loading="lazy">' +
            "</a>" +
            '<div class="cart-item__main">' +
            '<p class="cart-item__artist">' + esc(p.artist) + "</p>" +
            '<h3 class="cart-item__title"><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.title) + "</a></h3>" +
            '<p class="cart-item__meta">' + p.year + " · " + esc(p.label) + " · " + esc(p.media + "/" + p.sleeve) + "</p>" +
            "</div>" +
            '<div class="cart-item__side">' +
            '<span class="cart-item__price">' + money(p.price) + "</span>" +
            '<button class="cart-item__remove" type="button" data-remove="' + esc(p.id) + '">Убрать</button>' +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    }

    const foot = $("#drawerFoot");
    if (foot) foot.hidden = cart.length === 0;
    const total = $("#drawerTotal");
    if (total) total.textContent = money(cartTotal());
  }

  function syncProductButton() {
    const btn = $("#productAddBtn");
    if (!btn) return;
    const id = btn.getAttribute("data-add");
    if (!id) return;
    const inCart = cart.includes(id);
    btn.classList.toggle("is-added", inCart);
    const label = btn.querySelector("[data-btn-label]");
    if (label) label.textContent = inCart ? "В корзине — открыть" : "Добавить в корзину";
  }

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  function showToast(text) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  /* ---------------- Cards ---------------- */
  function cardHTML(p, i) {
    const badge = p.badge ? '<span class="card__badge">' + esc(p.badge) + "</span>" : "";
    const old = p.oldPrice ? "<s>" + money(p.oldPrice) + "</s>" : "";
    return (
      '<article class="card reveal" data-delay="' + (i % 4) + '">' +
      '<a class="card__media" href="product.html?id=' + encodeURIComponent(p.id) + '" aria-label="' + esc(p.artist + " — " + p.title) + '">' +
      '<img src="' + esc(p.image) + '" alt="' + esc(p.artist + " — " + p.title) + '" decoding="async"' + (p.imagePos ? ' style="object-position:' + esc(p.imagePos) + '"' : "") + ">" +
      badge +
      '<span class="card__no">' + lotNo(p) + "</span>" +
      "</a>" +
      '<div class="card__body">' +
      "<div>" +
      '<p class="card__artist">' + esc(p.artist) + "</p>" +
      '<h3 class="card__title"><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.title) + "</a></h3>" +
      '<p class="card__meta">' + p.year + " · " + esc(p.label) + " · " + esc(p.media + "/" + p.sleeve) + "</p>" +
      "</div>" +
      '<div class="card__side">' +
      '<span class="card__price">' + money(p.price) + old + "</span>" +
      '<button class="quick-add" type="button" data-add="' + esc(p.id) + '" aria-label="Добавить в корзину: ' + esc(p.artist + " — " + p.title) + '">+</button>' +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  /* ---------------- Reveal ---------------- */
  let revealObserver = null;
  function initReveal(root) {
    const items = $$(".reveal", root || document);
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
    }
    items.forEach((el) => {
      if (!el.classList.contains("is-in")) revealObserver.observe(el);
    });
  }

  /* ---------------- Header / menu ---------------- */
  function initChrome() {
    const header = $("#header");
    if (header) {
      const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 10);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    const menu = $("#menu");
    const burger = $("#burger");
    const menuClose = $("#menuClose");
    function openMenu() {
      if (!menu) return;
      menu.classList.add("is-open");
      menu.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-locked");
      if (burger) burger.setAttribute("aria-expanded", "true");
      const first = menu.querySelector("a");
      if (first) setTimeout(() => first.focus(), 80);
    }
    function closeMenu() {
      if (!menu) return;
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-locked");
      if (burger) {
        burger.setAttribute("aria-expanded", "false");
        burger.focus();
      }
    }
    if (burger) burger.addEventListener("click", openMenu);
    if (menuClose) menuClose.addEventListener("click", closeMenu);
    if (menu) {
      $$("a", menu).forEach((a) => a.addEventListener("click", closeMenu));
    }

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (menu && menu.classList.contains("is-open")) closeMenu();
      else if ($("#checkoutModal") && $("#checkoutModal").classList.contains("is-open")) closeModal();
      else if ($("#cartDrawer") && $("#cartDrawer").classList.contains("is-open")) closeDrawer();
    });

    const overlay = $("#overlay");
    if (overlay) overlay.addEventListener("click", closeDrawer);
    $$("[data-close-cart]").forEach((b) => b.addEventListener("click", closeDrawer));
    $$("[data-open-cart]").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.preventDefault();
        openDrawer();
      })
    );

    document.addEventListener("click", (e) => {
      const add = e.target.closest("[data-add]");
      if (add) {
        e.preventDefault();
        addToCart(add.getAttribute("data-add"));
        return;
      }
      const rm = e.target.closest("[data-remove]");
      if (rm) {
        e.preventDefault();
        removeFromCart(rm.getAttribute("data-remove"));
      }
    });

    $("#checkoutBtn") && $("#checkoutBtn").addEventListener("click", openModal);
    $$("[data-close-modal]").forEach((b) => b.addEventListener("click", closeModal));
    const modal = $("#checkoutModal");
    if (modal) {
      const backdrop = modal.querySelector(".modal__backdrop");
      if (backdrop) backdrop.addEventListener("click", closeModal);
    }
    const checkoutForm = $("#checkoutForm");
    if (checkoutForm) checkoutForm.addEventListener("submit", submitOrder);

    initNewsletter();
  }

  /* ---------------- Checkout ---------------- */
  function openModal() {
    if (!cart.length) return;
    resetCheckout();
    const modal = $("#checkoutModal");
    if (!modal) return;
    closeDrawer();
    lastFocus = document.activeElement;
    renderCheckoutSummary();
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    const first = modal.querySelector("input, select, button");
    if (first) setTimeout(() => first.focus(), 120);
  }
  function closeModal() {
    const modal = $("#checkoutModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function resetCheckout() {
    const checkout = $(".checkout");
    const success = $("#checkoutSuccess");
    if (checkout) checkout.classList.remove("is-hidden");
    if (success) success.classList.remove("is-visible");
  }
  function renderCheckoutSummary() {
    const wrap = $("#checkoutItems");
    if (!wrap) return;
    if (!cart.length) {
      wrap.innerHTML = '<p class="mono muted" style="font-size:9px;letter-spacing:.08em">Корзина пуста</p>';
    } else {
      wrap.innerHTML = cart
        .map((id) => {
          const p = getProduct(id);
          if (!p) return "";
          return '<div class="checkout__item"><span>' + esc(p.artist) + " — " + esc(p.title) + "</span><span>" + money(p.price) + "</span></div>";
        })
        .join("");
    }
    const total = $("#checkoutTotal");
    if (total) total.textContent = money(cartTotal());
  }
  function submitOrder(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (!cart.length) return;
    const orderNo = "VN-" + String(Date.now()).slice(-6);
    const num = $("#orderNumber");
    if (num) num.textContent = "Заказ " + orderNo;
    cart = [];
    saveCart();
    updateCartUI();
    const checkout = $(".checkout");
    const success = $("#checkoutSuccess");
    if (checkout) checkout.classList.add("is-hidden");
    if (success) success.classList.add("is-visible");
    showToast("Заказ оформлен · " + orderNo);
  }

  /* ---------------- Newsletter ---------------- */
  function initNewsletter() {
    const form = $("#newsletterForm");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector("input");
      if (!input || !input.value.trim() || !input.checkValidity()) {
        if (input) input.reportValidity();
        return;
      }
      const ok = document.createElement("p");
      ok.className = "newsletter__ok";
      ok.textContent = "Вы в архиве. Первое письмо — в начале месяца.";
      form.replaceWith(ok);
    });
  }

  /* ---------------- Home ---------------- */
  function initHome() {
    const grid = $("#featuredGrid");
    if (!grid) return;
    const featured = PRODUCTS.filter((p) => p.featured).slice(0, 4);
    const list = featured.length ? featured : PRODUCTS.slice(0, 4);
    grid.innerHTML = list.map(cardHTML).join("");
    initReveal(grid);
  }

  /* ---------------- Catalog ---------------- */
  function initCatalog() {
    const grid = $("#catalogGrid");
    if (!grid) return;

    const params = new URLSearchParams(location.search);
    const state = {
      genre: params.get("genre") || "all",
      q: params.get("q") || "",
      sort: params.get("sort") || "curated",
      cond: params.get("cond") || "all"
    };

    const search = $("#searchInput");
    const sort = $("#sortSelect");
    const cond = $("#conditionSelect");
    const countEl = $("#catalogCount");
    const metaEl = $("#catalogMetaText");

    if (search) search.value = state.q;
    if (sort) sort.value = state.sort;
    if (cond) cond.value = state.cond;

    function syncURL() {
      const p = new URLSearchParams();
      if (state.genre !== "all") p.set("genre", state.genre);
      if (state.q) p.set("q", state.q);
      if (state.sort !== "curated") p.set("sort", state.sort);
      if (state.cond !== "all") p.set("cond", state.cond);
      const qs = p.toString();
      try {
        history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
      } catch (e) {}
    }

    function apply() {
      let list = PRODUCTS.slice();

      if (state.genre !== "all") list = list.filter((p) => p.genre === state.genre);
      if (state.cond !== "all") list = list.filter((p) => p.media === state.cond || p.sleeve === state.cond);
      if (state.q) {
        const q = state.q.toLowerCase().trim();
        list = list.filter((p) =>
          [p.artist, p.title, p.label, p.catalog, String(p.year)].join(" ").toLowerCase().includes(q)
        );
      }

      switch (state.sort) {
        case "curated": break;
        case "price-asc": list.sort((a, b) => a.price - b.price); break;
        case "price-desc": list.sort((a, b) => b.price - a.price); break;
        case "year-desc": list.sort((a, b) => b.year - a.year); break;
        case "artist": list.sort((a, b) => a.artist.localeCompare(b.artist, "en")); break;
        default: break;
      }

      if (countEl) countEl.textContent = String(list.length);
      if (metaEl) metaEl.textContent = list.length ? "Показано " + list.length + " из " + PRODUCTS.length : "Ничего не найдено";

      if (!list.length) {
        grid.innerHTML =
          '<div class="empty" style="grid-column:1/-1">' +
          '<h3 class="display">Здесь пока тихо.</h3>' +
          '<p>Попробуйте изменить жанр, состояние или запрос.</p>' +
          '<button class="btn" type="button" id="resetFilters">Сбросить фильтры</button>' +
          "</div>";
        const reset = $("#resetFilters");
        if (reset) {
          reset.addEventListener("click", () => {
            state.genre = "all";
            state.q = "";
            state.sort = "curated";
            state.cond = "all";
            if (search) search.value = "";
            if (sort) sort.value = "curated";
            if (cond) cond.value = "all";
            $$(".filter-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.genre === "all"));
            apply();
          });
        }
      } else {
        grid.innerHTML = list.map(cardHTML).join("");
      }
      initReveal(grid);
      syncURL();
    }

    $$(".filter-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.genre === state.genre);
      btn.addEventListener("click", () => {
        state.genre = btn.dataset.genre;
        $$(".filter-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
        apply();
      });
    });

    if (search) {
      let t = null;
      search.addEventListener("input", () => {
        clearTimeout(t);
        t = setTimeout(() => {
          state.q = search.value;
          apply();
        }, 160);
      });
    }
    if (sort) sort.addEventListener("change", () => { state.sort = sort.value; apply(); });
    if (cond) cond.addEventListener("change", () => { state.cond = cond.value; apply(); });

    apply();
  }

  /* ---------------- Product ---------------- */
  function initProduct() {
    const root = $("#productPage");
    if (!root) return;
    const params = new URLSearchParams(location.search);
    const p = getProduct(params.get("id"));

    if (!p) {
      root.innerHTML =
        '<div class="empty" style="grid-column:1/-1;padding-block:120px">' +
        '<p class="eyebrow muted">Лот не найден</p>' +
        '<h3 class="display" style="margin-top:14px">Эта пластинка уже нашла хозяина.</h3>' +
        '<p>Вернитесь в коллекцию — там появляются новые находки.</p>' +
        '<a class="btn" href="catalog.html">Смотреть каталог <span class="arr">→</span></a>' +
        "</div>";
      return;
    }

    const genre = DATA.genres.find((g) => g.id === p.genre);
    document.title = p.artist + " — " + p.title + " · VINYL NOIR";
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", p.artist + " — " + p.title + " (" + p.year + "). " + p.description);

    const crumb = $("#crumbTitle");
    if (crumb) crumb.textContent = p.title;
    const crumbGenre = $("#crumbGenre");
    if (crumbGenre) {
      crumbGenre.textContent = genre ? genre.label : "Коллекция";
      crumbGenre.href = "catalog.html" + (genre && genre.id !== "all" ? "?genre=" + genre.id : "");
    }

    const main = $("#productMainImg");
    if (main) {
      main.src = p.image;
      main.alt = p.artist + " — " + p.title;
      if (p.imagePos) main.style.objectPosition = p.imagePos;
    }
    const thumbs = $("#productThumbs");
    if (thumbs) {
      thumbs.innerHTML = p.gallery
        .map(
          (src, i) =>
            '<button class="product__thumb' + (i === 0 ? " is-active" : "") + '" type="button" aria-label="Фото ' + (i + 1) + '" data-src="' + esc(src) + '">' +
            '<img src="' + esc(src) + '" alt="" loading="lazy"' + (i === 0 && p.imagePos ? ' style="object-position:' + esc(p.imagePos) + '"' : "") + ">" +
            "</button>"
        )
        .join("");
      thumbs.addEventListener("click", (e) => {
        const btn = e.target.closest(".product__thumb");
        if (!btn || !main) return;
        $$(".product__thumb", thumbs).forEach((b) => b.classList.toggle("is-active", b === btn));
        main.src = btn.getAttribute("data-src");
      });
    }

    const setText = (sel, val) => { const el = $(sel); if (el) el.textContent = val; };
    setText("#productArtist", p.artist);
    setText("#productTitle", p.title);
    setText("#productSub", p.label + " · " + p.catalog + " · " + p.country);
    setText("#productYear", String(p.year));
    setText("#productGenre", genre ? genre.label : "");
    setText("#productBadge", p.badge || "Лот");
    setText("#productPrice", money(p.price));
    setText("#productDesc", p.description);
    setText("#productLot", lotNo(p));

    const priceEl = $("#productPriceWrap");
    if (priceEl) {
      priceEl.innerHTML = money(p.price) + (p.oldPrice ? " <s>" + money(p.oldPrice) + "</s>" : "");
    }

    const specs = [
      ["Лейбл", p.label],
      ["Каталог", p.catalog],
      ["Страна", p.country],
      ["Формат", p.format],
      ["Пресс", p.pressing],
      ["Состояние", "Пластинка " + p.media + " / конверт " + p.sleeve],
      ["Тираж", "1 экземпляр в наличии"]
    ];
    const specsEl = $("#productSpecs");
    if (specsEl) {
      specsEl.innerHTML = specs
        .map(([k, v]) => '<div class="specs__row"><dt>' + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>")
        .join("");
    }

    const trackEl = $("#trackList");
    if (trackEl) {
      trackEl.innerHTML = p.tracks.map((t) => "<li><span>" + esc(t) + "</span></li>").join("");
    }

    const addBtn = $("#productAddBtn");
    if (addBtn) addBtn.setAttribute("data-add", p.id);
    syncProductButton();

    const related = $("#relatedGrid");
    if (related) {
      const list = PRODUCTS.filter((x) => x.id !== p.id)
        .sort((a, b) => {
          const sameA = a.genre === p.genre ? 1 : 0;
          const sameB = b.genre === p.genre ? 1 : 0;
          return sameB - sameA;
        })
        .slice(0, 4);
      related.innerHTML = list.map(cardHTML).join("");
      initReveal(related);
    }
  }

  /* ---------------- Init ---------------- */
  function init() {
    updateCartUI();
    initChrome();
    initHome();
    initCatalog();
    initProduct();
    initReveal();
    updateCartUI();
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
