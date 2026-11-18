/* js/views/home.js — صفحه‌ی اصلی: بنر، نوار دسته‌ها و سه ردیف کتاب. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const h = utils.h;

  function categoriesSection() {
    const books = window.BOOKS || [];
    const strip = h("div", { class: "category-strip" });

    (window.CATEGORIES || []).forEach(function (category) {
      const count = books.filter(function (book) {
        return book.category === category.id;
      }).length;

      strip.appendChild(
        h(
          "a",
          { class: "category-tile", href: App.router.booksUrl({ cat: category.id }) },
          category.name,
          h("span", { class: "category-count" }, utils.toFa(count) + " کتاب")
        )
      );
    });

    return h(
      "section",
      { "aria-labelledby": "home-categories-title" },
      components.sectionHead({
        id: "home-categories-title",
        title: "دسته‌ها",
        href: "#/books",
        linkLabel: "همه‌ی کتاب‌ها"
      }),
      strip
    );
  }

  function render() {
    const books = window.BOOKS || [];
    const page = h("div", { class: "home container" });

    page.appendChild(h("h1", { class: "visually-hidden" }, "قفسه، کتابخانه‌ی دیجیتال فارسی"));
    page.appendChild(components.bannerCarousel(window.BANNERS));

    page.appendChild(categoriesSection());

    page.appendChild(
      components.bookRow({
        id: "suggested",
        title: "پیشنهادها",
        subtitle: "کتاب‌هایی با بالاترین امتیاز خوانندگان",
        books: utils.topRated(books, 4.3).slice(0, 8),
        allHref: "#/books?sort=rating-desc"
      })
    );

    page.appendChild(
      components.bookRow({
        id: "new",
        title: "تازه‌ها",
        subtitle: "کتاب‌هایی که به‌تازگی به قفسه اضافه شده‌اند",
        books: books.filter(function (book) {
          return book.isNew;
        }),
        allHref: "#/books?new=1"
      })
    );

    page.appendChild(
      components.bookRow({
        id: "free",
        title: "کتاب‌های رایگان",
        subtitle: "بدون پرداخت، مستقیم به کتابخانه",
        books: books.filter(function (book) {
          return book.price === 0;
        }),
        allHref: "#/books?free=1"
      })
    );

    return page;
  }

  App.views = App.views || {};
  App.views.home = {
    title: function () {
      return "خانه";
    },
    render: render
  };
})(window.App);
