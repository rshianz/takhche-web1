/* router.js — مسیرهای هش‌محور برنامه.
   نمونه مسیرها:
     #/                      صفحه اصلی
     #/books?q=...           فهرست با جست‌وجو/فیلتر/مرتب‌سازی
     #/book/bk-001           جزئیات یک کتاب
     #/library               کتابخانه
     #/login?next=...        ورود نمایشی
*/
var Router = (function () {
  "use strict";

  function safeDecode(value) {
    try {
      return decodeURIComponent(value);
    } catch (error) {
      return value;
    }
  }

  function parseQuery(queryString) {
    var query = {};
    try {
      new URLSearchParams(queryString).forEach(function (value, key) {
        query[key] = value;
      });
    } catch (error) {
      return {};
    }
    return query;
  }

  function parse(hash) {
    var raw = String(hash === null || hash === undefined ? "" : hash).replace(/^#/, "");
    if (raw === "" || raw === "/") return { name: "home", query: {} };
    /* لنگه‌های درون‌صفحه‌ای مانند #mainContent مسیر برنامه نیستند */
    if (raw.charAt(0) !== "/") return { name: "home", query: {} };

    var queryIndex = raw.indexOf("?");
    var path = queryIndex === -1 ? raw : raw.slice(0, queryIndex);
    var query = parseQuery(queryIndex === -1 ? "" : raw.slice(queryIndex + 1));
    var segments = path.split("/").filter(Boolean).map(safeDecode);

    if (segments.length === 1 && segments[0] === "books") return { name: "books", query: query };
    if (segments.length === 1 && segments[0] === "library") return { name: "library", query: query };
    if (segments.length === 1 && segments[0] === "login") return { name: "login", query: query };
    if (segments.length === 2 && segments[0] === "book") return { name: "book", id: segments[1], query: query };

    return { name: "notFound" };
  }

  function current() {
    return parse(window.location.hash);
  }

  var handlers = [];

  function emit() {
    handlers.forEach(function (handler) {
      handler();
    });
  }

  function go(hash) {
    if (window.location.hash === hash) {
      /* همان مسیر: رویداد hashchange نمی‌آید، پس دستی اعلام می‌کنیم */
      emit();
      return;
    }
    window.location.hash = hash;
  }

  function booksUrl(options) {
    var params = new URLSearchParams();
    var settings = options || {};
    if (settings.category && settings.category !== "all") params.set("category", settings.category);
    if (settings.q) params.set("q", settings.q);
    if (settings.free) params.set("free", "1");
    if (settings.sort && settings.sort !== "default") params.set("sort", settings.sort);
    var query = params.toString();
    return "#/books" + (query ? "?" + query : "");
  }

  function bookUrl(id) {
    return "#/book/" + encodeURIComponent(id);
  }

  function currentHash() {
    return window.location.hash || "#/";
  }

  function onChange(callback) {
    handlers.push(callback);
  }

  window.addEventListener("hashchange", emit);

  return {
    parse: parse,
    current: current,
    go: go,
    booksUrl: booksUrl,
    bookUrl: bookUrl,
    currentHash: currentHash,
    onChange: onChange
  };
})();
