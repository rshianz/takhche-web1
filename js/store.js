/* js/store.js — تنها منبع حقیقت برای وضعیت ماندگار برنامه.
   یک کلید نسخه‌دار در localStorage، بازیابی ایمن از داده‌ی خراب،
   اعتبارسنجی فیلد‌به‌فیلد و اعلان به مشترک‌ها پس از هر تغییر. */
"use strict";

window.App = window.App || {};

(function (App) {
  const KEY = "bookapp.state.v1";
  const VERSION = 1;
  const THEMES = ["light", "dark"];
  const FONT_SIZES = ["s", "m", "l"];

  const listeners = [];
  let state = defaultState();
  let persistFailed = false;
  let onPersistError = null;

  function defaultState() {
    return {
      version: VERSION,
      user: null,
      favorites: [],
      library: [],
      purchases: [],
      settings: { theme: "light", fontSize: "m" }
    };
  }

  /* ---- خواندن و اعتبارسنجی ---- */

  function readStored() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function knownBookIds() {
    const ids = new Set();
    (window.BOOKS || []).forEach(function (book) {
      ids.add(book.id);
    });
    return ids;
  }

  function sanitizeIdList(value, ids) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const result = [];
    value.forEach(function (item) {
      if (typeof item !== "string") return;
      if (!ids.has(item)) return;
      if (seen.has(item)) return;
      seen.add(item);
      result.push(item);
    });
    return result;
  }

  function sanitizeUser(value) {
    if (!value || typeof value !== "object") return null;
    const name = typeof value.name === "string" ? value.name.trim().slice(0, 40) : "";
    const phone = typeof value.phone === "string" ? value.phone.trim() : "";
    if (!name) return null;
    if (!/^09\d{9}$/.test(phone)) return null;
    return { name: name, phone: phone };
  }

  function sanitizePurchases(value, ids) {
    if (!Array.isArray(value)) return [];
    return value
      .filter(function (item) {
        if (!item || typeof item !== "object") return false;
        if (typeof item.id !== "string" || !ids.has(item.id)) return false;
        return typeof item.price === "number" && typeof item.at === "string";
      })
      .map(function (item) {
        return { id: item.id, price: item.price, at: item.at };
      });
  }

  function sanitize(raw) {
    const base = defaultState();
    if (!raw) return base;

    const ids = knownBookIds();
    const settings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};

    return {
      version: VERSION,
      user: sanitizeUser(raw.user),
      favorites: sanitizeIdList(raw.favorites, ids),
      library: sanitizeIdList(raw.library, ids),
      purchases: sanitizePurchases(raw.purchases, ids),
      settings: {
        theme: THEMES.indexOf(settings.theme) !== -1 ? settings.theme : base.settings.theme,
        fontSize: FONT_SIZES.indexOf(settings.fontSize) !== -1 ? settings.fontSize : base.settings.fontSize
      }
    };
  }

  /* ---- نوشتن ---- */

  function persist() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      persistFailed = false;
      return true;
    } catch (error) {
      if (!persistFailed) {
        persistFailed = true;
        if (typeof onPersistError === "function") onPersistError();
      }
      return false;
    }
  }

  function notify() {
    const snapshot = get();
    listeners.slice().forEach(function (listener) {
      try {
        listener(snapshot);
      } catch (error) {
        window.console.error(error);
      }
    });
  }

  function commit(mutator) {
    mutator(state);
    persist();
    notify();
    return get();
  }

  /* ---- API عمومی ---- */

  function get() {
    return {
      version: state.version,
      user: state.user ? { name: state.user.name, phone: state.user.phone } : null,
      favorites: state.favorites.slice(),
      library: state.library.slice(),
      purchases: state.purchases.map(function (purchase) {
        return { id: purchase.id, price: purchase.price, at: purchase.at };
      }),
      settings: { theme: state.settings.theme, fontSize: state.settings.fontSize }
    };
  }

  function getSettings() {
    return { theme: state.settings.theme, fontSize: state.settings.fontSize };
  }

  function getUser() {
    return state.user ? { name: state.user.name, phone: state.user.phone } : null;
  }

  function isLoggedIn() {
    return Boolean(state.user);
  }

  function getFavorites() {
    return state.favorites.slice();
  }

  function isFavorite(id) {
    return state.favorites.indexOf(id) !== -1;
  }

  function toggleFavorite(id) {
    if (!App.utils.getBookById(id)) return false;
    const index = state.favorites.indexOf(id);
    const added = index === -1;
    if (added) state.favorites.push(id);
    else state.favorites.splice(index, 1);
    commit(function () {});
    return added;
  }

  function getLibrary() {
    return state.library.slice();
  }

  function owns(id) {
    return state.library.indexOf(id) !== -1;
  }

  function acquire(id) {
    const book = App.utils.getBookById(id);
    if (!book) return { ok: false, reason: "missing" };
    if (!state.user) return { ok: false, reason: "auth" };
    if (owns(id)) return { ok: false, reason: "owned" };

    commit(function (draft) {
      draft.library.push(book.id);
      draft.purchases.push({ id: book.id, price: book.price, at: new Date().toISOString() });
    });
    return { ok: true, book: book };
  }

  function login(name, phone) {
    const user = sanitizeUser({ name: name, phone: phone });
    if (!user) return null;
    commit(function (draft) {
      draft.user = user;
    });
    return getUser();
  }

  function logout() {
    commit(function (draft) {
      draft.user = null;
    });
  }

  function setTheme(theme) {
    if (THEMES.indexOf(theme) === -1) return;
    if (state.settings.theme === theme) return;
    commit(function (draft) {
      draft.settings.theme = theme;
    });
  }

  function setFontSize(size) {
    if (FONT_SIZES.indexOf(size) === -1) return;
    if (state.settings.fontSize === size) return;
    commit(function (draft) {
      draft.settings.fontSize = size;
    });
  }

  function resetAll() {
    state = defaultState();
    try {
      window.localStorage.removeItem(KEY);
    } catch (error) {
      /* حالت خصوصی مرورگر: حافظه‌ی درون‌برنامه‌ای به‌هرحال بازنشانی شد */
    }
    notify();
  }

  function reload() {
    state = sanitize(readStored());
    notify();
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function unsubscribe() {
      const index = listeners.indexOf(listener);
      if (index !== -1) listeners.splice(index, 1);
    };
  }

  function setPersistErrorHandler(handler) {
    onPersistError = handler;
  }

  function init() {
    state = sanitize(readStored());
    /* داده‌ی پاک‌شده یا اصلاح‌شده را همان ابتدا دوباره ذخیره می‌کنیم */
    persist();
    return get();
  }

  App.store = {
    KEY: KEY,
    THEMES: THEMES,
    FONT_SIZES: FONT_SIZES,
    init: init,
    get: get,
    getSettings: getSettings,
    getUser: getUser,
    isLoggedIn: isLoggedIn,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    getLibrary: getLibrary,
    owns: owns,
    acquire: acquire,
    login: login,
    logout: logout,
    setTheme: setTheme,
    setFontSize: setFontSize,
    resetAll: resetAll,
    reload: reload,
    subscribe: subscribe,
    setPersistErrorHandler: setPersistErrorHandler
  };
})(window.App);
