/* js/views/reader.js — نمونه‌خوان: متن نمونه با سه اندازه‌ی قلم، پوسته‌ی روشن/تیره،
   ذخیره‌ی تنظیمات و بازگشت به جزئیات همان کتاب. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const router = App.router;
  const h = utils.h;

  const SIZES = [
    { value: "s", label: "کوچک" },
    { value: "m", label: "متوسط" },
    { value: "l", label: "بزرگ" }
  ];

  function render(ctx) {
    const book = utils.getBookById(ctx.params.id);
    const settings = App.store.getSettings();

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

    if (!book.sample || !book.sample.length) {
      return components.statePage({
        title: "نمونه‌ای برای این کتاب موجود نیست",
        text: "برای کتاب «" + book.title + "» متن نمونه ثبت نشده است. می‌توانید توضیحات کتاب را ببینید.",
        actions: [
          h("a", { class: "btn btn-primary", href: router.bookUrl(book.id) }, "بازگشت به جزئیات کتاب"),
          h("a", { class: "btn btn-ghost", href: "#/books" }, "فهرست کتاب‌ها")
        ]
      });
    }

    const paper = h(
      "article",
      { class: "reader-paper font-" + settings.fontSize },
      h("h1", null, book.title),
      h("p", { class: "reader-byline" }, "نویسنده: " + book.author + " · " + utils.categoryName(book.category)),
      h(
        "div",
        { class: "reader-body" },
        book.sample.map(function (paragraph) {
          return h("p", null, paragraph);
        })
      )
    );

    const sizeButtons = SIZES.map(function (size) {
      const button = h(
        "button",
        {
          type: "button",
          "aria-pressed": App.store.getSettings().fontSize === size.value ? "true" : "false",
          "data-size": size.value
        },
        size.label
      );
      button.addEventListener("click", function () {
        App.store.setFontSize(size.value);
        updateSizeControls();
      });
      return button;
    });

    const themeButton = h("button", { class: "btn btn-ghost btn-small", type: "button" });
    themeButton.addEventListener("click", function () {
      const nextTheme = App.store.getSettings().theme === "dark" ? "light" : "dark";
      App.store.setTheme(nextTheme);
      updateThemeControl();
    });

    function updateSizeControls() {
      const activeSize = App.store.getSettings().fontSize;
      paper.className = "reader-paper font-" + activeSize;
      sizeButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", button.getAttribute("data-size") === activeSize ? "true" : "false");
      });
    }

    function updateThemeControl() {
      const dark = App.store.getSettings().theme === "dark";
      themeButton.setAttribute("aria-pressed", dark ? "true" : "false");
      themeButton.setAttribute("aria-label", dark ? "تغییر به پوسته‌ی روشن" : "تغییر به پوسته‌ی تیره");
      themeButton.textContent = dark ? "پوسته‌ی روشن" : "پوسته‌ی تیره";
    }

    updateThemeControl();

    const page = h(
      "section",
      { class: "page container" },
      h(
        "div",
        { class: "reader-bar" },
        h(
          "div",
          { class: "reader-tools" },
          h(
            "div",
            { class: "segmented", role: "group", "aria-label": "اندازه‌ی متن" },
            sizeButtons
          ),
          themeButton
        ),
        h("a", { class: "btn btn-ghost btn-small", href: router.bookUrl(book.id) }, "بازگشت به جزئیات کتاب")
      ),
      paper
    );

    App.registerCleanup(App.store.subscribe(updateThemeControl));
    return page;
  }

  App.views = App.views || {};
  App.views.reader = {
    title: function (ctx) {
      const book = utils.getBookById(ctx.params.id);
      return book ? "نمونه‌ی «" + book.title + "»" : "نمونه‌خوان";
    },
    render: render
  };
})(window.App);
