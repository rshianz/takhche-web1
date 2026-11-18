/* tools/check-data.js — ابزار توسعه: خودآزمون داده و جلدها.
   اجرا: node tools/check-data.js   (خروجی صفر = همه‌ی شرط‌ها برقرار است) */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const MIN_SAMPLE_WORDS = 40;
const MAX_SAMPLE_WORDS = 90;

function loadData() {
  const code = fs.readFileSync(path.join(ROOT, "js", "books.js"), "utf8");
  const sandbox = { window: {}, console: { error: () => {} } };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: "js/books.js" });
  return {
    books: sandbox.window.BOOKS || [],
    categories: sandbox.window.CATEGORIES || [],
    banners: sandbox.window.BANNERS || []
  };
}

function main() {
  const { books, categories, banners } = loadData();
  const problems = [];
  const warnings = [];
  const categoryIds = categories.map((category) => category.id);
  const ids = new Set();

  if (books.length < 12) problems.push("تعداد کتاب‌ها کمتر از ۱۲ است: " + books.length);
  if (categories.length < 3) problems.push("تعداد دسته‌ها کمتر از ۳ است.");
  if (banners.length < 3 || banners.length > 4) {
    problems.push("تعداد اسلایدهای بنر باید ۳ یا ۴ باشد: " + banners.length);
  }

  const perCategory = {};
  let freeCount = 0;
  let sampleCount = 0;
  let multiParagraphSamples = 0;

  books.forEach((book) => {
    if (ids.has(book.id)) problems.push("شناسه‌ی تکراری: " + book.id);
    ids.add(book.id);

    if (categoryIds.indexOf(book.category) === -1) {
      problems.push(book.id + ": دسته‌ی نامعتبر «" + book.category + "»");
    }
    perCategory[book.category] = (perCategory[book.category] || 0) + 1;

    if (typeof book.price !== "number") problems.push(book.id + ": قیمت عدد نیست.");
    if (typeof book.rating !== "number" || book.rating < 0 || book.rating > 5) {
      problems.push(book.id + ": امتیاز بیرون از بازه‌ی ۰ تا ۵ است.");
    }
    if (!book.cover) problems.push(book.id + ": مسیر جلد ندارد.");
    else if (!fs.existsSync(path.join(ROOT, book.cover))) {
      problems.push(book.id + ": فایل جلد پیدا نشد: " + book.cover);
    }
    if (!book.description || book.description.length < 40) {
      problems.push(book.id + ": توضیحات کوتاه یا خالی است.");
    }

    if (book.price === 0) freeCount += 1;

    if (book.sample) {
      sampleCount += 1;
      if (book.sample.length >= 3) multiParagraphSamples += 1;
      book.sample.forEach((paragraph, index) => {
        const words = paragraph.trim().split(/\s+/).length;
        if (words < MIN_SAMPLE_WORDS || words > MAX_SAMPLE_WORDS) {
          warnings.push(
            book.id + " بند " + (index + 1) + ": " + words + " کلمه (بازه‌ی مورد انتظار ۴۰ تا ۹۰)"
          );
        }
      });
    }
  });

  categories.forEach((category) => {
    const count = perCategory[category.id] || 0;
    if (count < 4) problems.push("دسته‌ی " + category.name + " کمتر از ۴ کتاب دارد: " + count);
  });

  if (freeCount < 3) problems.push("کتاب‌های رایگان کمتر از ۳ است.");
  if (sampleCount < 3) problems.push("کتاب‌های دارای نمونه کمتر از ۳ است.");
  if (multiParagraphSamples < 3) problems.push("نمونه‌های چندبندی کمتر از ۳ است.");

  console.log("کتاب‌ها: " + books.length + " | دسته‌ها: " + categories.length);
  console.log("رایگان: " + freeCount + " | دارای نمونه: " + sampleCount);
  if (warnings.length) {
    console.log("\nهشدارها:");
    warnings.forEach((warning) => console.log(" - " + warning));
  }
  if (problems.length) {
    console.log("\nخطاها:");
    problems.forEach((problem) => console.log(" - " + problem));
    process.exitCode = 1;
    return;
  }
  console.log("\nهمه‌ی شرط‌های داده برقرار است.");
}

main();
