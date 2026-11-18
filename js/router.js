/* js/router.js — مسیریابی هش‌محور تک‌صفحه‌ای.
   مسیرها: #/  #/books  #/book/:id  #/library  #/login  #/read/:id
   هر مسیر ناشناس به نمای «پیدا نشد» می‌رسد. */
"use strict";

window.App = window.App || {};

(function (App) {
  const listeners = [];

  function safeDecode(value) {
    try {
      return decodeURIComponent(value);
    } catch (error) {
      return value;
    }
  }

  function parseQuery(queryString) {
    const query = {};
    if (!queryString) return query;
    try {
      new URLSearchParams(queryString).forEach(function (value, key) {
        query[key] = value;
      });
    } catch (error) {
      return {};
    }
    return query;
  }

  function notFound() {
    return { name: "notFound", params: {}, query: {} };
  }

  function parse(input) {
    const hash = typeof input === "string" ? input : String(window.location.hash || "");
    const raw = hash.replace(/^#/, "");

    if (!raw || raw === "/") return { name: "home", params: {}, query: {} };
    /* لنگه‌های درون صفحه‌ای (مثل #main) مسیر برنامه نیستند */
    if (raw.charAt(0) !== "/") return notFound();

    const queryIndex = raw.indexOf("?");
    const pathPart = queryIndex === -1 ? raw : raw.slice(0, queryIndex);
    const query = parseQuery(queryIndex === -1 ? "" : raw.slice(queryIndex + 1));
    const segments = pathPart
      .split("/")
      .filter(Boolean)
      .map(safeDecode);

    if (segments.length === 1 && segments[0] === "books") {
      return { name: "books", params: {}, query: query };
    }
    if (segments.length === 1 && segments[0] === "library") {
      return { name: "library", params: {}, query: query };
    }
    if (segments.length === 1 && segments[0] === "login") {
      return { name: "login", params: {}, query: query };
    }
    if (segments.length === 2 && segments[0] === "book" && segments[1]) {
      return { name: "book", params: { id: segments[1] }, query: query };
    }
    if (segments.length === 2 && segments[0] === "read" && segments[1]) {
      return { name: "read", params: { id: segments[1] }, query: query };
    }

    return notFound();
  }

  function current() {
    return parse(window.location.hash);
  }

  function emit() {
    const route = current();
    listeners.slice().forEach(function (listener) {
      listener(route);
    });
  }

  function go(url) {
    const target = String(url || "#/");
    if (window.location.hash === target) {
      emit();
      return;
    }
    window.location.hash = target;
  }

  /* تغییر آدرس بدون پرش صفحه و بدون رویداد hashchange */
  function replace(url) {
    const target = String(url || "#/");
    if (window.location.hash === target) return;
    try {
      window.history.replaceState(null, "", target);
    } catch (error) {
      window.location.hash = target;
    }
  }

  function booksUrl(filters) {
    const settings = filters || {};
    const params = new URLSearchParams();
    if (settings.q && String(settings.q).trim()) params.set("q", String(settings.q).trim());
    if (settings.cat && App.utils.isValidCategory(settings.cat)) params.set("cat", settings.cat);
    if (settings.free) params.set("free", "1");
    if (settings.isNew) params.set("new", "1");
    if (settings.sort && App.utils.SORTS.indexOf(settings.sort) !== -1 && settings.sort !== "default") {
      params.set("sort", settings.sort);
    }
    const query = params.toString();
    return "#/books" + (query ? "?" + query : "");
  }

  function bookUrl(id) {
    return "#/book/" + encodeURIComponent(String(id));
  }

  function readUrl(id) {
    return "#/read/" + encodeURIComponent(String(id));
  }

  function loginUrl(next) {
    const safeNext = sanitizeNext(next);
    if (!safeNext) return "#/login";
    return "#/login?next=" + encodeURIComponent(safeNext);
  }

  function sanitizeNext(next) {
    if (typeof next !== "string") return "";
    if (next.indexOf("#/") !== 0) return "";
    if (next.length < 3) return "";
    return next;
  }

  function onChange(listener) {
    listeners.push(listener);
  }

  function start() {
    window.addEventListener("hashchange", emit);
  }

  App.router = {
    parse: parse,
    current: current,
    go: go,
    replace: replace,
    start: start,
    onChange: onChange,
    booksUrl: booksUrl,
    bookUrl: bookUrl,
    readUrl: readUrl,
    loginUrl: loginUrl,
    sanitizeNext: sanitizeNext,
    notFound: notFound
  };
})(window.App);
