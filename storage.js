/* storage.js — تنها منبع حقیقت برای وضعیت ماندگار برنامه.
   همه‌ی خواندن/نوشتن‌ها در localStorage اعتبارسنجی می‌شوند تا داده‌ی
   خراب یا حذف‌شده هرگز باعث از کار افتادن برنامه نشود. */
var Store = (function () {
  "use strict";

  var KEYS = {
    favorites: "takhche.favorites",
    library: "takhche.library",
    account: "takhche.account",
    reader: "takhche.reader"
  };

  var FONT_SIZES = ["sm", "md", "lg"];
  var THEMES = ["light", "dark"];
  var DEFAULT_READER = { size: "md", theme: "light" };
  var MAX_NAME_LENGTH = 40;

  var listeners = [];
  var state = {
    favorites: [],
    library: [],
    account: null,
    reader: { size: DEFAULT_READER.size, theme: DEFAULT_READER.theme }
  };

  /* ---- خواندن/نوشتن ایمن ---- */

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null || raw === "") return null;
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      /* حالت خصوصی مرورگر: ذخیره‌سازی ممکن نیست */
    }
  }

  /* ---- اعتبارسنجی داده ---- */

  function findBook(id) {
    for (var i = 0; i < window.BOOKS.length; i += 1) {
      if (window.BOOKS[i].id === id) return window.BOOKS[i];
    }
    return null;
  }

  function sanitizeIds(value) {
    if (!Array.isArray(value)) return [];
    var seen = {};
    return value.filter(function (id) {
      if (typeof id !== "string" || seen[id]) return false;
      if (!findBook(id)) return false;
      seen[id] = true;
      return true;
    });
  }

  function normalizeDigits(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/[۰-۹]/g, function (digit) {
        return String(digit.charCodeAt(0) - 1776);
      })
      .replace(/[٠-٩]/g, function (digit) {
        return String(digit.charCodeAt(0) - 1632);
      })
      .replace(/[\s\u200c\u200e\u200f\-()]/g, "");
  }

  function isValidPhone(value) {
    return /^09\d{9}$/.test(normalizeDigits(value));
  }

  function sanitizeAccount(value) {
    if (!value || typeof value !== "object") return null;
    var name = typeof value.name === "string" ? value.name.trim().slice(0, MAX_NAME_LENGTH) : "";
    var phone = typeof value.phone === "string" ? normalizeDigits(value.phone) : "";
    if (!name || !/^09\d{9}$/.test(phone)) return null;
    return { name: name, phone: phone };
  }

  function sanitizeReader(value) {
    var size = DEFAULT_READER.size;
    var theme = DEFAULT_READER.theme;
    if (value && typeof value === "object") {
      if (FONT_SIZES.indexOf(value.size) !== -1) size = value.size;
      if (THEMES.indexOf(value.theme) !== -1) theme = value.theme;
    }
    return { size: size, theme: theme };
  }

  /* ---- وضعیت ---- */

  function notify() {
    listeners.forEach(function (listener) {
      try {
        listener();
      } catch (error) {
        /* یک ناظر خراب نباید بقیه‌ی رابط را از کار بیندازد */
      }
    });
  }

  function persist(key, value) {
    write(key, value);
    notify();
  }

  function init() {
    state.favorites = sanitizeIds(read(KEYS.favorites));
    state.library = sanitizeIds(read(KEYS.library));
    state.account = sanitizeAccount(read(KEYS.account));
    state.reader = sanitizeReader(read(KEYS.reader));

    /* شناسه‌های نامعتبر را از حافظه پاک می‌کنیم تا حالت‌های شکسته باقی نماند */
    write(KEYS.favorites, state.favorites);
    write(KEYS.library, state.library);
    write(KEYS.reader, state.reader);
    if (state.account) write(KEYS.account, state.account);
    else remove(KEYS.account);
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function unsubscribe() {
      listeners = listeners.filter(function (item) {
        return item !== listener;
      });
    };
  }

  /* ---- علاقه‌مندی‌ها ---- */

  function getFavorites() {
    return state.favorites.slice();
  }

  function isFavorite(id) {
    return state.favorites.indexOf(id) !== -1;
  }

  function toggleFavorite(id) {
    if (!findBook(id)) return false;
    var index = state.favorites.indexOf(id);
    var added = index === -1;
    if (added) state.favorites.push(id);
    else state.favorites.splice(index, 1);
    persist(KEYS.favorites, state.favorites);
    return added;
  }

  /* ---- کتابخانه ---- */

  function getLibrary() {
    return state.library.slice();
  }

  function hasBook(id) {
    return state.library.indexOf(id) !== -1;
  }

  function addToLibrary(id) {
    if (!findBook(id) || hasBook(id)) return false;
    state.library.push(id);
    persist(KEYS.library, state.library);
    return true;
  }

  /* ---- حساب نمایشی ---- */

  function getAccount() {
    return state.account ? { name: state.account.name, phone: state.account.phone } : null;
  }

  function isLoggedIn() {
    return Boolean(state.account);
  }

  function login(name, phone) {
    var account = sanitizeAccount({ name: name, phone: phone });
    if (!account) return null;
    state.account = account;
    persist(KEYS.account, state.account);
    return getAccount();
  }

  function logout() {
    state.account = null;
    remove(KEYS.account);
    notify();
  }

  /* ---- تنظیمات نمونه‌خوان ---- */

  function getReader() {
    return { size: state.reader.size, theme: state.reader.theme };
  }

  function setReaderSize(size) {
    if (FONT_SIZES.indexOf(size) === -1) return;
    state.reader.size = size;
    persist(KEYS.reader, state.reader);
  }

  function setReaderTheme(theme) {
    if (THEMES.indexOf(theme) === -1) return;
    state.reader.theme = theme;
    persist(KEYS.reader, state.reader);
  }

  return {
    KEYS: KEYS,
    FONT_SIZES: FONT_SIZES,
    THEMES: THEMES,
    init: init,
    subscribe: subscribe,
    normalizeDigits: normalizeDigits,
    isValidPhone: isValidPhone,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    getLibrary: getLibrary,
    hasBook: hasBook,
    addToLibrary: addToLibrary,
    getAccount: getAccount,
    isLoggedIn: isLoggedIn,
    login: login,
    logout: logout,
    getReader: getReader,
    setReaderSize: setReaderSize,
    setReaderTheme: setReaderTheme
  };
})();
