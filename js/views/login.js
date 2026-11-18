/* js/views/login.js — ورود نمایشی: نام نمایشی و شماره‌ی موبایل، اعتبارسنجی
   درون‌خطی، پذیرش ارقام فارسی/عربی، و بازگشت به مسیر درخواست‌شده. */
"use strict";

window.App = window.App || {};

(function (App) {
  const utils = App.utils;
  const components = App.components;
  const router = App.router;
  const h = utils.h;

  function validateName(value) {
    const name = String(value || "").trim();
    if (!name) return "نام نمایشی را وارد کنید.";
    if (name.length > 40) return "نام نمایشی نباید بیشتر از ۴۰ نویسه باشد.";
    return "";
  }

  function validatePhone(value) {
    const digits = utils.normalizeDigits(value).replace(/[\s\u200c\-()]/g, "");
    if (!digits) return "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.";
    if (!/^09\d{9}$/.test(digits)) return "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.";
    return "";
  }

  function cleanPhone(value) {
    return utils.normalizeDigits(value).replace(/[\s\u200c\-()]/g, "");
  }

  function signedInCard(user) {
    return h(
      "div",
      { class: "auth-card" },
      h("h1", null, "شما وارد شده‌اید"),
      h(
        "p",
        { class: "auth-note" },
        "با نام نمایشی «" + user.name + "» وارد شده‌اید. این حساب فقط در همین مرورگر ذخیره می‌شود."
      ),
      h(
        "div",
        { class: "form-actions" },
        h("a", { class: "btn btn-primary", href: "#/library" }, "کتابخانه‌ی من"),
        h("button", { class: "btn btn-ghost", type: "button", "data-action": "logout" }, "خروج")
      )
    );
  }

  function render(ctx) {
    const currentUser = App.store.getUser();
    const page = h("section", { class: "page container" });

    if (currentUser) {
      page.appendChild(signedInCard(currentUser));
      return page;
    }

    const nameInput = h("input", {
      id: "loginName",
      name: "name",
      type: "text",
      autocomplete: "nickname",
      maxlength: "40",
      required: true,
      "aria-describedby": "loginNameError"
    });

    const phoneInput = h("input", {
      id: "loginPhone",
      name: "phone",
      type: "tel",
      inputmode: "numeric",
      autocomplete: "tel",
      dir: "ltr",
      required: true,
      placeholder: "۰۹xxxxxxxxx",
      "aria-describedby": "loginPhoneError"
    });

    const nameError = h("p", { class: "field-error", id: "loginNameError", role: "alert", hidden: true });
    const phoneError = h("p", { class: "field-error", id: "loginPhoneError", role: "alert", hidden: true });

    function setFieldError(input, errorElement, message) {
      if (message) {
        errorElement.textContent = message;
        errorElement.hidden = false;
        input.setAttribute("aria-invalid", "true");
      } else {
        errorElement.textContent = "";
        errorElement.hidden = true;
        input.removeAttribute("aria-invalid");
      }
    }

    function handleSubmit(event) {
      event.preventDefault();

      const nameMessage = validateName(nameInput.value);
      const phoneMessage = validatePhone(phoneInput.value);
      setFieldError(nameInput, nameError, nameMessage);
      setFieldError(phoneInput, phoneError, phoneMessage);

      if (nameMessage) {
        nameInput.focus();
        return;
      }
      if (phoneMessage) {
        phoneInput.focus();
        return;
      }

      const user = App.store.login(nameInput.value, cleanPhone(phoneInput.value));
      if (!user) {
        setFieldError(phoneInput, phoneError, "شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.");
        phoneInput.focus();
        return;
      }

      components.toast("خوش آمدید " + user.name + "!");

      const next = router.sanitizeNext(ctx.query.next);
      const pendingBook = App.pendingAcquire ? utils.getBookById(App.pendingAcquire.id) : null;

      if (next) {
        router.go(next);
      } else if (pendingBook) {
        router.go(router.bookUrl(pendingBook.id));
      } else {
        router.go("#/");
      }
    }

    nameInput.addEventListener("blur", function () {
      setFieldError(nameInput, nameError, validateName(nameInput.value));
    });
    phoneInput.addEventListener("blur", function () {
      setFieldError(phoneInput, phoneError, validatePhone(phoneInput.value));
    });

    const form = h(
      "form",
      { novalidate: true, on: { submit: handleSubmit } },
      h(
        "div",
        { class: "field" },
        h("label", { for: "loginName" }, "نام نمایشی"),
        nameInput,
        nameError
      ),
      h(
        "div",
        { class: "field" },
        h("label", { for: "loginPhone" }, "شماره‌ی موبایل"),
        phoneInput,
        h("p", { class: "field-hint" }, "ارقام فارسی، عربی یا لاتین پذیرفته می‌شود. لطفاً شماره‌ی واقعی وارد نکنید."),
        phoneError
      ),
      h(
        "div",
        { class: "form-actions" },
        h("button", { class: "btn btn-primary", type: "submit" }, "ورود"),
        h("a", { class: "btn btn-ghost", href: "#/" }, "انصراف")
      )
    );

    const card = h(
      "div",
      { class: "auth-card" },
      h("h1", null, "ورود نمایشی"),
      h(
        "p",
        { class: "auth-note" },
        "ورود فقط نمایشی و محلی است: هیچ رمز عبوری خواسته نمی‌شود و اطلاعات فقط در همین مرورگر می‌ماند."
      ),
      form
    );

    page.appendChild(card);
    return page;
  }

  App.views = App.views || {};
  App.views.login = {
    title: function () {
      return "ورود نمایشی";
    },
    render: render
  };
})(window.App);
