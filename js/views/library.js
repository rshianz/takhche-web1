/* js/views/library.js — کتابخانه: «کتاب‌های من» و «علاقه‌مندی‌ها» با شمارش،
   حالت خالی، باز کردن نمونه و پاک کردن علاقه‌مندی. با هر تغییر در store تازه می‌شود. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const router = App.router;
  const h = utils.h;

  function receivedFooter(book) {
    const actions = h("div", { class: "card-actions" });

    if (book.sample && book.sample.length) {
      actions.appendChild(h("a", { class: "card-open", href: router.readUrl(book.id) }, "باز کردن"));
      return actions;
    }

    actions.appendChild(
      h(
        "button",
        {
          class: "card-open",
          type: "button",
          on: {
            click: function () {
              components.toast("نمونه‌ای برای این کتاب موجود نیست؛ صفحه‌ی کتاب را ببینید.");
            }
          }
        },
        "باز کردن"
      )
    );
    actions.appendChild(h("a", { class: "card-open card-open--muted", href: router.bookUrl(book.id) }, "جزئیات"));
    return actions;
  }

  function sectionHead(titleId, title, subtitle, count) {
    return h(
      "div",
      { class: "section-head" },
      h("div", null, h("h2", { id: titleId }, title), h("p", { class: "section-sub" }, subtitle)),
      h("span", { class: "section-count" }, utils.toFa(count) + " کتاب")
    );
  }

  function receivedSection(user, books) {
    let body;
    if (!user) {
      body = h(
        "p",
        { class: "detail-note" },
        "برای دیدن کتاب‌های دریافت‌شده ابتدا با یک ورود نمایشی وارد شوید."
      );
    } else if (books.length) {
      body = components.bookGrid(books, { footer: receivedFooter });
    } else {
      body = components.emptyState({
        title: "هنوز کتابی ندارید",
        text: "کتاب‌های رایگان مستقیم و کتاب‌های پولی با خرید نمایشی به این بخش اضافه می‌شوند.",
        actions: [
          h("a", { class: "btn btn-primary", href: "#/books?free=1" }, "دیدن کتاب‌های رایگان"),
          h("a", { class: "btn btn-ghost", href: "#/books" }, "فهرست کتاب‌ها")
        ]
      });
    }

    return h(
      "section",
      { class: "library-section", "aria-labelledby": "library-received" },
      sectionHead("library-received", "کتاب‌های من", "کتاب‌هایی که در کتابخانه دارید", books.length),
      body
    );
  }

  function favoritesSection(books) {
    const body = books.length
      ? components.bookGrid(books)
      : components.emptyState({
          title: "هنوز کتابی را نشان نکرده‌اید",
          text: "با دکمه‌ی قلب روی هر کتاب، آن را برای بعد نگه دارید. علاقه‌مندی‌ها بدون ورود هم ذخیره می‌شوند.",
          actions: [h("a", { class: "btn btn-primary", href: "#/books" }, "مرور کتاب‌ها")]
        });

    return h(
      "section",
      { class: "library-section", "aria-labelledby": "library-favorites" },
      sectionHead("library-favorites", "علاقه‌مندی‌ها", "کتاب‌هایی که برای بعد کنار گذاشته‌اید", books.length),
      body
    );
  }

  function render() {
    const page = h("section", { class: "page container" });

    function build() {
      const user = App.store.getUser();
      const received = App.store.getLibrary()
        .map(utils.getBookById)
        .filter(Boolean);
      const favorites = App.store.getFavorites()
        .map(utils.getBookById)
        .filter(Boolean);

      utils.clear(page);

      page.appendChild(
        h(
          "div",
          { class: "library-head" },
          h("h1", null, "کتابخانه‌ی من"),
          h(
            "p",
            null,
            user
              ? "سلام " + user.name + "، این‌ها کتاب‌هایی هستند که در قفسه نگه داشته‌اید."
              : "علاقه‌مندی‌ها بدون ورود هم ذخیره می‌شوند؛ برای دریافت کتاب باید وارد شوید."
          )
        )
      );

      if (!user) {
        page.appendChild(
          h(
            "div",
            { class: "login-prompt" },
            h("p", null, "برای دیدن کتاب‌های خود و دریافت کتاب تازه، وارد شوید."),
            h(
              "a",
              { class: "btn btn-primary btn-small", href: router.loginUrl("#/library") },
              "ورود نمایشی"
            )
          )
        );
      }

      page.appendChild(receivedSection(user, received));
      page.appendChild(favoritesSection(favorites));
    }

    function refresh() {
      const active = document.activeElement;
      const focusedFavorite = active && active.getAttribute ? active.getAttribute("data-favorite") : null;

      build();

      if (!focusedFavorite) return;
      const nextControl = page.querySelector('[data-favorite="' + focusedFavorite + '"]');
      if (nextControl) {
        nextControl.focus();
        return;
      }
      const heading = page.querySelector("#library-favorites");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus();
      }
    }

    build();
    App.registerCleanup(App.store.subscribe(refresh));
    return page;
  }

  App.views = App.views || {};
  App.views.library = {
    title: function () {
      return "کتابخانه‌ی من";
    },
    render: render
  };
})(window.App);
