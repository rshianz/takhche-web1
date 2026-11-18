/* js/app.js — نقطه‌ی شروع برنامه: راه‌اندازی store، پوسته، سربرگ، پابرگ،
   منوها و مسیریاب؛ و مهار خطا تا پوسته همیشه قابل استفاده بماند. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const router = App.router;
  const store = App.store;
  const h = utils.h;

  let cleanups = [];
  let previousRouteKey = null;
  let closeCategoriesMenu = null;
  let closeMobileDrawer = null;

  App.pendingAcquire = null;

  App.registerCleanup = function (task) {
    if (typeof task === "function") cleanups.push(task);
  };

  function runCleanups() {
    cleanups.forEach(function (task) {
      try {
        task();
      } catch (error) {
        window.console.error(error);
      }
    });
    cleanups = [];
  }

  /* ---- پوسته ---- */

  function applyTheme() {
    const theme = store.getSettings().theme;
    const dark = theme === "dark";
    document.documentElement.setAttribute("data-theme", theme);

    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;
    toggle.setAttribute("aria-pressed", dark ? "true" : "false");
    toggle.setAttribute("aria-label", dark ? "تغییر به پوسته‌ی روشن" : "تغییر به پوسته‌ی تیره");
    toggle.setAttribute("title", dark ? "پوسته‌ی روشن" : "پوسته‌ی تیره");
    utils.replaceContent(toggle, components.icon(dark ? "sun" : "moon", 20));
  }

  /* ---- سربرگ، منو و پابرگ ---- */

  function accountChip(user) {
    return h(
      "div",
      { class: "account-chip" },
      h("span", { class: "avatar", "aria-hidden": "true" }, user.name.slice(0, 1)),
      h("span", { class: "account-name" }, user.name),
      h("button", { class: "link-button", type: "button", "data-action": "logout" }, "خروج")
    );
  }

  function renderHeaderAccount() {
    const user = store.getUser();
    const area = document.getElementById("accountArea");
    const drawerArea = document.getElementById("drawerAccount");

    if (area) {
      utils.clear(area);
      area.appendChild(
        user ? accountChip(user) : h("a", { class: "btn btn-primary btn-small", href: "#/login" }, "ورود")
      );
    }

    if (drawerArea) {
      utils.clear(drawerArea);
      if (user) {
        drawerArea.appendChild(h("p", { class: "account-name" }, "واردشده به‌عنوان " + user.name));
        drawerArea.appendChild(
          h("button", { class: "btn btn-ghost btn-small", type: "button", "data-action": "logout" }, "خروج")
        );
      } else {
        drawerArea.appendChild(h("a", { class: "btn btn-primary btn-small", href: "#/login" }, "ورود نمایشی"));
      }
    }
  }

  function renderCategories() {
    const categories = window.CATEGORIES || [];
    const menu = document.getElementById("categoriesMenu");
    const footer = document.getElementById("footerCategories");

    if (menu) {
      utils.clear(menu);
      menu.appendChild(h("li", null, h("a", { href: "#/books" }, "همه‌ی کتاب‌ها")));
      categories.forEach(function (category) {
        menu.appendChild(h("li", null, h("a", { href: router.booksUrl({ cat: category.id }) }, category.name)));
      });
    }

    if (footer) {
      utils.clear(footer);
      footer.appendChild(h("li", null, h("a", { href: "#/books" }, "همه‌ی کتاب‌ها")));
      categories.forEach(function (category) {
        footer.appendChild(h("li", null, h("a", { href: router.booksUrl({ cat: category.id }) }, category.name)));
      });
    }
  }

  function renderDrawerNav() {
    const nav = document.getElementById("drawerNav");
    if (!nav) return;
    const categories = window.CATEGORIES || [];

    utils.clear(nav);
    nav.appendChild(h("a", { href: "#/", "data-nav": "home" }, "خانه"));
    nav.appendChild(h("a", { href: "#/books", "data-nav": "books" }, "کتاب‌ها"));
    nav.appendChild(h("a", { href: "#/library", "data-nav": "library" }, "کتابخانه"));
    nav.appendChild(h("p", { class: "drawer-group-title" }, "دسته‌ها"));
    categories.forEach(function (category) {
      nav.appendChild(h("a", { href: router.booksUrl({ cat: category.id }) }, category.name));
    });
  }

  function setActiveNav(route) {
    let active = "";
    if (route.name === "home") active = "home";
    else if (route.name === "library") active = "library";
    else if (route.name === "books" || route.name === "book" || route.name === "read") active = "books";

    const links = document.querySelectorAll("[data-nav]");
    Array.prototype.forEach.call(links, function (link) {
      if (active && link.getAttribute("data-nav") === active) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function setupCategoriesMenu() {
    const toggle = document.getElementById("categoriesToggle");
    const menu = document.getElementById("categoriesMenu");
    if (!toggle || !menu) return;

    function isOpen() {
      return !menu.hidden;
    }

    function openMenu() {
      menu.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
    }

    function closeMenu(returnFocus) {
      if (!isOpen()) return;
      menu.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      if (returnFocus) toggle.focus();
    }

    toggle.addEventListener("click", function () {
      if (isOpen()) closeMenu(false);
      else openMenu();
    });

    toggle.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      openMenu();
      const firstItem = menu.querySelector("a");
      if (firstItem) firstItem.focus();
    });

    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu(false);
    });

    document.addEventListener("click", function (event) {
      if (!isOpen()) return;
      if (menu.contains(event.target) || toggle.contains(event.target)) return;
      closeMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) closeMenu(true);
    });

    closeCategoriesMenu = function () {
      closeMenu(false);
    };
  }

  function setupDrawer() {
    const drawer = document.getElementById("mobileDrawer");
    const menuButton = document.getElementById("menuButton");
    const closeButton = document.getElementById("drawerClose");
    if (!drawer || !menuButton || !closeButton) return;

    function trapFocus(event) {
      const focusable = Array.prototype.filter.call(
        drawer.querySelectorAll("a[href], button:not([disabled])"),
        function (element) {
          return element.offsetParent !== null;
        }
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function closeDrawer() {
      if (drawer.hidden) return;
      drawer.hidden = true;
      menuButton.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      menuButton.focus();
    }

    menuButton.addEventListener("click", function () {
      drawer.hidden = false;
      menuButton.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      const firstLink = drawer.querySelector("a, button");
      if (firstLink) firstLink.focus();
    });

    closeButton.addEventListener("click", closeDrawer);

    drawer.addEventListener("click", function (event) {
      if (event.target.closest("[data-drawer-close]")) {
        closeDrawer();
        return;
      }
      if (event.target.closest("a")) closeDrawer();
    });

    document.addEventListener("keydown", function (event) {
      if (drawer.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key === "Tab") trapFocus(event);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 860 && !drawer.hidden) closeDrawer();
    });

    closeMobileDrawer = closeDrawer;
  }

  function setupHeaderSearch() {
    const form = document.getElementById("headerSearchForm");
    if (!form) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const input = document.getElementById("headerSearch");
      const term = input ? input.value.trim() : "";
      router.go(router.booksUrl({ q: term }));
    });
  }

  function setupThemeToggle() {
    const toggle = document.getElementById("themeToggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      const nextTheme = store.getSettings().theme === "dark" ? "light" : "dark";
      store.setTheme(nextTheme);
    });
  }

  function setupResetButton() {
    const button = document.getElementById("resetDataButton");
    if (!button) return;

    button.addEventListener("click", function () {
      components.openDialog({
        title: "بازنشانی داده‌ها",
        text: "همه‌ی علاقه‌مندی‌ها، کتاب‌های کتابخانه و حساب نمایشی این مرورگر پاک می‌شوند.",
        note: "این کار قابل بازگشت نیست.",
        confirmLabel: "بازنشانی",
        cancelLabel: "انصراف",
        onConfirm: function () {
          store.resetAll();
          components.toast("داده‌های ذخیره‌شده پاک شد.");
          renderRoute({ focus: false });
        }
      });
    });
  }

  function setupGlobalClicks() {
    document.addEventListener("click", function (event) {
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;

      const skipLink = target.closest(".skip-link");
      if (skipLink) {
        event.preventDefault();
        const main = document.getElementById("main");
        if (main) main.focus();
        return;
      }

      const favoriteControl = target.closest("[data-favorite]");
      if (favoriteControl) {
        event.preventDefault();
        toggleFavorite(favoriteControl.getAttribute("data-favorite"));
        return;
      }

      const logoutControl = target.closest('[data-action="logout"]');
      if (logoutControl) {
        event.preventDefault();
        store.logout();
        components.toast("از حساب نمایشی خارج شدید.");
        renderRoute({ focus: false });
      }
    });
  }

  function toggleFavorite(bookId) {
    const book = utils.getBookById(bookId);
    if (!book) return;
    const added = store.toggleFavorite(bookId);
    components.toast(
      added
        ? "«" + book.title + "» به علاقه‌مندی‌ها اضافه شد."
        : "«" + book.title + "» از علاقه‌مندی‌ها حذف شد."
    );
    components.syncFavoriteButtons();
  }

  /* ---- رندر مسیر ---- */

  function resolveView(route) {
    const views = App.views || {};
    if (route.name === "home") return views.home;
    if (route.name === "books") return views.list;
    if (route.name === "book") return views.detail;
    if (route.name === "library") return views.library;
    if (route.name === "login") return views.login;
    if (route.name === "read") return views.reader;
    return null;
  }

  function errorPanel() {
    return components.statePage({
      title: "مشکلی پیش آمد",
      text: "نمایش این صفحه با خطا مواجه شد. می‌توانید به صفحه‌ی اصلی برگردید یا دوباره تلاش کنید.",
      actions: [
        h("a", { class: "btn btn-primary", href: "#/" }, "بازگشت به صفحه‌ی اصلی"),
        h(
          "button",
          {
            class: "btn btn-ghost",
            type: "button",
            on: {
              click: function () {
                renderRoute();
              }
            }
          },
          "تلاش دوباره"
        )
      ]
    });
  }

  function renderRoute(options) {
    const settings = options || {};
    const route = router.current();
    const main = document.getElementById("main");
    if (!main) return;

    /* قصدِ دریافت فقط در مسیر ورود و همان کتاب زنده می‌ماند */
    if (App.pendingAcquire && route.name !== "book" && route.name !== "login") {
      App.pendingAcquire = null;
    }

    /* فوکوس و مکان نشانگر را نگه می‌داریم تا به‌روزرسانی فیلترها (مثلاً روی file://
       که replaceState در دسترس نیست) کاربر را از ورودی جست‌وجو بیرون نیندازد. */
    const activeElement = document.activeElement;
    const focusSnapshot =
      activeElement && activeElement.id && main.contains(activeElement)
        ? { id: activeElement.id, start: activeElement.selectionStart, end: activeElement.selectionEnd }
        : null;

    const routeKey = route.name + ":" + (route.params.id || "");
    const sameView = previousRouteKey === routeKey;
    previousRouteKey = routeKey;

    /* منوها با هر جابه‌جایی مسیر بسته می‌شوند تا روی صفحه قفل نشوند */
    if (typeof closeCategoriesMenu === "function") closeCategoriesMenu();
    if (typeof closeMobileDrawer === "function") closeMobileDrawer();

    runCleanups();

    const view = resolveView(route);
    const context = { params: route.params, query: route.query, route: route };
    let node;

    try {
      if (view) {
        node = view.render(context);
        const pageTitle = typeof view.title === "function" ? view.title(context) : "";
        document.title = (pageTitle ? pageTitle + " | " : "") + "قفسه";
      } else {
        node = components.statePage({
          title: "صفحه پیدا نشد",
          text: "نشانی واردشده به هیچ صفحه‌ای از قفسه اشاره نمی‌کند.",
          actions: [h("a", { class: "btn btn-primary", href: "#/" }, "بازگشت به صفحه‌ی اصلی")]
        });
        document.title = "صفحه پیدا نشد | قفسه";
      }
    } catch (error) {
      window.console.error(error);
      node = errorPanel();
      document.title = "خطا | قفسه";
    }

    utils.clear(main);
    main.appendChild(node);

    setActiveNav(route);

    if (settings.focus !== false && !sameView) {
      main.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    if (focusSnapshot) {
      const restored = document.getElementById(focusSnapshot.id);
      if (restored && typeof restored.focus === "function") {
        restored.focus({ preventScroll: true });
        if (
          typeof focusSnapshot.start === "number" &&
          typeof focusSnapshot.end === "number" &&
          typeof restored.setSelectionRange === "function"
        ) {
          try {
            restored.setSelectionRange(focusSnapshot.start, focusSnapshot.end);
          } catch (error) {
            /* برخی ورودی‌ها انتخاب متن را پشتیبانی نمی‌کنند */
          }
        }
      }
    }
  }

  App.renderRoute = renderRoute;

  /* ---- راه‌اندازی ---- */

  function init() {
    store.setPersistErrorHandler(function () {
      components.toast("ذخیره‌سازی مرورگر در دسترس نیست؛ تغییرها تا بستن صفحه باقی می‌مانند.");
    });

    store.init();
    applyTheme();
    renderCategories();
    renderDrawerNav();
    renderHeaderAccount();

    const menuButton = document.getElementById("menuButton");
    if (menuButton) utils.replaceContent(menuButton, components.icon("menu", 22));

    const searchButton = document.querySelector(".header-search-btn");
    if (searchButton) utils.replaceContent(searchButton, components.icon("search", 18));

    const drawerClose = document.getElementById("drawerClose");
    if (drawerClose) utils.replaceContent(drawerClose, components.icon("close", 20));

    setupCategoriesMenu();
    setupDrawer();
    setupHeaderSearch();
    setupThemeToggle();
    setupResetButton();
    setupGlobalClicks();

    store.subscribe(function () {
      applyTheme();
      renderHeaderAccount();
    });

    window.addEventListener("storage", function (event) {
      if (event.key !== store.KEY) return;
      store.reload();
      renderRoute({ focus: false });
    });

    router.start();
    router.onChange(function () {
      renderRoute();
    });

    renderRoute();
  }

  init();
})(window.App);
