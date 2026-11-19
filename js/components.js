/* js/components.js — اجزای مشترک رابط: آیکون، کارت کتاب، شبکه، ردیف اسکرول‌شو،
   بنر، دیالوگ دسترس‌پذیر، اعلان و حالت‌های خالی. همه‌ی نماها از همین‌ها استفاده می‌کنند. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const h = utils.h;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const ICONS = {
    search: { stroke: true, parts: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14", "M20 20l-4.2-4.2"] },
    menu: { stroke: true, parts: ["M4 7h16", "M4 12h16", "M4 17h16"] },
    close: { stroke: true, parts: ["M6 6l12 12", "M18 6L6 18"] },
    sun: {
      stroke: true,
      parts: [
        "M12 7.8a4.2 4.2 0 1 0 0 8.4 4.2 4.2 0 0 0 0-8.4",
        "M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5"
      ]
    },
    moon: { stroke: true, parts: ["M20 14.5A8.4 8.4 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"] },
    heart: {
      stroke: true,
      parts: ["M12 20s-7-4.4-7-9.4A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7 3.6c0 5-7 9.4-7 9.4z"]
    },
    heartFilled: {
      fill: true,
      parts: ["M12 20s-7-4.4-7-9.4A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7 3.6c0 5-7 9.4-7 9.4z"]
    },
    star: { fill: true, parts: ["M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 5.9L12 16.8 6.7 19.6l1.1-5.9L3.4 9.5l6-.8z"] },
    chevronLeft: { stroke: true, parts: ["M14 6l-6 6 6 6"] },
    chevronRight: { stroke: true, parts: ["M10 6l6 6-6 6"] },
    user: { stroke: true, parts: ["M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8", "M4 21c0-4 3.6-6 8-6s8 2 8 6"] }
  };

  function icon(name, size) {
    const definition = ICONS[name] || ICONS.search;
    const dimension = String(size || 20);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", dimension);
    svg.setAttribute("height", dimension);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "icon");

    if (definition.fill) {
      svg.setAttribute("fill", "currentColor");
    } else {
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "2");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
    }

    definition.parts.forEach(function (pathData) {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", pathData);
      svg.appendChild(path);
    });
    return svg;
  }

  /* ---- اعلان کوتاه ---- */

  let toastTimer = null;

  function toast(message) {
    const element = document.getElementById("toast");
    if (!element) return;
    element.textContent = message;
    element.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      element.hidden = true;
    }, 3600);
  }

  /* ---- عناصر کوچک ---- */

  function ratingBadge(rating) {
    return h(
      "span",
      { class: "rating", role: "img", "aria-label": "امتیاز " + utils.formatRating(rating) + " از ۵" },
      h("span", { class: "rating-star", "aria-hidden": "true" }, icon("star", 13)),
      h("span", { "aria-hidden": "true" }, utils.formatRating(rating))
    );
  }

  function priceTag(book) {
    return h(
      "span",
      { class: book.price === 0 ? "price price--free" : "price" },
      utils.formatPrice(book.price)
    );
  }

  function paintFavoriteButton(button, book) {
    const active = App.store.isFavorite(book.id);
    const label = active
      ? "حذف «" + book.title + "» از علاقه‌مندی‌ها"
      : "افزودن «" + book.title + "» به علاقه‌مندی‌ها";

    button.setAttribute("aria-pressed", active ? "true" : "false");
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);

    utils.clear(button);
    button.appendChild(icon(active ? "heartFilled" : "heart", 18));
    if (button.getAttribute("data-wide") === "true") {
      button.appendChild(
        h("span", { class: "fav-label" }, active ? "در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها")
      );
    }
  }

  function favoriteButton(book, options) {
    const settings = options || {};
    const button = h("button", {
      class: settings.wide ? "btn btn-outline fav-btn-wide" : "fav-btn",
      type: "button",
      "data-favorite": book.id
    });
    if (settings.wide) button.setAttribute("data-wide", "true");
    paintFavoriteButton(button, book);
    return button;
  }

  function syncFavoriteButtons() {
    const buttons = document.querySelectorAll("[data-favorite]");
    Array.prototype.forEach.call(buttons, function (button) {
      const book = utils.getBookById(button.getAttribute("data-favorite"));
      if (book) paintFavoriteButton(button, book);
    });
  }

  /* ---- کارت و شبکه ---- */

  function bookCard(book, options) {
    const settings = options || {};
    const headingTag = settings.headingLevel === 2 ? "h2" : "h3";

    return h(
      "article",
      { class: "card" },
      h(
        "div",
        { class: "card-cover" },
        h(
          "a",
          {
            class: "card-cover-link",
            href: App.router.bookUrl(book.id),
            tabindex: "-1",
            "aria-hidden": "true"
          },
          h("img", {
            class: "cover-img",
            src: book.cover,
            alt: "جلد کتاب «" + book.title + "» نوشته " + book.author,
            width: "300",
            height: "450",
            loading: "lazy",
            decoding: "async"
          })
        )
      ),
      h(
        "div",
        { class: "card-body" },
        h(headingTag, { class: "card-title" }, h("a", { href: App.router.bookUrl(book.id) }, book.title)),
        h(
          "div",
          { class: "card-meta" },
          h("p", { class: "card-author" }, book.author),
          favoriteButton(book)
        ),
        h("div", { class: "card-foot" }, priceTag(book), ratingBadge(book.rating)),
        typeof settings.footer === "function" ? settings.footer(book) : null
      )
    );
  }

  function bookGrid(books, options) {
    const grid = h("div", { class: "book-grid" });
    books.forEach(function (book) {
      grid.appendChild(bookCard(book, options));
    });
    return grid;
  }

  /* ---- سرِ بخش و حالت خالی ---- */

  function sectionHead(options) {
    const settings = options || {};
    const headingTag = settings.level === 3 ? "h3" : "h2";

    return h(
      "div",
      { class: "section-head" },
      h(
        "div",
        null,
        h(headingTag, { id: settings.id || null }, settings.title),
        settings.subtitle ? h("p", { class: "section-sub" }, settings.subtitle) : null
      ),
      settings.href
        ? h(
            "div",
            { class: "section-head-actions" },
            h("a", { class: "section-link", href: settings.href }, settings.linkLabel || "مشاهده همه", h("span", { "aria-hidden": "true" }, "‹"))
          )
        : null
    );
  }

  function emptyState(options) {
    const settings = options || {};
    return h(
      "div",
      { class: "empty-state" },
      h("h3", null, settings.title),
      h("p", null, settings.text),
      settings.actions ? h("div", { class: "empty-actions" }, settings.actions) : null
    );
  }

  function statePage(options) {
    const settings = options || {};
    return h(
      "section",
      { class: "state-page" },
      h("h1", null, settings.title),
      h("p", null, settings.text),
      h("div", { class: "empty-actions" }, settings.actions || null)
    );
  }

  /* ---- ردیف اسکرول‌شو ---- */

  function scrollRow(track, direction) {
    const step = Math.max(240, Math.round(track.clientWidth * 0.8));
    const isRtl = window.getComputedStyle(track).direction === "rtl";
    const delta = direction * step * (isRtl ? -1 : 1);

    if (typeof track.scrollBy === "function") {
      track.scrollBy({
        left: delta,
        behavior: utils.prefersReducedMotion() ? "auto" : "smooth"
      });
    } else {
      track.scrollLeft = track.scrollLeft + delta;
    }
  }

  function bookRow(options) {
    const settings = options || {};
    const headingId = "row-" + settings.id + "-title";
    const trackId = "row-" + settings.id + "-track";

    const track = h("ul", { class: "shelf-track", id: trackId, "data-row-track": "" });
    settings.books.forEach(function (book) {
      track.appendChild(h("li", { class: "shelf-item" }, bookCard(book)));
    });

    const previousButton = h(
      "button",
      {
        class: "icon-btn",
        type: "button",
        "aria-label": "اسکرول قبلی در " + settings.title,
        "aria-controls": trackId
      },
      icon("chevronRight", 18)
    );

    const nextButton = h(
      "button",
      {
        class: "icon-btn",
        type: "button",
        "aria-label": "اسکرول بعدی در " + settings.title,
        "aria-controls": trackId
      },
      icon("chevronLeft", 18)
    );

    function updateArrows() {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const position = Math.abs(track.scrollLeft);
      const noOverflow = maxScroll <= 4;
      previousButton.disabled = noOverflow || position <= 4;
      nextButton.disabled = noOverflow || position >= maxScroll - 4;
    }

    previousButton.addEventListener("click", function () {
      scrollRow(track, -1);
    });
    nextButton.addEventListener("click", function () {
      scrollRow(track, 1);
    });
    track.addEventListener("scroll", updateArrows);

    function handleResize() {
      if (!track.isConnected) {
        window.removeEventListener("resize", handleResize);
        return;
      }
      updateArrows();
    }
    window.addEventListener("resize", handleResize);
    window.requestAnimationFrame(updateArrows);

    return h(
      "section",
      { class: "shelf", "aria-labelledby": headingId },
      h(
        "div",
        { class: "section-head" },
        h(
          "div",
          null,
          h("h2", { id: headingId }, settings.title),
          settings.subtitle ? h("p", { class: "section-sub" }, settings.subtitle) : null
        ),
        h(
          "div",
          { class: "section-head-actions" },
          h(
            "a",
            { class: "section-link", href: settings.allHref || "#/books" },
            settings.allLabel || "مشاهده همه",
            h("span", { "aria-hidden": "true" }, "‹")
          ),
          h("div", { class: "shelf-nav" }, previousButton, nextButton)
        )
      ),
      track
    );
  }

  /* ---- بنر ---- */

  function bannerCarousel(banners) {
    const slides = Array.isArray(banners) ? banners : [];
    if (!slides.length) return h("div", { hidden: true });

    let index = 0;

    const slideHost = h("div", { class: "banner-slides", "aria-live": "polite", "aria-atomic": "true" });
    const dotHost = h("div", { class: "banner-dots", role: "group", "aria-label": "انتخاب اسلاید" });
    const dots = [];

    slides.forEach(function (banner, position) {
      const dot = h("button", {
        class: "banner-dot",
        type: "button",
        "aria-label": "اسلاید " + utils.toFa(position + 1),
        on: {
          click: function () {
            show(position);
          }
        }
      });
      dots.push(dot);
      dotHost.appendChild(dot);
    });

    const previousButton = h(
      "button",
      { class: "icon-btn", type: "button", "aria-label": "اسلاید قبلی" },
      icon("chevronRight", 20)
    );
    previousButton.addEventListener("click", function () {
      show(index - 1);
    });

    const nextButton = h(
      "button",
      { class: "icon-btn", type: "button", "aria-label": "اسلاید بعدی" },
      icon("chevronLeft", 20)
    );
    nextButton.addEventListener("click", function () {
      show(index + 1);
    });

    function renderSlide() {
      const banner = slides[index];
      utils.replaceContent(
        slideHost,
        h(
          "article",
          {
            class: "banner-slide",
            role: "group",
            "aria-roledescription": "slide",
            "aria-label": "اسلاید " + utils.toFa(index + 1) + " از " + utils.toFa(slides.length),
            style: "background:" + banner.bg
          },
          h(
            "div",
            { class: "banner-copy" },
            h("h2", { class: "banner-title" }, banner.title),
            h("p", { class: "banner-subtitle" }, banner.subtitle),
            h("a", { class: "btn banner-cta", href: banner.ctaHref }, banner.ctaLabel)
          ),
          h("div", { class: "banner-art", "aria-hidden": "true" })
        )
      );

      dots.forEach(function (dot, position) {
        if (position === index) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    function show(nextIndex) {
      const total = slides.length;
      index = ((nextIndex % total) + total) % total;
      renderSlide();
    }

    const carousel = h(
      "section",
      {
        class: "banner",
        role: "region",
        "aria-roledescription": "carousel",
        "aria-label": "پیشنهادهای ویژه",
        tabindex: "0"
      },
      slideHost,
      h(
        "div",
        { class: "banner-controls" },
        dotHost,
        h("div", { class: "banner-arrows" }, previousButton, nextButton)
      )
    );

    carousel.addEventListener("keydown", function (event) {
      if (event.target !== carousel) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(index + 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        show(index - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        show(0);
      } else if (event.key === "End") {
        event.preventDefault();
        show(slides.length - 1);
      }
    });

    renderSlide();
    return carousel;
  }

  /* ---- دیالوگ ---- */

  let dialogSequence = 0;

  function openDialog(options) {
    const settings = options || {};
    dialogSequence += 1;
    const titleId = "dialog-title-" + dialogSequence;
    const textId = "dialog-text-" + dialogSequence;
    const opener = document.activeElement;

    const cancelButton = h("button", { class: "btn btn-ghost", type: "button" }, settings.cancelLabel || "انصراف");
    const confirmButton = h("button", { class: "btn btn-primary", type: "button" }, settings.confirmLabel || "تأیید");

    const dialog = h(
      "dialog",
      {
        class: "dialog",
        "aria-labelledby": titleId,
        "aria-describedby": settings.text ? textId : null
      },
      h(
        "div",
        { class: "dialog-body" },
        h("h2", { class: "dialog-title", id: titleId }, settings.title || "تأیید"),
        settings.text ? h("p", { class: "dialog-text", id: textId }, settings.text) : null,
        settings.note ? h("p", { class: "dialog-note" }, settings.note) : null,
        h("div", { class: "dialog-actions" }, cancelButton, confirmButton)
      )
    );

    let usesNativeModal = typeof dialog.showModal === "function";

    function closeDialog() {
      document.removeEventListener("keydown", trapFocus, true);
      if (dialog.open && typeof dialog.close === "function") {
        try {
          dialog.close();
        } catch (error) {
          dialog.removeAttribute("open");
        }
      }
      if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) {
        opener.focus();
      }
    }

    function trapFocus(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDialog();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.prototype.filter.call(
        dialog.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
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

    cancelButton.addEventListener("click", closeDialog);
    confirmButton.addEventListener("click", function () {
      if (typeof settings.onConfirm === "function") settings.onConfirm();
      closeDialog();
    });
    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      closeDialog();
    });
    dialog.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeDialog();
    });
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) closeDialog();
    });

    document.body.appendChild(dialog);

    if (usesNativeModal) {
      try {
        dialog.showModal();
      } catch (error) {
        usesNativeModal = false;
      }
    }

    if (!usesNativeModal) {
      dialog.setAttribute("open", "");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-modal", "true");
      document.addEventListener("keydown", trapFocus, true);
    }

    cancelButton.focus();

    return { close: closeDialog, element: dialog };
  }

  App.components = {
    icon: icon,
    toast: toast,
    ratingBadge: ratingBadge,
    priceTag: priceTag,
    favoriteButton: favoriteButton,
    syncFavoriteButtons: syncFavoriteButtons,
    bookCard: bookCard,
    bookGrid: bookGrid,
    sectionHead: sectionHead,
    emptyState: emptyState,
    statePage: statePage,
    bookRow: bookRow,
    scrollRow: scrollRow,
    bannerCarousel: bannerCarousel,
    openDialog: openDialog
  };
})(window.App);
