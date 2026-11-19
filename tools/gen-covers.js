/* tools/gen-covers.js — ابزار پشتیبان: جلدهای SVG را از داده‌ی js/books.js می‌سازد.
   اجرا: node tools/gen-covers.js   (خروجی: assets/covers/bXX.svg)

   توجه: جلدهای نسخه‌ی نهایی فایل‌های JPG برش‌خورده از تصویر ارائه‌شده هستند
   (assets/covers/bXX.jpg) و مسیرها در js/books.js به همان‌ها اشاره می‌کند.
   این ابزار فقط برای وقتی است که تصویر جلدی در دسترس نباشد؛ در آن حالت
   باید مسیرهای cover در js/books.js هم به .svg برگردند.

   این ابزار بخشی از برنامه نیست و برای اجرای سایت لازم نیست. */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const OUT_DIR = path.join(ROOT, "assets", "covers");
const MAX_CHARS = 15;

const PALETTES = {
  novel: { from: "#2f7d66", to: "#12332a", accent: "#d6f0e4", ink: "#f7fffb" },
  psychology: { from: "#5a63b8", to: "#232a5c", accent: "#d9dcfb", ink: "#f8f8ff" },
  tech: { from: "#2a63a8", to: "#112b4d", accent: "#d3e6fb", ink: "#f6fbff" },
  history: { from: "#9a642f", to: "#3d2410", accent: "#f4dfc2", ink: "#fff9f1" },
  kids: { from: "#dc7440", to: "#7d2f13", accent: "#ffe3c9", ink: "#fff7f0" }
};

function loadData() {
  const code = fs.readFileSync(path.join(ROOT, "js", "books.js"), "utf8");
  const sandbox = { window: {}, console: console };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: "js/books.js" });
  return { books: sandbox.window.BOOKS, categories: sandbox.window.CATEGORIES };
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapTitle(title, maxChars) {
  const words = title.split(/\s+/);
  const lines = [];
  let current = "";

  words.forEach((word) => {
    const candidate = current ? current + " " + word : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);

  if (lines.length > 3) {
    const kept = lines.slice(0, 3);
    kept[2] = kept[2].replace(/[\s،.,]+$/, "") + "…";
    return kept;
  }
  return lines;
}

function pattern(index, accent) {
  const mode = index % 4;
  if (mode === 0) {
    return (
      '<g opacity="0.16" fill="none" stroke="' +
      accent +
      '" stroke-width="2">' +
      '<circle cx="60" cy="520" r="70"/><circle cx="60" cy="520" r="110"/>' +
      '<circle cx="60" cy="520" r="150"/></g>'
    );
  }
  if (mode === 1) {
    const lines = [];
    for (let i = 0; i < 7; i += 1) {
      const offset = i * 46;
      lines.push(
        '<line x1="' +
          (300 + offset) +
          '" y1="0" x2="' +
          (170 + offset) +
          '" y2="600" stroke="' +
          accent +
          '" stroke-width="1.5"/>'
      );
    }
    return '<g opacity="0.14">' + lines.join("") + "</g>";
  }
  if (mode === 2) {
    const dots = [];
    for (let row = 0; row < 6; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        dots.push(
          '<circle cx="' + (46 + col * 26) + '" cy="' + (330 + row * 26) + '" r="2.4"/>'
        );
      }
    }
    return '<g opacity="0.2" fill="' + accent + '">' + dots.join("") + "</g>";
  }
  return (
    '<g opacity="0.15" fill="none" stroke="' +
    accent +
    '" stroke-width="2" stroke-linecap="round">' +
    '<path d="M20 470c60-70 120-70 180 0s120 70 180 0"/>' +
    '<path d="M20 510c60-70 120-70 180 0s120 70 180 0"/>' +
    '<path d="M20 550c60-70 120-70 180 0s120 70 180 0"/></g>'
  );
}

function buildCover(book, index, categoryName) {
  const palette = PALETTES[book.category] || PALETTES.novel;
  const gradientId = "grad-" + book.id;
  const lines = wrapTitle(book.title, MAX_CHARS);
  const longest = lines.reduce((max, line) => Math.max(max, line.length), 0);
  const fontSize = longest > 12 ? 27 : longest > 9 ? 31 : 35;
  const lineHeight = Math.round(fontSize * 1.45);
  const startY = 300 - ((lines.length - 1) * lineHeight) / 2;

  const titleLines = lines
    .map((line, lineIndex) => {
      return (
        '<text x="200" y="' +
        Math.round(startY + lineIndex * lineHeight) +
        '" font-size="' +
        fontSize +
        '" fill="' +
        palette.ink +
        '" font-weight="bold">' +
        escapeXml(line) +
        "</text>"
      );
    })
    .join("");

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600" ' +
    'role="img" direction="rtl" aria-label="جلد کتاب ' +
    escapeXml(book.title) +
    ' نوشته ' +
    escapeXml(book.author) +
    '">\n' +
    "  <defs>\n" +
    '    <linearGradient id="' +
    gradientId +
    '" x1="0" y1="0" x2="1" y2="1">\n' +
    '      <stop offset="0" stop-color="' +
    palette.from +
    '"/>\n' +
    '      <stop offset="1" stop-color="' +
    palette.to +
    '"/>\n' +
    "    </linearGradient>\n" +
    "  </defs>\n" +
    '  <rect width="400" height="600" fill="url(#' +
    gradientId +
    ')"/>\n' +
    "  " +
    pattern(index, palette.accent) +
    "\n" +
    '  <rect x="16" y="16" width="368" height="568" rx="10" fill="none" stroke="' +
    palette.accent +
    '" stroke-opacity="0.45" stroke-width="2"/>\n' +
    '  <g text-anchor="middle" direction="rtl" font-family="Tahoma, \'Segoe UI\', sans-serif">\n' +
    '    <text x="200" y="72" font-size="17" fill="' +
    palette.accent +
    '" opacity="0.9">' +
    escapeXml(categoryName) +
    "</text>\n" +
    titleLines +
    '\n    <rect x="150" y="395" width="100" height="3" rx="1.5" fill="' +
    palette.accent +
    '" opacity="0.6"/>\n' +
    '    <text x="200" y="452" font-size="20" fill="' +
    palette.accent +
    '">' +
    escapeXml(book.author) +
    "</text>\n" +
    "  </g>\n" +
    '  <text x="200" y="556" font-size="13" fill="' +
    palette.accent +
    '" opacity="0.65" text-anchor="middle" direction="rtl" font-family="Tahoma, sans-serif">قفسه</text>\n' +
    "</svg>\n"
  );
}

function main() {
  const data = loadData();
  const names = {};
  data.categories.forEach((category) => {
    names[category.id] = category.name;
  });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  data.books.forEach((book, index) => {
    const svg = buildCover(book, index, names[book.category] || "");
    const fileName = path.basename(book.cover);
    fs.writeFileSync(path.join(OUT_DIR, fileName), svg, "utf8");
  });
  console.log("ساخته شد: " + data.books.length + " جلد در assets/covers");
}

main();
