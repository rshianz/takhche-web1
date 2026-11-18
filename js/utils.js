/* js/utils.js — ابزارهای مشترک برنامه: ساخت DOM با گره‌های امن، ارقام و قیمت
   فارسی، نرمال‌سازی جست‌وجو، فیلتر، مرتب‌سازی و کتاب‌های مرتبط. */
"use strict";

window.App = window.App || {};

(function (App) {
  const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  const ARABIC_INDIC_ZERO = 0x0660;
  const PERSIAN_ZERO = 0x06f0;

  /* ---- ساخت DOM ---- */

  function appendChildren(element, children) {
    children.forEach(function (child) {
      if (child === null || child === undefined || child === false || child === true) return;
      if (Array.isArray(child)) {
        appendChildren(element, child);
        return;
      }
      if (child instanceof Node) {
        element.appendChild(child);
        return;
      }
      element.appendChild(document.createTextNode(String(child)));
    });
  }

  /**
   * h("a", { class: "btn", href: "#/", on: { click: fn } }, "متن")
   * همه‌ی متن‌ها به‌صورت گره‌ی متنی درج می‌شوند؛ هیچ‌جا HTML خام درج نمی‌شود.
   */
  function h(tag, props, ...children) {
    const element = document.createElement(tag);
    const settings = props || {};

    Object.keys(settings).forEach(function (key) {
      const value = settings[key];
      if (value === null || value === undefined || value === false) return;

      if (key === "class") {
        element.className = value;
      } else if (key === "text") {
        element.textContent = String(value);
      } else if (key === "dataset") {
        Object.keys(value).forEach(function (dataKey) {
          element.dataset[dataKey] = String(value[dataKey]);
        });
      } else if (key === "on") {
        Object.keys(value).forEach(function (eventName) {
          element.addEventListener(eventName, value[eventName]);
        });
      } else if (key === "value" || key === "checked" || key === "disabled" || key === "hidden") {
        element[key] = value;
      } else {
        element.setAttribute(key, value === true ? "" : String(value));
      }
    });

    appendChildren(element, children);
    return element;
  }

  function clear(element) {
    while (element.firstChild) element.removeChild(element.firstChild);
  }

  function replaceContent(element, ...children) {
    clear(element);
    appendChildren(element, children);
    return element;
  }

  /* ---- ارقام، قیمت و امتیاز ---- */

  function toFaDigits(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[0-9]/g, function (digit) {
      return FA_DIGITS.charAt(Number(digit));
    });
  }

  function toFa(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return String(value);
    try {
      return new Intl.NumberFormat("fa-IR").format(number);
    } catch (error) {
      return toFaDigits(String(number)).replace(/\B(?=(\d{3})+(?!\d))/g, "٬");
    }
  }

  function formatPrice(price) {
    return price === 0 ? "رایگان" : toFa(price) + " تومان";
  }

  function formatRating(rating) {
    return toFa(Math.round(Number(rating) * 10) / 10);
  }

  function normalizeDigits(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[۰-۹٠-٩0-9]/g, function (character) {
      const code = character.charCodeAt(0);
      if (code >= PERSIAN_ZERO && code <= PERSIAN_ZERO + 9) return String(code - PERSIAN_ZERO);
      if (code >= ARABIC_INDIC_ZERO && code <= ARABIC_INDIC_ZERO + 9) return String(code - ARABIC_INDIC_ZERO);
      return character;
    });
  }

  /* ---- جست‌وجو ---- */

  function normalizeSearch(value) {
    return normalizeDigits(value)
      .replace(/[\u064A\u0649\u06CC]/g, "ی")
      .replace(/[\u0643\u06AA]/g, "ک")
      .replace(/[\u0640\u064B-\u0652\u0670]/g, "")
      .replace(/\u200c/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function matchesTerm(book, term) {
    const normalizedTerm = normalizeSearch(term);
    if (!normalizedTerm) return true;

    const haystack = normalizeSearch(book.title + " " + book.author);
    if (haystack.indexOf(normalizedTerm) !== -1) return true;

    /* واژه‌های جدا یا چسبیده با نیم‌فاصله هر دو یکی حساب می‌شوند */
    const compactTerm = normalizedTerm.replace(/\s/g, "");
    if (!compactTerm) return true;
    return haystack.replace(/\s/g, "").indexOf(compactTerm) !== -1;
  }

  /* ---- داده ---- */

  function getBookById(id) {
    const books = window.BOOKS || [];
    for (let index = 0; index < books.length; index += 1) {
      if (books[index].id === id) return books[index];
    }
    return null;
  }

  function getCategory(id) {
    const categories = window.CATEGORIES || [];
    for (let index = 0; index < categories.length; index += 1) {
      if (categories[index].id === id) return categories[index];
    }
    return null;
  }

  function categoryName(id) {
    const category = getCategory(id);
    return category ? category.name : "";
  }

  function isValidCategory(id) {
    return Boolean(getCategory(id));
  }

  function filterBooks(books, filters) {
    const settings = filters || {};
    const term = settings.q || "";
    const category = settings.cat || "";

    return (books || []).filter(function (book) {
      if (category && book.category !== category) return false;
      if (settings.free && book.price !== 0) return false;
      if (settings.isNew && !book.isNew) return false;
      if (term && !matchesTerm(book, term)) return false;
      return true;
    });
  }

  const SORTS = ["default", "price-asc", "price-desc", "rating-desc"];

  function sortBooks(books, sort) {
    const list = (books || []).slice();
    if (sort === "price-asc") {
      list.sort(function (a, b) {
        return a.price - b.price || b.rating - a.rating;
      });
    } else if (sort === "price-desc") {
      list.sort(function (a, b) {
        return b.price - a.price || b.rating - a.rating;
      });
    } else if (sort === "rating-desc") {
      list.sort(function (a, b) {
        return b.rating - a.rating || a.title.localeCompare(b.title, "fa");
      });
    }
    return list;
  }

  function getRelated(book, count) {
    const limit = Number(count) || 4;
    const books = window.BOOKS || [];
    const sameCategory = sortBooks(
      books.filter(function (item) {
        return item.id !== book.id && item.category === book.category;
      }),
      "rating-desc"
    );

    if (sameCategory.length >= limit) return sameCategory.slice(0, limit);

    const rest = sortBooks(
      books.filter(function (item) {
        return item.id !== book.id && item.category !== book.category;
      }),
      "rating-desc"
    );

    return sameCategory.concat(rest).slice(0, limit);
  }

  function topRated(books, minimumRating) {
    return sortBooks(
      (books || []).filter(function (book) {
        return book.rating >= minimumRating;
      }),
      "rating-desc"
    );
  }

  /* ---- عمومی ---- */

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments;
      const context = this;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        fn.apply(context, args);
      }, wait);
    };
  }

  function createId(prefix) {
    return (
      String(prefix || "id") +
      "-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function prefersReducedMotion() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (error) {
      return false;
    }
  }

  App.utils = {
    FA_DIGITS: FA_DIGITS,
    SORTS: SORTS,
    h: h,
    clear: clear,
    replaceContent: replaceContent,
    toFa: toFa,
    toFaDigits: toFaDigits,
    normalizeDigits: normalizeDigits,
    normalizeSearch: normalizeSearch,
    formatPrice: formatPrice,
    formatRating: formatRating,
    getBookById: getBookById,
    getCategory: getCategory,
    categoryName: categoryName,
    isValidCategory: isValidCategory,
    filterBooks: filterBooks,
    sortBooks: sortBooks,
    getRelated: getRelated,
    topRated: topRated,
    debounce: debounce,
    createId: createId,
    prefersReducedMotion: prefersReducedMotion
  };
})(window.App);
