/* js/views/list.js — فهرست کتاب‌ها: جست‌وجو، فیلتر دسته و رایگان و تازه،
   مرتب‌سازی، شمارش نتیجه، پاک کردن فیلترها و همگام‌سازی با آدرس. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const router = App.router;
  const h = utils.h;

  const SORT_OPTIONS = [
    { value: "default", label: "پیش‌فرض" },
    { value: "price-asc", label: "قیمت: کم به زیاد" },
    { value: "price-desc", label: "قیمت: زیاد به کم" },
    { value: "rating-desc", label: "امتیاز: زیاد به کم" }
  ];

  const EMPTY_FILTERS = { q: "", cat: "", free: false, isNew: false, sort: "default" };

  function readQuery(query) {
    const source = query || {};
    return {
      q: typeof source.q === "string" ? source.q : "",
      cat: utils.isValidCategory(source.cat) ? source.cat : "",
      free: source.free === "1" || source.free === "true",
      isNew: source.new === "1" || source.new === "true",
      sort: utils.SORTS.indexOf(source.sort) !== -1 ? source.sort : "default"
    };
  }

  function hasActiveFilters(filters) {
    return Boolean(
      String(filters.q || "").trim() ||
        filters.cat ||
        filters.free ||
        filters.isNew ||
        filters.sort !== "default"
    );
  }

  function countLabel(count) {
    if (count === 0) return "کتابی با این شرایط پیدا نشد.";
    return utils.toFa(count) + " کتاب یافت شد";
  }

  function render(ctx) {
    const books = window.BOOKS || [];
    const categories = window.CATEGORIES || [];
    let filters = readQuery(ctx.query);

    const searchInput = h("input", {
      id: "listSearch",
      name: "q",
      type: "search",
      autocomplete: "off",
      placeholder: "عنوان یا نام نویسنده…",
      value: filters.q
    });

    const categorySelect = h(
      "select",
      { id: "listCategory" },
      h("option", { value: "" }, "همه‌ی دسته‌ها"),
      categories.map(function (category) {
        return h("option", { value: category.id, selected: filters.cat === category.id }, category.name);
      })
    );

    const sortSelect = h(
      "select",
      { id: "listSort" },
      SORT_OPTIONS.map(function (option) {
        return h("option", { value: option.value, selected: filters.sort === option.value }, option.label);
      })
    );

    const freeToggle = h("input", { id: "listFree", type: "checkbox", checked: filters.free });
    const newToggle = h("input", { id: "listNew", type: "checkbox", checked: filters.isNew });

    const clearButton = h("button", { class: "btn btn-ghost", type: "button" }, "پاک کردن فیلترها");
    const countRegion = h("p", { class: "result-count", role: "status", "aria-live": "polite" });
    const resultsHost = h("div", { class: "results" });

    function readControls() {
      return {
        q: searchInput.value,
        cat: utils.isValidCategory(categorySelect.value) ? categorySelect.value : "",
        free: freeToggle.checked,
        isNew: newToggle.checked,
        sort: utils.SORTS.indexOf(sortSelect.value) !== -1 ? sortSelect.value : "default"
      };
    }

    function renderResults() {
      const matches = utils.sortBooks(utils.filterBooks(books, filters), filters.sort);

      countRegion.textContent = countLabel(matches.length);
      utils.clear(resultsHost);

      if (matches.length) {
        resultsHost.appendChild(components.bookGrid(matches, { headingLevel: 2 }));
      } else {
        resultsHost.appendChild(
          components.emptyState({
            title: "کتابی با این شرایط پیدا نشد.",
            text: "عبارت جست‌وجو را کوتاه‌تر کنید یا فیلترها را پاک کنید.",
            actions: [
              h("button", { class: "btn btn-primary", type: "button", on: { click: resetFilters } }, "پاک کردن فیلترها"),
              h("a", { class: "btn btn-ghost", href: "#/books" }, "بازگشت به همه‌ی کتاب‌ها")
            ]
          })
        );
      }

      clearButton.hidden = !hasActiveFilters(filters);
    }

    function apply(nextFilters) {
      filters = nextFilters;
      router.replace(router.booksUrl(filters));
      renderResults();
    }

    function applyControls() {
      apply(readControls());
    }

    function resetFilters() {
      searchInput.value = "";
      categorySelect.value = "";
      sortSelect.value = "default";
      freeToggle.checked = false;
      newToggle.checked = false;
      apply(Object.assign({}, EMPTY_FILTERS));
      searchInput.focus();
    }

    const debouncedInput = utils.debounce(applyControls, 150);

    searchInput.addEventListener("input", debouncedInput);
    searchInput.addEventListener("search", function () {
      applyControls();
    });
    categorySelect.addEventListener("change", applyControls);
    sortSelect.addEventListener("change", applyControls);
    freeToggle.addEventListener("change", applyControls);
    newToggle.addEventListener("change", applyControls);
    clearButton.addEventListener("click", resetFilters);

    const page = h(
      "section",
      { class: "page container" },
      h(
        "div",
        { class: "page-head" },
        h(
          "div",
          null,
          h("h1", null, "کتاب‌ها"),
          h("p", null, "جست‌وجو در عنوان و نام نویسنده، همراه با فیلتر دسته، کتاب‌های رایگان و تازه‌ها.")
        )
      ),
      h(
        "div",
        { class: "filter-bar", role: "group", "aria-label": "جست‌وجو و فیلتر" },
        h("div", { class: "field field--grow" }, h("label", { for: "listSearch" }, "کلمه‌ی کلیدی"), searchInput),
        h("div", { class: "field" }, h("label", { for: "listCategory" }, "دسته"), categorySelect),
        h("div", { class: "field" }, h("label", { for: "listSort" }, "ترتیب"), sortSelect),
        h(
          "div",
          { class: "filter-toggles" },
          h("label", { class: "checkbox" }, freeToggle, h("span", null, "فقط کتاب‌های رایگان")),
          h("label", { class: "checkbox" }, newToggle, h("span", null, "فقط تازه‌ها"))
        ),
        clearButton
      ),
      h("div", { class: "results-meta" }, countRegion),
      resultsHost
    );

    renderResults();
    return page;
  }

  App.views = App.views || {};
  App.views.list = {
    title: function () {
      return "کتاب‌ها";
    },
    render: render
  };
})(window.App);
