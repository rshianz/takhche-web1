/* app.js — منطق رابط کاربری طاقچه.
   همه‌ی نماها از یک آرایه‌ی مشترک کتاب (window.BOOKS) ساخته می‌شوند و
   وضعیت ماندگار فقط از طریق Store خوانده/نوشته می‌شود. */
(function () {
  "use strict";

  var BOOKS = window.BOOKS || [];
  var CATEGORIES = [];
  BOOKS.forEach(function (book) {
    if (CATEGORIES.indexOf(book.category) === -1) CATEGORIES.push(book.category);
  });

  var SORT_OPTIONS = [
    { value: "default", label: "مرتب‌سازی: پیش‌فرض" },
    { value: "price-asc", label: "قیمت: از کم به زیاد" },
    { value: "price-desc", label: "قیمت: از زیاد به کم" },
    { value: "rating-desc", label: "امتیاز: از زیاد به کم" }
  ];

  var SORT_VALUES = SORT_OPTIONS.map(function (option) {
    return option.value;
  });

  var state = {
    route: { name: "home", query: {} },
    confirmingPurchase: null
  };

  var pendingAcquireId = null;
  var cleanupTasks = [];
  var toastTimer = null;

  /* ---- ابزارهای کوچک ---- */

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function escapeHTML(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function faNumber(value) {
    try {
      return Number(value).toLocaleString("fa-IR");
    } catch (error) {
      return String(value);
    }
  }

  function faDigits(value) {
    var digits = "۰۱۲۳۴۵۶۷۸۹";
    return String(value).replace(/\d/g, function (digit) {
      return digits.charAt(Number(digit));
    });
  }

  function faRating(value) {
    var rounded = Math.round(Number(value) * 10) / 10;
    return faNumber(rounded);
  }

  function findBook(id) {
    for (var i = 0; i < BOOKS.length; i += 1) {
      if (BOOKS[i].id === id) return BOOKS[i];
    }
    return null;
  }

  function isValidCategory(value) {
    return CATEGORIES.indexOf(value) !== -1;
  }

  function normalizeSearch(value) {
    return String(value === null || value === undefined ? "" : value)
      .replace(/[يﻱ]/g, "ی")
      .replace(/[كﻙ]/g, "ک")
      .replace(/\u200c/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  function priceLabel(book) {
    return book.price === 0 ? "رایگان" : faNumber(book.price) + " تومان";
  }

  function priceClass(book) {
    return book.price === 0 ? "price price--free" : "price";
  }

  function starsText(rating) {
    var rounded = Math.round(Number(rating));
    var stars = "";
    for (var i = 0; i < 5; i += 1) {
      stars += i < rounded ? "★" : "☆";
    }
    return stars;
  }

  function announce(message) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    toast.classList.add("toast--visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("toast--visible");
      window.setTimeout(function () {
        toast.hidden = true;
      }, 200);
    }, 3200);
  }

  function onCleanup(target, type, handler) {
    target.addEventListener(type, handler);
    cleanupTasks.push(function () {
      target.removeEventListener(type, handler);
    });
  }

  function runCleanup() {
    cleanupTasks.forEach(function (task) {
      task();
    });
    cleanupTasks = [];
  }

  /* ---- تصویر جلد و جایگزین ---- */

  function coverHTML(book, modifiers) {
    var extra = modifiers ? " " + modifiers : "";
    return (
      '<div class="cover' +
      extra +
      '">' +
      '<img class="cover-img" src="' +
      escapeHTML(book.cover || "") +
      '" alt="جلد کتاب ' +
      escapeHTML(book.title) +
      '" width="300" height="400" loading="lazy" decoding="async">' +
      '<span class="cover-fallback" aria-hidden="true">' +
      escapeHTML(book.title) +
      "</span>" +
      "</div>"
    );
  }

  function handleImageError(event) {
    var image = event.target;
    if (!image || image.tagName !== "IMG" || !image.classList.contains("cover-img")) return;
    image.parentElement.classList.add("cover--fallback");
    image.setAttribute("aria-hidden", "true");
    image.removeAttribute("src");
  }

  /* ---- کارت مشترک کتاب ---- */

  function favoriteButtonHTML(book, variant) {
    var isFavorite = Store.isFavorite(book.id);
    var label = isFavorite
      ? "حذف «" + book.title + "» از علاقه‌مندی‌ها"
      : "افزودن «" + book.title + "» به علاقه‌مندی‌ها";
    if (variant === "wide") {
      return (
        '<button type="button" class="btn btn-outline fav-button' +
        (isFavorite ? " is-active" : "") +
        '" data-action="favorite" data-id="' +
        escapeHTML(book.id) +
        '" aria-pressed="' +
        (isFavorite ? "true" : "false") +
        '" aria-label="' +
        escapeHTML(label) +
        '"><span class="fav-glyph" aria-hidden="true">' +
        (isFavorite ? "♥" : "♡") +
        '</span><span data-fav-label>' +
        (isFavorite ? "در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها") +
        "</span></button>"
      );
    }
    return (
      '<button type="button" class="fav-button fav-button--icon' +
      (isFavorite ? " is-active" : "") +
      '" data-action="favorite" data-id="' +
      escapeHTML(book.id) +
      '" aria-pressed="' +
      (isFavorite ? "true" : "false") +
      '" aria-label="' +
      escapeHTML(label) +
      '" title="' +
      escapeHTML(label) +
      '"><span aria-hidden="true">' +
      (isFavorite ? "♥" : "♡") +
      "</span></button>"
    );
  }

  function cardHTML(book) {
    var url = Router.bookUrl(book.id);
    var owned = Store.hasBook(book.id);
    return (
      '<article class="book-card">' +
      '<a class="book-card-cover" href="' +
      url +
      '" aria-label="جزئیات کتاب ' +
      escapeHTML(book.title) +
      '">' +
      coverHTML(book) +
      (owned ? '<span class="owned-flag">در کتابخانه</span>' : "") +
      "</a>" +
      '<div class="book-card-body">' +
      '<h3 class="book-card-title"><a href="' +
      url +
      '">' +
      escapeHTML(book.title) +
      "</a></h3>" +
      '<p class="book-card-author">' +
      escapeHTML(book.author) +
      "</p>" +
      '<p class="book-card-meta">' +
      '<span class="' +
      priceClass(book) +
      '">' +
      priceLabel(book) +
      "</span>" +
      '<span class="rating"><span aria-hidden="true">★</span> ' +
      faRating(book.rating) +
      '<span class="visually-hidden"> از ۵</span></span>' +
      "</p>" +
      '<div class="book-card-actions">' +
      favoriteButtonHTML(book, "icon") +
      '<a class="card-link" href="' +
      url +
      '">مشاهده</a>' +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  function cardGridHTML(books) {
    return '<div class="book-grid">' + books.map(cardHTML).join("") + "</div>";
  }

  /* ---- وضعیت مسیر ---- */

  function setNavState() {
    var active = "home";
    if (state.route.name === "books" || state.route.name === "book") active = "books";
    if (state.route.name === "library") active = "library";
    $all("[data-nav]").forEach(function (link) {
      var isActive = link.getAttribute("data-nav") === active;
      link.classList.toggle("is-active", isActive);
      if (isActive) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function updateLibraryBadge() {
    var badge = document.getElementById("navLibraryBadge");
    if (!badge) return;
    var count = Store.getLibrary().length;
    if (count > 0) {
      badge.textContent = faNumber(count);
      badge.hidden = false;
    } else {
      badge.hidden = true;
      badge.textContent = "";
    }
  }

  function renderAccountArea() {
    var area = document.getElementById("accountArea");
    if (!area) return;
    var account = Store.getAccount();
    if (account) {
      area.innerHTML =
        '<div class="account-chip">' +
        '<span class="avatar" aria-hidden="true">' +
        escapeHTML(account.name.slice(0, 1)) +
        "</span>" +
        '<span class="account-name">' +
        escapeHTML(account.name) +
        "</span>" +
        '<button type="button" class="link-button" data-action="logout">خروج</button>' +
        "</div>";
    } else {
      area.innerHTML = '<a class="btn btn-small btn-primary" href="#/login">ورود نمایشی</a>';
    }
  }

  /* ---- صفحه اصلی ---- */

  function byRatingDesc(a, b) {
    return b.rating - a.rating;
  }

  function heroHTML() {
    var featured = BOOKS.slice().sort(byRatingDesc).slice(0, 3);
    return (
      '<section class="hero" aria-labelledby="heroTitle">' +
      '<div class="container hero-inner">' +
      '<div class="hero-copy">' +
      '<p class="hero-eyebrow">کتابخانه‌ی دیجیتال فارسی</p>' +
      '<h1 id="heroTitle">کتابی پیدا کن که دلت می‌خواهد بخواند</h1>' +
      '<p class="hero-text">' +
      faNumber(BOOKS.length) +
      " کتاب در " +
      faNumber(CATEGORIES.length) +
      " دسته، با نمونه‌ی مطالعه‌ی رایگان برای بعضی از کتاب‌ها. جست‌وجو کن، نمونه بخوان و کتاب‌هایت را در کتابخانه نگه دار." +
      "</p>" +
      '<div class="hero-actions">' +
      '<a class="btn btn-primary" href="#/books">مرور همه‌ی کتاب‌ها</a>' +
      '<a class="btn btn-ghost" href="#/books?free=1">کتاب‌های رایگان</a>' +
      "</div>" +
      "</div>" +
      '<div class="hero-art" aria-hidden="true">' +
      featured
        .map(function (book) {
          return coverHTML(book, "cover--hero");
        })
        .join("") +
      "</div>" +
      "</div>" +
      "</section>"
    );
  }

  function categoriesHTML() {
    return (
      '<section class="categories" aria-labelledby="categoriesTitle">' +
      '<div class="container">' +
      '<div class="section-head">' +
      '<h2 id="categoriesTitle">دسته‌بندی‌ها</h2>' +
      '<a class="section-link" href="#/books">همه‌ی کتاب‌ها</a>' +
      "</div>" +
      '<ul class="category-list">' +
      CATEGORIES.map(function (category) {
        var count = BOOKS.filter(function (book) {
          return book.category === category;
        }).length;
        return (
          '<li><a class="chip" href="' +
          Router.booksUrl({ category: category }) +
          '">' +
          escapeHTML(category) +
          ' <span class="chip-count">' +
          faNumber(count) +
          "</span></a></li>"
        );
      }).join("") +
      "</ul>" +
      "</div>" +
      "</section>"
    );
  }

  function shelfHTML(shelf) {
    var trackId = "shelf-" + shelf.key;
    return (
      '<section class="shelf" aria-labelledby="' +
      trackId +
      '-title">' +
      '<div class="container shelf-head">' +
      '<div class="shelf-heading">' +
      '<h2 id="' +
      trackId +
      '-title">' +
      escapeHTML(shelf.title) +
      "</h2>" +
      '<p class="shelf-subtitle">' +
      escapeHTML(shelf.subtitle) +
      "</p>" +
      "</div>" +
      '<div class="shelf-controls">' +
      '<a class="section-link" href="' +
      shelf.allUrl +
      '">مشاهده همه</a>' +
      '<button type="button" class="shelf-nav" data-shelf="' +
      shelf.key +
      '" data-shelf-nav="prev" aria-label="قبلی در ' +
      escapeHTML(shelf.title) +
      '" aria-controls="' +
      trackId +
      '">' +
      '<span aria-hidden="true">›</span></button>' +
      '<button type="button" class="shelf-nav" data-shelf="' +
      shelf.key +
      '" data-shelf-nav="next" aria-label="بعدی در ' +
      escapeHTML(shelf.title) +
      '" aria-controls="' +
      trackId +
      '">' +
      '<span aria-hidden="true">‹</span></button>' +
      "</div>" +
      "</div>" +
      '<div class="shelf-track" id="' +
      trackId +
      '" data-shelf-track="' +
      shelf.key +
      '" role="region" aria-label="' +
      escapeHTML(shelf.title) +
      '" tabindex="0">' +
      shelf.books.map(cardHTML).join("") +
      "</div>" +
      "</section>"
    );
  }

  function homeViewHTML() {
    var newest = BOOKS.slice().reverse().slice(0, 8);
    var free = BOOKS.filter(function (book) {
      return book.price === 0;
    }).slice(0, 8);
    var shelves = [
      {
        key: "suggested",
        title: "پیشنهادها",
        subtitle: "بالاترین امتیازهای طاقچه",
        books: BOOKS.slice().sort(byRatingDesc).slice(0, 8),
        allUrl: Router.booksUrl({ sort: "rating-desc" })
      },
      {
        key: "new",
        title: "تازه‌ها",
        subtitle: "کتاب‌هایی که آخر به قفسه اضافه شده‌اند",
        books: newest,
        allUrl: "#/books"
      },
      {
        key: "free",
        title: "کتاب‌های رایگان",
        subtitle: "بدون پرداخت، مستقیم به کتابخانه",
        books: free,
        allUrl: Router.booksUrl({ free: true })
      }
    ];

    return (
      heroHTML() +
      categoriesHTML() +
      shelves.map(shelfHTML).join("") +
      '<section class="home-cta"><div class="container cta-card">' +
      "<h2>کتابخانه‌ات را بساز</h2>" +
      "<p>با یک ورود نمایشی می‌توانی کتاب‌های رایگان را دریافت کنی و علاقه‌مندی‌هایت را در همین مرورگر نگه داری.</p>" +
      '<a class="btn btn-primary" href="#/login">ورود نمایشی</a>' +
      "</div></section>"
    );
  }

  function setupShelves() {
    $all("[data-shelf-track]").forEach(function (track) {
      var key = track.getAttribute("data-shelf-track");
      var prev = $('[data-shelf="' + key + '"][data-shelf-nav="prev"]');
      var next = $('[data-shelf="' + key + '"][data-shelf-nav="next"]');

      function update() {
        var max = track.scrollWidth - track.clientWidth;
        var position = Math.abs(track.scrollLeft);
        var noOverflow = max <= 8;
        if (prev) prev.disabled = noOverflow || position <= 8;
        if (next) next.disabled = noOverflow || position >= max - 8;
      }

      track.__updateNav = update;
      onCleanup(track, "scroll", update);
      update();
    });

    function onResize() {
      $all("[data-shelf-track]").forEach(function (track) {
        if (track.__updateNav) track.__updateNav();
      });
    }

    onCleanup(window, "resize", onResize);
  }

  function scrollShelf(key, direction) {
    var track = document.querySelector('[data-shelf-track="' + key + '"]');
    if (!track) return;
    var step = Math.max(240, Math.round(track.clientWidth * 0.75));
    var isRtl = window.getComputedStyle(track).direction === "rtl";
    var sign = isRtl ? -1 : 1;
    if (typeof track.scrollBy === "function") {
      track.scrollBy({ left: direction * step * sign, behavior: "smooth" });
    } else {
      track.scrollLeft = track.scrollLeft + direction * step * sign;
    }
    window.setTimeout(function () {
      if (track.__updateNav) track.__updateNav();
    }, 360);
  }

  /* ---- فهرست، جست‌وجو، فیلتر و مرتب‌سازی ---- */

  function filtersFromQuery(query) {
    var source = query || {};
    var free = source.free === "1" || source.free === "true";
    return {
      category: isValidCategory(source.category) ? source.category : "all",
      q: typeof source.q === "string" ? source.q : "",
      free: free,
      sort: SORT_VALUES.indexOf(source.sort) !== -1 ? source.sort : "default"
    };
  }

  function filterAndSort(filters) {
    var term = normalizeSearch(filters.q);
    var result = BOOKS.filter(function (book) {
      if (filters.category !== "all" && book.category !== filters.category) return false;
      if (filters.free && book.price !== 0) return false;
      if (!term) return true;
      var haystack = normalizeSearch(book.title + " " + book.author);
      return haystack.indexOf(term) !== -1;
    });

    if (filters.sort === "price-asc") {
      result.sort(function (a, b) {
        return a.price - b.price || b.rating - a.rating;
      });
    } else if (filters.sort === "price-desc") {
      result.sort(function (a, b) {
        return b.price - a.price || b.rating - a.rating;
      });
    } else if (filters.sort === "rating-desc") {
      result.sort(byRatingDesc);
    }

    return result;
  }

  function resultSummary(filters, count) {
    var parts = [];
    parts.push(faNumber(count) + " کتاب");
    if (filters.q) parts.push("برای «" + filters.q.trim() + "»");
    if (filters.category !== "all") parts.push("در دسته‌ی " + filters.category);
    if (filters.free) parts.push("رایگان");
    return parts.join(" ");
  }

  function resultsHTML(filters, books) {
    var summary =
      '<p class="result-count" role="status">' + escapeHTML(resultSummary(filters, books.length)) + "</p>";

    if (books.length) return summary + cardGridHTML(books);

    return (
      summary +
      '<div class="empty-state">' +
      '<h2>کتابی با این مشخصات پیدا نشد</h2>' +
      "<p>عبارت جست‌وجو را کوتاه‌تر کن یا فیلترها را پاک کن.</p>" +
      '<button type="button" class="btn btn-primary" data-action="clear-filters">پاک کردن جست‌وجو و فیلترها</button>' +
      "</div>"
    );
  }

  function booksViewHTML(filters) {
    var books = filterAndSort(filters);
    var categoryOptions = ['<option value="all">همه‌ی دسته‌ها</option>']
      .concat(
        CATEGORIES.map(function (category) {
          return (
            '<option value="' +
            escapeHTML(category) +
            '"' +
            (filters.category === category ? " selected" : "") +
            ">" +
            escapeHTML(category) +
            "</option>"
          );
        })
      )
      .join("");

    var sortOptions = SORT_OPTIONS.map(function (option) {
      return (
        '<option value="' +
        option.value +
        '"' +
        (filters.sort === option.value ? " selected" : "") +
        ">" +
        escapeHTML(option.label) +
        "</option>"
      );
    }).join("");

    return (
      '<section class="listing container">' +
      '<div class="listing-head">' +
      "<h1>کتاب‌ها</h1>" +
      "<p>جست‌وجو در عنوان و نام نویسنده، همراه با فیلتر دسته و کتاب‌های رایگان.</p>" +
      "</div>" +
      '<div class="filter-bar" role="group" aria-label="جست‌وجو و فیلتر">' +
      '<div class="field field--grow">' +
      '<label for="listSearch">کلمه‌ی کلیدی</label>' +
      '<input type="search" id="listSearch" value="' +
      escapeHTML(filters.q) +
      '" placeholder="عنوان یا نام نویسنده…" autocomplete="off">' +
      "</div>" +
      '<div class="field">' +
      '<label for="categoryFilter">دسته</label>' +
      '<select id="categoryFilter">' +
      categoryOptions +
      "</select>" +
      "</div>" +
      '<div class="field">' +
      '<label for="sortSelect">ترتیب</label>' +
      '<select id="sortSelect">' +
      sortOptions +
      "</select>" +
      "</div>" +
      '<label class="checkbox">' +
      '<input type="checkbox" id="freeFilter"' +
      (filters.free ? " checked" : "") +
      "> فقط کتاب‌های رایگان" +
      "</label>" +
      '<button type="button" class="btn btn-ghost" data-action="clear-filters">پاک کردن فیلترها</button>' +
      "</div>" +
      '<div id="results">' +
      resultsHTML(filters, books) +
      "</div>" +
      "</section>"
    );
  }

  function readFilterControls() {
    var search = document.getElementById("listSearch");
    var category = document.getElementById("categoryFilter");
    var free = document.getElementById("freeFilter");
    var sort = document.getElementById("sortSelect");
    return {
      q: search ? search.value : "",
      category: category ? category.value : "all",
      free: Boolean(free && free.checked),
      sort: sort ? sort.value : "default"
    };
  }

  function syncSearchInputs(filters) {
    var header = document.getElementById("headerSearch");
    var list = document.getElementById("listSearch");
    if (header && header.value !== filters.q) header.value = filters.q;
    if (list && list.value !== filters.q) list.value = filters.q;
  }

  function applyFilters(filters, options) {
    var settings = options || {};
    var url = Router.booksUrl(filters);
    try {
      window.history.replaceState(null, "", url);
    } catch (error) {
      window.location.hash = url;
    }
    state.route = Router.current();
    syncSearchInputs(filters);

    var results = document.getElementById("results");
    if (results) {
      results.innerHTML = resultsHTML(filters, filterAndSort(filters));
    }

    if (settings.focusSelector) {
      var target = document.querySelector(settings.focusSelector);
      if (target) target.focus();
    }
  }

  function handleSearchInput(event) {
    if (state.route.name !== "books") return;
    var filters = readFilterControls();
    filters.q = event.target.value;
    applyFilters(filters);
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var args = arguments;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        fn.apply(null, args);
      }, wait);
    };
  }

  /* یک نسخه‌ی مشترک تا تایپ در هر دو ورودی جست‌وجو یک بار اجرا شود */
  var debouncedSearchInput = debounce(handleSearchInput, 180);

  /* ---- جزئیات کتاب ---- */

  function relatedBooks(book) {
    var sameCategory = BOOKS.filter(function (item) {
      return item.category === book.category && item.id !== book.id;
    }).sort(byRatingDesc);

    if (sameCategory.length >= 3) return sameCategory.slice(0, 3);

    var others = BOOKS.filter(function (item) {
      return item.id !== book.id && sameCategory.indexOf(item) === -1;
    }).sort(byRatingDesc);

    return sameCategory.concat(others).slice(0, 3);
  }

  function acquireButtonHTML(book) {
    var owned = Store.hasBook(book.id);
    if (owned) {
      return (
        '<button type="button" class="btn btn-primary" disabled aria-describedby="ownedNote">در کتابخانه‌ی شماست</button>'
      );
    }
    var label = book.price === 0 ? "دریافت رایگان" : "خرید نمایشی";
    return (
      '<button type="button" class="btn btn-primary" data-action="acquire" data-id="' +
      escapeHTML(book.id) +
      '">' +
      label +
      "</button>"
    );
  }

  function purchaseConfirmHTML(book) {
    return (
      '<div class="purchase-confirm" role="group" aria-label="تأیید خرید نمایشی">' +
      "<p>خرید نمایشی «" +
      escapeHTML(book.title) +
      "» به مبلغ " +
      faNumber(book.price) +
      " تومان. هیچ پرداخت واقعی انجام نمی‌شود.</p>" +
      '<div class="purchase-actions">' +
      '<button type="button" class="btn btn-primary" data-action="confirm-purchase" data-id="' +
      escapeHTML(book.id) +
      '">تأیید و افزودن به کتابخانه</button>' +
      '<button type="button" class="btn btn-ghost" data-action="cancel-purchase">انصراف</button>' +
      "</div>" +
      "</div>"
    );
  }

  function sampleButtonHTML(book) {
    if (book.sample && book.sample.length) {
      return (
        '<button type="button" class="btn btn-secondary" data-action="sample" data-id="' +
        escapeHTML(book.id) +
        '">خواندن نمونه</button>'
      );
    }
    return (
      '<button type="button" class="btn btn-ghost" disabled aria-describedby="sampleNote">نمونه‌ی مطالعه ندارد</button>'
    );
  }

  function detailViewHTML(book) {
    var owned = Store.hasBook(book.id);
    var confirming = state.confirmingPurchase === book.id && book.price > 0 && !owned;
    var favorite = Store.isFavorite(book.id);

    var actions =
      '<div class="detail-actions">' +
      acquireButtonHTML(book) +
      sampleButtonHTML(book) +
      favoriteButtonHTML(book, "wide") +
      "</div>" +
      (confirming ? purchaseConfirmHTML(book) : "") +
      '<p class="detail-note" id="ownedNote">' +
      (owned
        ? "این کتاب در کتابخانه‌ی شماست."
        : "دریافت و خرید در این برنامه فقط شبیه‌سازی محلی است؛ هیچ مبلغی پرداخت نمی‌شود.") +
      "</p>" +
      (book.sample && book.sample.length
        ? ""
        : '<p class="detail-note" id="sampleNote">برای این کتاب متن نمونه ثبت نشده است. می‌توانید توضیحات را بخوانید یا کتاب را به کتابخانه اضافه کنید.</p>');

    return (
      '<section class="detail container">' +
      '<nav class="breadcrumb" aria-label="مسیر صفحه">' +
      '<a href="#/">خانه</a><span aria-hidden="true">›</span>' +
      '<a href="#/books">کتاب‌ها</a><span aria-hidden="true">›</span>' +
      "<span>" +
      escapeHTML(book.title) +
      "</span>" +
      "</nav>" +
      '<article class="detail-grid">' +
      '<div class="detail-cover">' +
      coverHTML(book) +
      "</div>" +
      '<div class="detail-info">' +
      "<h1>" +
      escapeHTML(book.title) +
      "</h1>" +
      '<p class="detail-author">نویسنده: ' +
      escapeHTML(book.author) +
      "</p>" +
      '<ul class="detail-meta">' +
      '<li><a class="chip" href="' +
      Router.booksUrl({ category: book.category }) +
      '">' +
      escapeHTML(book.category) +
      "</a></li>" +
      '<li class="' +
      priceClass(book) +
      '">' +
      priceLabel(book) +
      "</li>" +
      '<li class="rating"><span aria-hidden="true">' +
      starsText(book.rating) +
      "</span> " +
      faRating(book.rating) +
      '<span class="visually-hidden"> از ۵</span></li>' +
      '<li><span class="' +
      (owned ? "status status--owned" : "status") +
      '">' +
      (owned ? "دریافت‌شده" : book.price === 0 ? "کتاب رایگان" : "کتاب پولی") +
      "</span></li>" +
      '<li class="' +
      (favorite ? "status status--fav" : "status") +
      '">' +
      (favorite ? "در علاقه‌مندی‌ها" : "") +
      "</li>" +
      "</ul>" +
      '<p class="detail-desc">' +
      escapeHTML(book.description) +
      "</p>" +
      actions +
      "</div>" +
      "</article>" +
      '<section class="related" aria-labelledby="relatedTitle">' +
      '<div class="section-head">' +
      '<h2 id="relatedTitle">کتاب‌های مرتبط</h2>' +
      '<a class="section-link" href="' +
      Router.booksUrl({ category: book.category }) +
      '">همه‌ی ' +
      escapeHTML(book.category) +
      "</a>" +
      "</div>" +
      cardGridHTML(relatedBooks(book)) +
      "</section>" +
      "</section>"
    );
  }

  function notFoundViewHTML() {
    return (
      '<section class="notfound container">' +
      "<h1>کتاب یافت نشد</h1>" +
      "<p>شناسه‌ی کتاب در آدرس معتبر نیست یا این کتاب حذف شده است.</p>" +
      '<div class="hero-actions">' +
      '<a class="btn btn-primary" href="#/books">بازگشت به فهرست کتاب‌ها</a>' +
      '<a class="btn btn-ghost" href="#/">صفحه‌ی اصلی</a>' +
      "</div>" +
      "</section>"
    );
  }

  function routeNotFoundViewHTML() {
    return (
      '<section class="notfound container">' +
      "<h1>این صفحه پیدا نشد</h1>" +
      "<p>نشانی واردشده معتبر نیست.</p>" +
      '<div class="hero-actions"><a class="btn btn-primary" href="#/">بازگشت به صفحه‌ی اصلی</a></div>' +
      "</section>"
    );
  }

  /* ---- کتابخانه ---- */

  function emptyStateHTML(title, text, cta) {
    return (
      '<div class="empty-state empty-state--small">' +
      "<h3>" +
      escapeHTML(title) +
      "</h3>" +
      "<p>" +
      escapeHTML(text) +
      "</p>" +
      (cta || "") +
      "</div>"
    );
  }

  function libraryViewHTML() {
    var account = Store.getAccount();
    var received = Store.getLibrary()
      .map(findBook)
      .filter(Boolean);
    var favorites = Store.getFavorites()
      .map(findBook)
      .filter(Boolean);

    return (
      '<section class="library container">' +
      "<h1>کتابخانه‌ی من</h1>" +
      '<p class="library-greeting">' +
      (account
        ? "سلام " + escapeHTML(account.name) + "، این‌ها کتاب‌های تو هستند."
        : "برای دریافت کتاب وارد شوید. علاقه‌مندی‌ها بدون ورود هم ذخیره می‌شوند.") +
      "</p>" +
      '<section class="library-section" aria-labelledby="receivedTitle">' +
      '<div class="section-head">' +
      '<h2 id="receivedTitle">کتاب‌های دریافت‌شده</h2>' +
      '<span class="count-badge">' +
      faNumber(received.length) +
      " کتاب</span>" +
      "</div>" +
      (received.length
        ? cardGridHTML(received)
        : emptyStateHTML(
            "هنوز کتابی دریافت نکرده‌اید",
            "کتاب‌های رایگان مستقیماً و کتاب‌های پولی با خرید نمایشی به این بخش اضافه می‌شوند.",
            '<a class="btn btn-primary" href="#/books?free=1">دیدن کتاب‌های رایگان</a>'
          )) +
      "</section>" +
      '<section class="library-section" aria-labelledby="favoritesTitle">' +
      '<div class="section-head">' +
      '<h2 id="favoritesTitle">علاقه‌مندی‌ها</h2>' +
      '<span class="count-badge">' +
      faNumber(favorites.length) +
      " کتاب</span>" +
      "</div>" +
      (favorites.length
        ? cardGridHTML(favorites)
        : emptyStateHTML(
            "هنوز کتابی را نشان نکرده‌اید",
            "با دکمه‌ی قلب روی هر کتاب، آن را برای بعد نگه دارید.",
            '<a class="btn btn-primary" href="#/books">مرور کتاب‌ها</a>'
          )) +
      "</section>" +
      "</section>"
    );
  }

  /* ---- ورود نمایشی ---- */

  function loginViewHTML() {
    var account = Store.getAccount();
    if (account) {
      return (
        '<section class="auth container">' +
        "<h1>شما وارد شده‌اید</h1>" +
        '<p class="auth-note">با نام نمایشی «' +
        escapeHTML(account.name) +
        "» وارد شده‌اید. این حساب فقط روی همین مرورگر ذخیره شده است.</p>" +
        '<div class="hero-actions">' +
        '<a class="btn btn-primary" href="#/library">کتابخانه‌ی من</a>' +
        '<button type="button" class="btn btn-ghost" data-action="logout">خروج</button>' +
        "</div>" +
        "</section>"
      );
    }

    return (
      '<section class="auth container">' +
      "<h1>ورود نمایشی</h1>" +
      '<p class="auth-note">این فرم فقط برای تمرین است. هیچ احراز هویتی انجام نمی‌شود و اطلاعات فقط در همین مرورگر می‌ماند؛ لطفاً شماره‌ی واقعی وارد نکنید.</p>' +
      '<form id="loginForm" novalidate>' +
      '<div class="field">' +
      '<label for="loginName">نام نمایشی</label>' +
      '<input type="text" id="loginName" name="name" autocomplete="nickname" maxlength="40" aria-describedby="loginNameError">' +
      '<p class="field-error" id="loginNameError" role="alert" hidden></p>' +
      "</div>" +
      '<div class="field">' +
      '<label for="loginPhone">شماره‌ی موبایل</label>' +
      '<input type="tel" id="loginPhone" name="phone" inputmode="numeric" autocomplete="tel" aria-describedby="loginPhoneError" placeholder="۰۹xxxxxxxxx">' +
      '<p class="field-error" id="loginPhoneError" role="alert" hidden></p>' +
      "</div>" +
      '<div class="form-actions">' +
      '<button type="submit" class="btn btn-primary">ورود</button>' +
      '<a class="btn btn-ghost" href="#/">انصراف</a>' +
      "</div>" +
      "</form>" +
      "</section>"
    );
  }

  function setFieldError(fieldId, message) {
    var input = document.getElementById(fieldId);
    var error = document.getElementById(fieldId + "Error");
    if (!input || !error) return;
    if (message) {
      error.textContent = message;
      error.hidden = false;
      input.setAttribute("aria-invalid", "true");
    } else {
      error.textContent = "";
      error.hidden = true;
      input.removeAttribute("aria-invalid");
    }
  }

  function validateLoginForm(nameValue, phoneValue) {
    var errors = {};
    var name = String(nameValue || "").trim();

    if (!name) {
      errors.name = "نام نمایشی را وارد کنید.";
    } else if (name.length > 40) {
      errors.name = "نام نمایشی نباید بیشتر از ۴۰ نویسه باشد.";
    }

    var digits = Store.normalizeDigits(phoneValue);
    if (!digits) {
      errors.phone = "شماره‌ی موبایل را وارد کنید.";
    } else if (!/^\d+$/.test(digits)) {
      errors.phone = "شماره‌ی موبایل فقط می‌تواند رقم باشد.";
    } else if (digits.length !== 11) {
      errors.phone = "شماره‌ی موبایل باید دقیقاً ۱۱ رقم باشد.";
    } else if (digits.indexOf("09") !== 0) {
      errors.phone = "شماره‌ی موبایل باید با ۰۹ شروع شود.";
    }

    return { name: name, phone: digits, errors: errors };
  }

  function handleLoginSubmit(event) {
    event.preventDefault();
    var nameInput = document.getElementById("loginName");
    var phoneInput = document.getElementById("loginPhone");
    if (!nameInput || !phoneInput) return;

    var result = validateLoginForm(nameInput.value, phoneInput.value);
    setFieldError("loginName", result.errors.name);
    setFieldError("loginPhone", result.errors.phone);

    if (result.errors.name) {
      nameInput.focus();
      return;
    }
    if (result.errors.phone) {
      phoneInput.focus();
      return;
    }

    Store.login(result.name, result.phone);
    announce("خوش آمدید " + result.name + "!");

    var pendingId = pendingAcquireId;
    var next = state.route.query.next;
    pendingAcquireId = null;

    if (pendingId) {
      var target = findBook(pendingId);
      if (target) {
        if (target.price > 0) {
          state.confirmingPurchase = target.id;
        } else if (Store.addToLibrary(target.id)) {
          announce("کتاب «" + target.title + "» به کتابخانه اضافه شد.");
        }
        Router.go(Router.bookUrl(target.id));
        return;
      }
    }

    Router.go(next && next.charAt(0) === "#" ? next : "#/library");
  }

  /* ---- نمونه‌خوان ---- */

  var reader = {
    bookId: null,
    opener: null
  };

  function applyReaderSettings() {
    var settings = Store.getReader();
    var dialog = document.getElementById("reader");
    var backdrop = document.getElementById("readerBackdrop");
    if (!dialog || !backdrop) return;

    backdrop.classList.remove("reader--sm", "reader--md", "reader--lg", "reader--dark");
    backdrop.classList.add("reader--" + settings.size);
    if (settings.theme === "dark") backdrop.classList.add("reader--dark");

    $all("[data-reader-size]").forEach(function (button) {
      var isActive = button.getAttribute("data-reader-size") === settings.size;
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
      button.classList.toggle("is-active", isActive);
    });

    var themeButton = document.getElementById("readerThemeToggle");
    if (themeButton) {
      var isDark = settings.theme === "dark";
      themeButton.setAttribute("aria-pressed", isDark ? "true" : "false");
      themeButton.textContent = isDark ? "تم روشن" : "تم تیره";
    }
  }

  function focusableIn(container) {
    return $all(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      container
    ).filter(function (element) {
      return element.offsetParent !== null;
    });
  }

  function openReader(bookId, opener) {
    var book = findBook(bookId);
    if (!book || !book.sample || !book.sample.length) return;

    reader.bookId = book.id;
    reader.opener = opener || document.activeElement;

    var backdrop = document.getElementById("readerBackdrop");
    var body = document.getElementById("readerBody");
    var title = document.getElementById("readerTitle");
    var subtitle = document.getElementById("readerBook");

    if (title) title.textContent = "نمونه‌ی مطالعه";
    if (subtitle) subtitle.textContent = book.title + " — " + book.author;
    if (body) {
      body.innerHTML =
        "<h3>" +
        escapeHTML(book.title) +
        "</h3>" +
        '<p class="reader-byline">' +
        escapeHTML(book.author) +
        " · " +
        escapeHTML(book.category) +
        "</p>" +
        book.sample
          .map(function (paragraph) {
            return "<p>" + escapeHTML(paragraph) + "</p>";
          })
          .join("");
    }

    applyReaderSettings();
    backdrop.hidden = false;
    document.body.classList.add("no-scroll");
    var closeButton = document.getElementById("readerClose");
    if (closeButton) closeButton.focus();
  }

  function closeReader() {
    var backdrop = document.getElementById("readerBackdrop");
    if (!backdrop || backdrop.hidden) return;
    backdrop.hidden = true;
    document.body.classList.remove("no-scroll");
    var opener = reader.opener;
    reader.opener = null;
    reader.bookId = null;
    if (opener && document.contains(opener) && typeof opener.focus === "function") {
      opener.focus();
    }
  }

  function handleReaderKeys(event) {
    var backdrop = document.getElementById("readerBackdrop");
    if (!backdrop || backdrop.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeReader();
      return;
    }

    if (event.key !== "Tab") return;
    var items = focusableIn(backdrop);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ---- عملیات مشترک ---- */

  function syncFavoriteButtons(bookId) {
    var isFavorite = Store.isFavorite(bookId);
    $all('[data-action="favorite"]').forEach(function (button) {
      if (button.getAttribute("data-id") !== bookId) return;
      var book = findBook(bookId);
      if (!book) return;
      button.setAttribute("aria-pressed", isFavorite ? "true" : "false");
      button.classList.toggle("is-active", isFavorite);
      var label = isFavorite
        ? "حذف «" + book.title + "» از علاقه‌مندی‌ها"
        : "افزودن «" + book.title + "» به علاقه‌مندی‌ها";
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);
      var glyph = button.querySelector(".fav-glyph") || button.querySelector('[aria-hidden="true"]');
      if (glyph) glyph.textContent = isFavorite ? "♥" : "♡";
      var text = button.querySelector("[data-fav-label]");
      if (text) text.textContent = isFavorite ? "در علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها";
    });
  }

  function toggleFavorite(bookId) {
    var book = findBook(bookId);
    if (!book) return;
    var added = Store.toggleFavorite(bookId);
    announce(added ? "«" + book.title + "» به علاقه‌مندی‌ها اضافه شد." : "«" + book.title + "» از علاقه‌مندی‌ها حذف شد.");
    syncFavoriteButtons(bookId);

    if (state.route.name === "library") {
      render();
      return;
    }
    if (state.route.name === "book") {
      var statusList = $all('.detail-meta .status');
      if (statusList.length) {
        var favStatus = statusList[statusList.length - 1];
        favStatus.textContent = added ? "در علاقه‌مندی‌ها" : "";
        favStatus.classList.toggle("status--fav", added);
      }
    }
  }

  function acquireBook(bookId) {
    var book = findBook(bookId);
    if (!book) return;

    if (Store.hasBook(book.id)) {
      announce("این کتاب از قبل در کتابخانه‌ی شماست.");
      return;
    }

    if (!Store.isLoggedIn()) {
      pendingAcquireId = book.id;
      announce("برای دریافت کتاب ابتدا وارد شوید.");
      Router.go("#/login?next=" + encodeURIComponent(Router.bookUrl(book.id)));
      return;
    }

    if (book.price > 0 && state.confirmingPurchase !== book.id) {
      state.confirmingPurchase = book.id;
      render();
      var confirmButton = $('[data-action="confirm-purchase"]');
      if (confirmButton) confirmButton.focus();
      return;
    }

    if (Store.addToLibrary(book.id)) {
      announce(
        book.price > 0
          ? "خرید نمایشی انجام شد و «" + book.title + "» به کتابخانه اضافه شد."
          : "«" + book.title + "» به کتابخانه اضافه شد."
      );
    } else {
      announce("این کتاب از قبل در کتابخانه‌ی شماست.");
    }
    state.confirmingPurchase = null;
    render();
  }

  function clearFilters() {
    if (state.route.name !== "books") {
      Router.go("#/books");
      return;
    }
    applyFilters({ category: "all", q: "", free: false, sort: "default" }, { focusSelector: "#listSearch" });
  }

  /* ---- رویدادها ---- */

  function handleClick(event) {
    var skipLink = event.target.closest ? event.target.closest(".skip-link") : null;
    if (skipLink) {
      /* لینک پرش نباید مسیر برنامه را تغییر دهد */
      event.preventDefault();
      var main = document.getElementById("mainContent");
      if (main) main.focus();
      return;
    }

    var actionTarget = event.target.closest("[data-action]");
    if (actionTarget) {
      var action = actionTarget.getAttribute("data-action");
      var bookId = actionTarget.getAttribute("data-id");

      if (action === "favorite" && bookId) {
        event.preventDefault();
        toggleFavorite(bookId);
        return;
      }
      if (action === "acquire" && bookId) {
        event.preventDefault();
        acquireBook(bookId);
        return;
      }
      if (action === "confirm-purchase" && bookId) {
        event.preventDefault();
        acquireBook(bookId);
        return;
      }
      if (action === "cancel-purchase") {
        event.preventDefault();
        state.confirmingPurchase = null;
        render();
        var acquireButton = $('[data-action="acquire"]');
        if (acquireButton) acquireButton.focus();
        return;
      }
      if (action === "sample" && bookId) {
        event.preventDefault();
        openReader(bookId, actionTarget);
        return;
      }
      if (action === "logout") {
        event.preventDefault();
        Store.logout();
        announce("از حساب نمایشی خارج شدید.");
        if (state.route.name === "login" || state.route.name === "library") render();
        return;
      }
      if (action === "clear-filters") {
        event.preventDefault();
        clearFilters();
        return;
      }
    }

    var shelfNav = event.target.closest("[data-shelf-nav]");
    if (shelfNav) {
      var key = shelfNav.getAttribute("data-shelf");
      var direction = shelfNav.getAttribute("data-shelf-nav") === "next" ? 1 : -1;
      scrollShelf(key, direction);
    }
  }

  function handleChange(event) {
    var target = event.target;
    if (
      target.id !== "categoryFilter" &&
      target.id !== "sortSelect" &&
      target.id !== "freeFilter"
    ) {
      return;
    }
    applyFilters(readFilterControls());
  }

  function handleHeaderSubmit(event) {
    event.preventDefault();
    var input = document.getElementById("headerSearch");
    var value = input ? input.value : "";

    if (state.route.name === "books") {
      var filters = readFilterControls();
      filters.q = value;
      applyFilters(filters, { focusSelector: "#listSearch" });
      return;
    }
    Router.go(Router.booksUrl({ q: value.trim() }));
  }

  /* ---- رندر ---- */

  function currentViewHTML() {
    var route = state.route;
    if (route.name === "home") return homeViewHTML();
    if (route.name === "books") return booksViewHTML(filtersFromQuery(route.query));
    if (route.name === "book") {
      var book = findBook(route.id);
      return book ? detailViewHTML(book) : notFoundViewHTML();
    }
    if (route.name === "library") return libraryViewHTML();
    if (route.name === "login") return loginViewHTML();
    return routeNotFoundViewHTML();
  }

  function documentTitle() {
    var route = state.route;
    if (route.name === "home") return "طاقچه — کتاب‌های خوب";
    if (route.name === "books") return "کتاب‌ها — طاقچه";
    if (route.name === "book") {
      var book = findBook(route.id);
      return book ? book.title + " — طاقچه" : "کتاب یافت نشد — طاقچه";
    }
    if (route.name === "library") return "کتابخانه‌ی من — طاقچه";
    if (route.name === "login") return "ورود نمایشی — طاقچه";
    return "صفحه پیدا نشد — طاقچه";
  }

  function render(options) {
    var settings = options || {};
    var previousHash = render.lastHash;
    state.route = Router.current();
    if (state.route.name !== "book") state.confirmingPurchase = null;

    runCleanup();

    var main = document.getElementById("mainContent");
    main.innerHTML = currentViewHTML();

    setNavState();
    updateLibraryBadge();
    renderAccountArea();
    document.title = documentTitle();

    if (state.route.name === "home") setupShelves();
    if (state.route.name === "books") syncSearchInputs(filtersFromQuery(state.route.query));

    var hash = window.location.hash || "#/";
    /* در بارگذاری اول فوکوس را جابه‌جا نمی‌کنیم تا ترتیب حرکت با صفحه‌کلید
       از ابتدای صفحه (لینک پرش) شروع شود. */
    var isFirstRender = previousHash === undefined;
    if (!settings.keepScroll && !isFirstRender && hash !== previousHash) {
      window.scrollTo({ top: 0, behavior: "auto" });
      if (main && typeof main.focus === "function") {
        try {
          main.focus({ preventScroll: true });
        } catch (error) {
          main.focus();
        }
      }
    }
    render.lastHash = hash;
  }

  /* ---- راه‌اندازی ---- */

  function init() {
    var year = document.getElementById("yearLabel");
    if (year) year.textContent = faDigits(new Date().getFullYear());

    Store.init();
    Store.subscribe(function () {
      renderAccountArea();
      updateLibraryBadge();
    });

    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("keydown", handleReaderKeys);
    document.addEventListener("error", handleImageError, true);

    var headerForm = document.getElementById("headerSearchForm");
    if (headerForm) headerForm.addEventListener("submit", handleHeaderSubmit);

    var headerSearch = document.getElementById("headerSearch");
    if (headerSearch) headerSearch.addEventListener("input", debouncedSearchInput);

    document.addEventListener("input", function (event) {
      var target = event.target;
      if (target && target.id === "listSearch") debouncedSearchInput(event);
      if (target && target.id === "loginName") setFieldError("loginName", "");
      if (target && target.id === "loginPhone") setFieldError("loginPhone", "");
    });

    document.addEventListener("submit", function (event) {
      if (event.target && event.target.id === "loginForm") handleLoginSubmit(event);
    });

    document.addEventListener("click", function (event) {
      if (event.target && event.target.id === "readerClose") {
        closeReader();
        return;
      }
      if (event.target && event.target.id === "readerBackdrop") {
        closeReader();
      }
      var themeButton = event.target.closest ? event.target.closest("#readerThemeToggle") : null;
      if (themeButton) {
        var settings = Store.getReader();
        Store.setReaderTheme(settings.theme === "dark" ? "light" : "dark");
        applyReaderSettings();
      }
      var sizeButton = event.target.closest ? event.target.closest("[data-reader-size]") : null;
      if (sizeButton) {
        Store.setReaderSize(sizeButton.getAttribute("data-reader-size"));
        applyReaderSettings();
        var active = document.querySelector("[data-reader-size][aria-pressed='true']");
        if (active) active.focus();
      }
    });

    Router.onChange(function () {
      render();
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
