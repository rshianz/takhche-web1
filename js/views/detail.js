/* js/views/detail.js — جزئیات یک کتاب: اطلاعات، علاقه‌مندی، دریافت/خرید نمایشی،
   نمونه‌خوان و کتاب‌های مرتبط. آدرس صفحه قابل اشتراک و بازکردن در تب تازه است. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const router = App.router;
  const h = utils.h;

  function render(ctx) {
    const book = utils.getBookById(ctx.params.id);

    if (!book) {
      return components.statePage({
        title: "کتاب یافت نشد",
        text: "شناسه‌ی کتاب در این آدرس معتبر نیست یا کتاب حذف شده است.",
        actions: [
          h("a", { class: "btn btn-primary", href: "#/books" }, "بازگشت به فهرست کتاب‌ها"),
          h("a", { class: "btn btn-ghost", href: "#/" }, "صفحه‌ی اصلی")
        ]
      });
    }

    const hasSample = Boolean(book.sample && book.sample.length);
    const favoriteControl = components.favoriteButton(book, { wide: true });
    const actionsHost = h("div", { class: "detail-actions" });
    const notesHost = h("div", { class: "detail-notes" });

    function requireLogin() {
      App.pendingAcquire = { id: book.id, at: Date.now() };
      components.toast("برای دریافت کتاب ابتدا وارد شوید.");
      router.go(router.loginUrl(router.bookUrl(book.id)));
    }

    function focusPrimaryAction() {
      const primary = actionsHost.querySelector("a.btn, button.btn");
      if (primary && typeof primary.focus === "function") primary.focus();
    }

    function finishAcquire() {
      const result = App.store.acquire(book.id);
      if (result.ok) {
        components.toast("«" + book.title + "» به کتابخانه اضافه شد.");
        renderActions();
        window.setTimeout(focusPrimaryAction, 0);
        return true;
      }
      if (result.reason === "owned") {
        components.toast("این کتاب قبلاً در کتابخانه‌ی شما است.");
        renderActions();
        window.setTimeout(focusPrimaryAction, 0);
        return true;
      }
      requireLogin();
      return false;
    }

    function openPurchaseDialog() {
      if (!App.store.isLoggedIn()) {
        requireLogin();
        return;
      }

      components.openDialog({
        title: "تأیید خرید نمایشی",
        text:
          "کتاب «" +
          book.title +
          "» به مبلغ " +
          utils.toFa(book.price) +
          " تومان به کتابخانه‌ی شما اضافه می‌شود.",
        note: "این خرید شبیه‌سازی‌شده است؛ هیچ پرداخت واقعی انجام نمی‌شود و اطلاعات پرداختی خواسته نمی‌شود.",
        confirmLabel: "تأیید خرید",
        cancelLabel: "انصراف",
        onConfirm: finishAcquire
      });
    }

    function renderActions() {
      const owned = App.store.owns(book.id);
      utils.clear(actionsHost);
      utils.clear(notesHost);

      if (owned) {
        actionsHost.appendChild(h("a", { class: "btn btn-primary", href: "#/library" }, "در کتابخانه‌ی شما"));
      } else if (book.price === 0) {
        actionsHost.appendChild(
          h(
            "button",
            {
              class: "btn btn-primary",
              type: "button",
              on: {
                click: function () {
                  if (!App.store.isLoggedIn()) {
                    requireLogin();
                    return;
                  }
                  finishAcquire();
                }
              }
            },
            "دریافت رایگان"
          )
        );
      } else {
        actionsHost.appendChild(
          h(
            "button",
            { class: "btn btn-primary", type: "button", on: { click: openPurchaseDialog } },
            "خرید - " + utils.toFa(book.price) + " تومان"
          )
        );
      }

      if (hasSample) {
        actionsHost.appendChild(
          h("a", { class: "btn btn-secondary", href: router.readUrl(book.id) }, "خواندن نمونه")
        );
      } else {
        actionsHost.appendChild(
          h(
            "button",
            {
              class: "btn btn-ghost",
              type: "button",
              disabled: true,
              "aria-describedby": "sample-note",
              title: "برای این کتاب نمونه‌ای موجود نیست"
            },
            "نمونه‌ای موجود نیست"
          )
        );
        notesHost.appendChild(
          h("p", { class: "detail-note", id: "sample-note" }, "برای این کتاب نمونه‌ای موجود نیست.")
        );
      }

      actionsHost.appendChild(favoriteControl);

      notesHost.appendChild(
        h(
          "p",
          { class: "detail-note" },
          owned
            ? "این کتاب در کتابخانه‌ی شماست و می‌توانید از بخش کتابخانه آن را باز کنید."
            : "دریافت و خرید در این برنامه فقط شبیه‌سازی محلی است؛ هیچ مبلغی پرداخت نمی‌شود."
        )
      );
    }

    renderActions();

    const cover = h("img", {
      class: "cover-img",
      src: book.cover,
      alt: "جلد کتاب «" + book.title + "» نوشته " + book.author,
      width: "300",
      height: "450"
    });

    const meta = h(
      "div",
      { class: "detail-meta" },
      h(
        "a",
        { class: "chip", href: router.booksUrl({ cat: book.category }) },
        utils.categoryName(book.category)
      ),
      components.priceTag(book),
      components.ratingBadge(book.rating),
      book.isNew ? h("span", { class: "badge badge-new" }, "تازه") : null
    );

    const relatedBooks = utils.getRelated(book, 4);

    const page = h(
      "section",
      { class: "page container" },
      h(
        "nav",
        { class: "breadcrumb", "aria-label": "مسیر صفحه" },
        h("a", { href: "#/" }, "خانه"),
        h("span", { "aria-hidden": "true" }, "›"),
        h("a", { href: "#/books" }, "کتاب‌ها"),
        h("span", { "aria-hidden": "true" }, "›"),
        h("span", null, book.title)
      ),
      h(
        "article",
        { class: "detail-grid" },
        h("div", { class: "detail-cover" }, cover),
        h(
          "div",
          { class: "detail-info" },
          h("h1", null, book.title),
          h("p", { class: "detail-author" }, "نویسنده: " + book.author),
          meta,
          h("p", { class: "detail-desc" }, book.description),
          actionsHost,
          notesHost
        )
      ),
      h(
        "section",
        { class: "detail-related", "aria-labelledby": "related-title" },
        components.sectionHead({
          id: "related-title",
          title: "کتاب‌های مرتبط",
          href: router.booksUrl({ cat: book.category }),
          linkLabel: "همه‌ی " + utils.categoryName(book.category)
        }),
        components.bookGrid(relatedBooks)
      )
    );

    /* پس از ورود از مسیر «ابتدا وارد شوید»، همان اقدام ادامه پیدا می‌کند */
    const pendingAcquire = App.pendingAcquire;
    if (
      pendingAcquire &&
      pendingAcquire.id === book.id &&
      App.store.isLoggedIn() &&
      Date.now() - pendingAcquire.at < 300000
    ) {
      App.pendingAcquire = null;
      window.setTimeout(function () {
        if (!App.store.owns(book.id) && book.price > 0) openPurchaseDialog();
        else finishAcquire();
      }, 0);
    }

    return page;
  }

  App.views = App.views || {};
  App.views.detail = {
    title: function (ctx) {
      const book = utils.getBookById(ctx.params.id);
      return book ? book.title : "کتاب یافت نشد";
    },
    render: render
  };
})(window.App);
