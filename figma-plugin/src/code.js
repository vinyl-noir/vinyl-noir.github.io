/* VINYL NOIR — Figma design generator
   Запускается в Figma Desktop / браузере через Development Plugin.
   Создаёт отдельную страницу с шестью макетами и дизайн-системой. */

const IMAGES = __IMAGES__;

const C = {
  ink: "#0A0A0A",
  paper: "#F4F4F4",
  white: "#FFFFFF",
  grey: "#6F6F6F",
  greyLight: "#A9A9A9",
  line: "#D6D6D6",
  lineDark: "#333333"
};

const W = 1440;
const M = 64;
const CW = W - M * 2;

let FONT = null;
let PHOTOS = true;
const imageCache = {};

figma.showUI(__html__, { width: 380, height: 560 });

if (figma.command === "create") {
  createAll();
}

figma.ui.onmessage = async (msg) => {
  if (!msg) return;
  if (msg.type === "close") {
    figma.closePlugin();
    return;
  }
  if (msg.type === "create") {
    PHOTOS = msg.photos !== false;
    await createAll();
  }
};

/* ---------- helpers ---------- */

function rgb(hex) {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16) / 255,
    g: parseInt(h.slice(2, 4), 16) / 255,
    b: parseInt(h.slice(4, 6), 16) / 255
  };
}

function solid(hex) {
  return { type: "SOLID", color: rgb(hex) };
}

function status(text) {
  try {
    figma.ui.postMessage({ type: "status", text: text });
  } catch (e) {}
}

function fail(error) {
  try {
    figma.ui.postMessage({ type: "error", text: String(error && error.message ? error.message : error) });
  } catch (e) {}
  figma.notify("VINYL NOIR: " + (error && error.message ? error.message : error), { error: true });
}

async function loadFirst(list) {
  for (const item of list) {
    try {
      const font = { family: item[0], style: item[1] };
      await figma.loadFontAsync(font);
      return font;
    } catch (e) {}
  }
  throw new Error("Не удалось загрузить шрифты");
}

async function loadFonts() {
  status("Загружаем шрифты…");
  const display = await loadFirst([
    ["Prata", "Regular"],
    ["Playfair Display", "Regular"],
    ["Cormorant Garamond", "Regular"],
    ["Georgia", "Regular"],
    ["Inter", "Regular"]
  ]);
  const body = await loadFirst([
    ["Inter", "Regular"],
    ["Inter", "Medium"]
  ]);
  const medium = await loadFirst([
    ["Inter", "Medium"],
    ["Inter", "Semi Bold"],
    ["Inter", "Regular"]
  ]);
  const mono = await loadFirst([
    ["IBM Plex Mono", "Regular"],
    ["Roboto Mono", "Regular"],
    ["Space Mono", "Regular"],
    ["Inter", "Regular"]
  ]);
  return { display: display, body: body, medium: medium, mono: mono };
}

async function setPage(page) {
  if (typeof figma.setCurrentPageAsync === "function") {
    await figma.setCurrentPageAsync(page);
  } else {
    figma.currentPage = page;
  }
}

function addFrame(parent, name, x, y, w, h, bg, clips) {
  const f = figma.createFrame();
  f.name = name;
  f.x = x;
  f.y = y;
  f.resize(w, h);
  f.fills = bg ? [solid(bg)] : [];
  f.clipsContent = clips !== false;
  parent.appendChild(f);
  return f;
}

function addRect(parent, x, y, w, h, fill, opts) {
  opts = opts || {};
  const r = figma.createRectangle();
  r.name = opts.name || "Rectangle";
  r.x = x;
  r.y = y;
  r.resize(Math.max(1, w), Math.max(1, h));
  r.fills = fill ? [solid(fill)] : [];
  if (opts.stroke) {
    r.strokes = [solid(opts.stroke)];
    r.strokeWeight = opts.strokeWeight || 1;
    r.strokeAlign = "INSIDE";
  }
  if (opts.radius) r.cornerRadius = opts.radius;
  if (opts.opacity != null) r.opacity = opts.opacity;
  parent.appendChild(r);
  return r;
}

function addLine(parent, x, y, w, color, opacity) {
  return addRect(parent, x, y, w, 1, color || C.line, { opacity: opacity == null ? 1 : opacity });
}

function addText(parent, str, x, y, w, opts) {
  opts = opts || {};
  const t = figma.createText();
  t.name = opts.name || (str.length > 44 ? str.slice(0, 44) + "…" : str);
  t.fontName = opts.font || FONT.body;
  t.fontSize = opts.size || 14;
  t.characters = str;
  t.lineHeight = { unit: "PERCENT", value: opts.lh || 140 };
  t.letterSpacing = { unit: "PIXELS", value: opts.ls || 0 };
  t.textAlignHorizontal = opts.align || "LEFT";
  t.textAutoResize = "HEIGHT";
  t.resize(Math.max(1, w), 10);
  if (opts.upper) t.textCase = "UPPER";
  t.fills = opts.fill === null ? [] : [solid(opts.fill || C.ink)];
  if (opts.stroke) {
    t.strokes = [solid(opts.stroke)];
    t.strokeWeight = opts.strokeWeight || 1;
  }
  if (opts.opacity != null) t.opacity = opts.opacity;
  t.x = x;
  t.y = y;
  parent.appendChild(t);
  return t;
}

function addImage(parent, key, x, y, w, h, opts) {
  opts = opts || {};
  const r = figma.createRectangle();
  r.name = "Photo / " + key;
  r.x = x;
  r.y = y;
  r.resize(w, h);
  if (PHOTOS && IMAGES[key]) {
    if (!imageCache[key]) {
      imageCache[key] = figma.createImage(figma.base64Decode(IMAGES[key]));
    }
    r.fills = [{ type: "IMAGE", imageHash: imageCache[key].hash, scaleMode: "FILL" }];
  } else {
    r.fills = [solid("#E1E1E1")];
  }
  if (opts.stroke) {
    r.strokes = [solid(opts.stroke)];
    r.strokeWeight = opts.strokeWeight || 1;
    r.strokeAlign = "INSIDE";
  }
  parent.appendChild(r);
  if (!PHOTOS) {
    addText(parent, "PHOTO / " + key.replace(".jpg", "").toUpperCase(), x + 14, y + 14, Math.max(40, w - 28), {
      font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2
    });
  }
  return r;
}

function addButton(parent, x, y, w, label, opts) {
  opts = opts || {};
  const dark = opts.dark !== false;
  const h = opts.h || 54;
  addRect(parent, x, y, w, h, dark ? C.ink : C.paper, {
    stroke: dark ? null : C.ink,
    name: "Button / " + label
  });
  addText(parent, label, x + 16, y + Math.round(h / 2 - 7), w - 32, {
    font: FONT.mono,
    size: 9,
    fill: dark ? C.white : C.ink,
    upper: true,
    ls: 1.5,
    align: opts.align || "CENTER",
    lh: 120
  });
}

function addTag(parent, x, y, label, opts) {
  opts = opts || {};
  const w = opts.w || 78;
  const h = opts.h || 22;
  addRect(parent, x, y, w, h, opts.fill || C.white, { stroke: opts.stroke || null });
  addText(parent, label, x + 4, y + Math.round(h / 2 - 5), w - 8, {
    font: FONT.mono, size: 7, fill: opts.color || C.ink, upper: true, ls: 1.1, align: "CENTER"
  });
}

function addHeader(parent, dark) {
  addRect(parent, 0, 0, W, 78, dark ? C.ink : C.paper, { name: "Header background" });
  addText(parent, "КОЛЛЕКЦИЯ      ПОСТУПЛЕНИЯ      О МАГАЗИНЕ      СЕРВИС", M, 34, 620, {
    font: FONT.mono, size: 8.5, fill: dark ? C.white : C.ink, upper: true, ls: 1.1
  });
  addText(parent, "VINYL NOIR", W / 2 - 200, 20, 400, {
    font: FONT.display, size: 22, fill: dark ? C.white : C.ink, align: "CENTER"
  });
  addText(parent, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", W / 2 - 200, 47, 400, {
    font: FONT.mono, size: 6.5, fill: dark ? C.greyLight : C.grey, upper: true, ls: 2.4, align: "CENTER"
  });
  addText(parent, "ПОИСК          КОРЗИНА (0)", W - M - 280, 34, 280, {
    font: FONT.mono, size: 8.5, fill: dark ? C.white : C.ink, upper: true, ls: 1.1, align: "RIGHT"
  });
  addLine(parent, 0, 77, W, dark ? C.lineDark : C.line);
}

function addTicker(parent) {
  addRect(parent, 0, 0, W, 36, C.ink);
  addText(parent, "FIRST PRESS   ✦   MONO   ✦   180 GRAM   ✦   LIMITED   ✦   COLLECTOR’S GRADE   ✦   HAND CHECKED   ✦   MOSCOW   ✦   SINCE 2014   ✦   FIRST PRESS   ✦   MONO   ✦   180 GRAM   ✦   LIMITED", 0, 12, W, {
    font: FONT.mono, size: 8, fill: C.white, upper: true, ls: 1.6, align: "CENTER"
  });
}

function addSectionHead(parent, x, y, w, eyebrow, title, right, opts) {
  opts = opts || {};
  addText(parent, eyebrow, x, y, w * 0.6, {
    font: FONT.mono, size: 9, fill: C.grey, upper: true, ls: 1.5
  });
  addText(parent, title, x, y + (opts.titleOffset || 26), w, {
    font: FONT.display, size: opts.size || 56, fill: opts.dark ? C.white : C.ink, lh: 102, ls: -1.4
  });
  if (right) {
    addText(parent, right, x + w - 340, y + 8, 340, {
      font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.1, align: "RIGHT", lh: 170
    });
  }
  addLine(parent, x, y + (opts.lineOffset || 104), w, opts.dark ? C.lineDark : C.line);
}

/* ---------- product card ---------- */

function addProductCard(parent, x, y, w, item, opts) {
  opts = opts || {};
  const mobile = !!opts.mobile;
  const imgH = Math.round(w * 1.25);
  addImage(parent, item.img, x, y, w, imgH);
  addTag(parent, x + 10, y + 10, item.badge, { w: mobile ? 54 : 70, h: mobile ? 18 : 22 });
  addText(parent, item.no, x + w - (mobile ? 54 : 62), y + imgH - 22, mobile ? 44 : 52, {
    font: FONT.mono, size: 8, fill: C.white, ls: 0.8, align: "RIGHT"
  });

  addText(parent, item.artist, x, y + imgH + 13, w, {
    font: FONT.mono, size: mobile ? 7 : 8.5, fill: C.grey, upper: true, ls: 1
  });
  addText(parent, item.title, x, y + imgH + (mobile ? 26 : 30), w - (mobile ? 0 : 44), {
    font: FONT.display, size: mobile ? 16 : 22, fill: C.ink, lh: 110, ls: -0.4
  });
  addText(parent, item.meta, x, y + imgH + (mobile ? 72 : 62), w, {
    font: FONT.mono, size: mobile ? 6.5 : 7.5, fill: C.grey, upper: true, ls: 0.7, lh: 150
  });
  addText(parent, item.price, x + w - (mobile ? 60 : 90), y + imgH + 12, mobile ? 60 : 90, {
    font: FONT.mono, size: mobile ? 8 : 9, fill: C.ink, align: "RIGHT", ls: 0.3
  });
  addRect(parent, x + w - (mobile ? 28 : 32), y + imgH + (mobile ? 50 : 40), mobile ? 28 : 32, mobile ? 28 : 32, null, {
    stroke: C.line
  });
  addText(parent, "+", x + w - (mobile ? 28 : 32), y + imgH + (mobile ? 55 : 46), mobile ? 28 : 32, {
    font: FONT.body, size: mobile ? 14 : 16, fill: C.ink, align: "CENTER"
  });
}

/* ---------- header / footer for desktop ---------- */

function addDesktopFooter(parent, opts) {
  opts = opts || {};
  const h = opts.h || 760;
  addRect(parent, 0, 0, W, h, C.ink);

  if (opts.compact) {
    addText(parent, "VINYL NOIR", M, 34, 400, { font: FONT.display, size: 24, fill: C.white });
    addText(parent, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", M, 66, 400, {
      font: FONT.mono, size: 6.5, fill: C.greyLight, upper: true, ls: 2.2
    });
    addText(parent, "КОЛЛЕКЦИЯ       ПОСТУПЛЕНИЯ       О МАГАЗИНЕ", 560, 44, 400, {
      font: FONT.mono, size: 8, fill: C.white, upper: true, ls: 1
    });
    addText(parent, "+7 (495) 120-33-45\narchive@vinylnoir.ru", W - M - 320, 38, 320, {
      font: FONT.body, size: 11, fill: C.white, lh: 170, align: "RIGHT"
    });
    addLine(parent, M, 100, CW, C.lineDark);
    addText(parent, "© 2026 VINYL NOIR · ВСЕ ПРАВА ЗАЩИЩЕНЫ", M, 116, 600, {
      font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1
    });
    addText(parent, "СДЕЛАНО В МОСКВЕ", W - M - 260, 116, 260, {
      font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1, align: "RIGHT"
    });
    addText(parent, "VINYL NOIR", M, 146, CW, {
      font: FONT.display, size: 118, fill: C.white, align: "CENTER", ls: -4
    });
    return;
  }

  if (!opts.compact) {
    addText(parent, "Раз в месяц — письмо\nо редких находках.", M, 58, 700, {
      font: FONT.display, size: 46, fill: C.white, lh: 106, ls: -1.2
    });
    addText(parent, "Без скидочных рассылок и «горящих предложений». Только новые лоты из архива, истории о записях и даты прослушиваний.", W - M - 500, 72, 500, {
      font: FONT.body, size: 13, fill: "#A9A9A9", lh: 165
    });
    addLine(parent, W - M - 500, 150, 500, C.lineDark);
    addText(parent, "ВАШ E-MAIL", W - M - 500, 166, 300, {
      font: FONT.mono, size: 7.5, fill: C.greyLight, upper: true, ls: 1.4
    });
    addText(parent, "ПОДПИСАТЬСЯ →", W - M - 170, 166, 170, {
      font: FONT.mono, size: 8, fill: C.white, upper: true, ls: 1.2, align: "RIGHT"
    });
    addLine(parent, M, 245, CW, C.lineDark);
  }

  const top = opts.compact ? 50 : 290;
  addText(parent, "VINYL NOIR", M, top, 400, {
    font: FONT.display, size: 24, fill: C.white
  });
  addText(parent, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", M, top + 32, 400, {
    font: FONT.mono, size: 6.5, fill: C.greyLight, upper: true, ls: 2.2
  });
  addText(parent, "Магазин коллекционных пластинок\nи комната прослушивания.\nПервопрессы, редкие тиражи,\nархивы частных коллекций.", M, top + 62, 300, {
    font: FONT.body, size: 12, fill: "#A9A9A9", lh: 170
  });

  const colY = top + 4;
  addText(parent, "НАВИГАЦИЯ", 560, colY, 220, { font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1.3 });
  addText(parent, "Коллекция\nПоступления\nО магазине\nКомната прослушивания", 560, colY + 26, 220, {
    font: FONT.body, size: 12, fill: C.white, lh: 190
  });
  addText(parent, "СЕРВИС", 860, colY, 220, { font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1.3 });
  addText(parent, "Доставка\nГрейдинг\nПодбор под коллекцию\nПодарочные сертификаты", 860, colY + 26, 220, {
    font: FONT.body, size: 12, fill: C.white, lh: 190
  });
  addText(parent, "КОНТАКТЫ", 1160, colY, 220, { font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1.3 });
  addText(parent, "+7 (495) 120-33-45\narchive@vinylnoir.ru\nСтолярный пер., 3, стр. 2\nВт–Сб 12:00–21:00 · по записи", 1160, colY + 26, 230, {
    font: FONT.body, size: 12, fill: C.white, lh: 190
  });

  addLine(parent, M, h - 218, CW, C.lineDark);
  addText(parent, "© 2026 VINYL NOIR · ВСЕ ПРАВА ЗАЩИЩЕНЫ", M, h - 198, 500, {
    font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1.1
  });
  addText(parent, "ФОТОГРАФИИ: PEXELS · ДЕМОНСТРАЦИОННЫЙ ПРОЕКТ", 620, h - 198, 460, {
    font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 0.8, align: "CENTER"
  });
  addText(parent, "СДЕЛАНО В МОСКВЕ", W - M - 260, h - 198, 260, {
    font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1.1, align: "RIGHT"
  });

  addText(parent, "VINYL NOIR", M, h - 130, CW, {
    font: FONT.display, size: 132, fill: C.white, align: "CENTER", ls: -5
  });
}

/* ---------- cover ---------- */

function buildCover(page, x, y) {
  const f = addFrame(page, "00 / COVER", x, y, 1600, 1000, C.ink);
  addText(f, "VINYL NOIR", 64, 80, 900, {
    font: FONT.display, size: 148, fill: C.white, ls: -4
  });
  addText(f, "DESIGN SYSTEM / 2026", 64, 262, 500, {
    font: FONT.mono, size: 10, fill: C.greyLight, upper: true, ls: 2.4
  });
  addText(f, "Коллекционные пластинки.\nСтрого чёрно-белый.", 64, 330, 720, {
    font: FONT.display, size: 38, fill: C.white, lh: 116, ls: -1
  });
  addText(f, "Магазин, каталог, карточка лота,\nкорзина и мобильная версия.", 64, 470, 520, {
    font: FONT.body, size: 14, fill: "#9A9A9A", lh: 170
  });

  addImage(f, "hero.jpg", 950, 0, 650, 1000);
  addRect(f, 950, 0, 650, 1000, C.ink, { opacity: 0.12 });
  addRect(f, 986, 38, 110, 30, C.white);
  addText(f, "LOT 001", 996, 47, 90, { font: FONT.mono, size: 8, fill: C.ink, upper: true, ls: 1.2 });
  addText(f, "SILENCE / 33⅓", 986, 936, 300, { font: FONT.mono, size: 8, fill: C.white, upper: true, ls: 1.4 });
  addText(f, "VINYL NOIR\nARCHIVE", 1300, 910, 240, { font: FONT.mono, size: 8, fill: C.white, upper: true, ls: 1.4, align: "RIGHT" });

  addLine(f, 64, 690, 760, C.lineDark);
  addText(f, "01 / 06", 64, 716, 200, { font: FONT.mono, size: 9, fill: C.greyLight, upper: true, ls: 1.5 });
  addText(f, "HOME · CATALOG · PRODUCT · MOBILE · UI KIT", 64, 740, 800, {
    font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2
  });

  const swatches = [C.ink, C.paper, C.white, C.grey];
  swatches.forEach(function (color, i) {
    const sx = 64 + i * 72;
    addRect(f, sx, 850, 56, 56, color, { stroke: C.lineDark });
    addText(f, [ "INK", "PAPER", "WHITE", "GREY" ][i], sx, 916, 70, {
      font: FONT.mono, size: 6.5, fill: C.greyLight, upper: true, ls: 1.1
    });
  });
  addText(f, "VINYLNOIR.RU", 64, 950, 400, { font: FONT.mono, size: 8, fill: C.greyLight, upper: true, ls: 1.8 });
  return f;
}

/* ---------- design system ---------- */

function buildDesignSystem(page, x, y) {
  const f = addFrame(page, "01 / UI KIT", x, y, 1440, 1800, C.paper);
  addText(f, "Дизайн-система", M, 64, 900, {
    font: FONT.display, size: 64, fill: C.ink, ls: -2
  });
  addText(f, "VINYL NOIR · 2026 · строго чёрно-белый", M, 146, 600, {
    font: FONT.mono, size: 9, fill: C.grey, upper: true, ls: 1.5
  });
  addLine(f, M, 190, CW, C.line);

  /* logo */
  addText(f, "ЛОГОТИП / WORDMARK", M, 230, 400, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.4 });
  addText(f, "VINYL NOIR", M, 260, 700, { font: FONT.display, size: 72, fill: C.ink, ls: -2.5 });
  addText(f, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", M, 348, 500, {
    font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 2.4
  });
  addText(f, "Знак строится на типографике: Prata для\nназваний и лотов, Inter для текста,\nIBM Plex Mono для служебных подписей.", M, 390, 560, {
    font: FONT.body, size: 13, fill: C.grey, lh: 170
  });

  /* palette */
  addText(f, "ПАЛИТРА / 5 ТОНОВ", M, 500, 400, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.4 });
  const palette = [
    ["INK", C.ink, "10 10 10"],
    ["PAPER", C.paper, "F4F4F4"],
    ["WHITE", C.white, "FFFFFF"],
    ["GREY", C.grey, "6F6F6F"],
    ["LINE", C.line, "D6D6D6"]
  ];
  palette.forEach(function (p, i) {
    const px = M + i * 156;
    addRect(f, px, 536, 132, 92, p[1], { stroke: C.line });
    addText(f, p[0], px, 642, 132, { font: FONT.mono, size: 8, fill: C.ink, upper: true, ls: 1.2 });
    addText(f, "#" + p[2], px, 660, 132, { font: FONT.mono, size: 7, fill: C.grey, ls: 0.6 });
  });

  /* typography */
  addLine(f, M, 716, CW, C.line);
  addText(f, "ТИПОГРАФИКА", M, 746, 400, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.4 });
  addText(f, "Aa", M, 776, 160, { font: FONT.display, size: 96, fill: C.ink, ls: -3 });
  addText(f, "Prata / Regular\nЗаголовки, названия лотов", M + 190, 790, 300, {
    font: FONT.mono, size: 9, fill: C.ink, lh: 160, ls: 0.2
  });
  addText(f, "Aa", M + 530, 776, 160, { font: FONT.body, size: 96, fill: C.ink, ls: -2 });
  addText(f, "Inter / Regular · Medium\nОсновной текст, интерфейс", M + 720, 790, 300, {
    font: FONT.mono, size: 9, fill: C.ink, lh: 160, ls: 0.2
  });
  addText(f, "33⅓ RPM", M + 1060, 810, 220, { font: FONT.mono, size: 20, fill: C.ink, ls: 1 });
  addText(f, "IBM Plex Mono / Regular\nСлужебные подписи", M + 1060, 846, 260, {
    font: FONT.mono, size: 9, fill: C.ink, lh: 160, ls: 0.2
  });

  /* buttons */
  addLine(f, M, 920, CW, C.line);
  addText(f, "КНОПКИ И ПОЛЯ", M, 950, 400, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.4 });
  addButton(f, M, 988, 260, "СМОТРЕТЬ КОЛЛЕКЦИЮ →");
  addButton(f, M + 280, 988, 220, "О МАГАЗИНЕ", { dark: false });
  addText(f, "ССЫЛКА С ПОДЧЁРКИВАНИЕМ →", M + 540, 1008, 320, {
    font: FONT.mono, size: 9, fill: C.ink, upper: true, ls: 1.3
  });
  addLine(f, M + 540, 1028, 250, C.ink);
  addRect(f, M, 1070, 300, 46, null, { stroke: C.line });
  addText(f, "ВАШ E-MAIL", M + 14, 1087, 270, { font: FONT.mono, size: 8, fill: C.greyLight, upper: true, ls: 1.2 });
  addRect(f, M + 320, 1070, 240, 46, null, { stroke: C.line });
  addText(f, "СОСТОЯНИЕ: ЛЮБОЕ  ↓", M + 334, 1087, 210, { font: FONT.mono, size: 8, fill: C.ink, upper: true, ls: 1 });

  /* card anatomy */
  addText(f, "КАРТОЧКА ЛОТА", 800, 230, 400, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.4 });
  addProductCard(f, 800, 264, 310, {
    img: "p1.jpg", badge: "РЕДКОСТЬ", no: "VN—002", artist: "JOY DIVISION",
    title: "Unknown Pleasures", meta: "1979 · FACTORY · NM/VG+", price: "95 000 ₽"
  });
  addLine(f, 800, 760, 578, C.line);
  addText(f, "1 / ФОТО 4:5 · GRAYSCALE\n2 / БЕЙДЖ СОСТОЯНИЯ\n3 / АРТИСТ · МОНО 9 px\n4 / НАЗВАНИЕ · PRATA 22 px\n5 / ГОД · ЛЕЙБЛ · СОСТОЯНИЕ\n6 / ЦЕНА · МОНО", 800, 782, 580, {
    font: FONT.mono, size: 8.5, fill: C.grey, lh: 200, ls: 0.7
  });

  /* grid */
  addLine(f, M, 1170, CW, C.line);
  addText(f, "СЕТКА / 12 КОЛОНОК · MARGIN 64 · GUTTER 24", M, 1200, 700, {
    font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2
  });
  const colW = (CW - 11 * 24) / 12;
  for (let i = 0; i < 12; i++) {
    addRect(f, M + i * (colW + 24), 1232, colW, 90, "#E8E8E8");
  }
  addText(f, "1312 px / 12 колонок / 24 px gutter", M, 1334, 500, {
    font: FONT.mono, size: 8, fill: C.grey, ls: 0.6
  });

  /* photography */
  addLine(f, M, 1380, CW, C.line);
  addText(f, "ФОТОГРАФИЯ / ЧЁРНО-БЕЛЫЙ АРХИВ", M, 1410, 700, {
    font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2
  });
  addImage(f, "wall.jpg", M, 1444, 400, 260);
  addImage(f, "editorial.jpg", M + 416, 1444, 400, 260);
  addImage(f, "speakers.jpg", M + 832, 1444, 480, 260);
  addText(f, "ЗЕРНО · КОНТРАСТ · НАТУРАЛЬНЫЙ СВЕТ · БЕЗ ЦВЕТА", M, 1720, 900, {
    font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2
  });
  return f;
}

/* ---------- home ---------- */

function buildHome(page, x, y) {
  const home = addFrame(page, "02 / HOME · DESKTOP", x, y, W, 100, C.paper);
  let cy = 0;
  function section(name, h, bg) {
    const f = addFrame(home, name, 0, cy, W, h, bg || C.paper);
    cy += h;
    return f;
  }

  const header = section("00 / Header", 78);
  addHeader(header);

  const hero = section("01 / Hero", 900);
  addText(hero, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", M, 44, 400, {
    font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.3
  });
  addText(hero, "EST. 2014 · BY APPOINTMENT", W - M - 330, 44, 330, {
    font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.3, align: "RIGHT"
  });
  addLine(hero, M, 76, 700, C.line);
  addText(hero, "Тишина перед\nпервым оборотом.", M, 140, 700, {
    font: FONT.display, size: 92, fill: C.ink, lh: 96, ls: -3
  });
  addText(hero, "Первопрессы, редкие тиражи и архивы частных\nколлекций. Каждая пластинка проверена по дорожкам\nи описана как музейный лот.", M, 440, 540, {
    font: FONT.body, size: 15, fill: "#3C3C3C", lh: 168
  });
  addButton(hero, M, 530, 270, "ОТКРЫТЬ КОЛЛЕКЦИЮ →");
  addText(hero, "КАК МЫ ОТБИРАЕМ", M + 300, 548, 220, {
    font: FONT.mono, size: 9, fill: C.ink, upper: true, ls: 1.2
  });
  addLine(hero, M + 300, 568, 160, C.ink);
  addLine(hero, M, 770, 700, C.line);
  addText(hero, "ПЕРВЫЙ ПРЕСС     РУЧНАЯ ПРОВЕРКА     ДОСТАВКА В ЖЁСТКОМ КЕЙСЕ", M, 790, 700, {
    font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1
  });
  addImage(hero, "hero.jpg", 760, 0, 680, 900);
  addRect(hero, 760, 0, 680, 900, C.ink, { opacity: 0.08 });
  addRect(hero, 782, 22, 116, 30, C.white);
  addText(hero, "LOT 001 · SILENCE", 790, 31, 108, {
    font: FONT.mono, size: 7, fill: C.ink, upper: true, ls: 0.8
  });
  addText(hero, "HANGING RECORDS\nSTILL STUDY, 2026", 782, 820, 260, {
    font: FONT.mono, size: 7.5, fill: C.white, upper: true, ls: 1.1
  });
  addText(hero, "VINYL NOIR\nARCHIVE", 1160, 820, 260, {
    font: FONT.mono, size: 7.5, fill: "#B8B8B8", upper: true, ls: 1.1, align: "RIGHT"
  });
  addLine(hero, 760, 0, 1, C.line);

  const ticker = section("02 / Ticker", 36, C.ink);
  addTicker(ticker);

  const featured = section("03 / Featured", 800);
  addSectionHead(featured, M, 76, CW, "НОВЫЕ ПОСТУПЛЕНИЯ · 01", "Избранное недели", "04 ЛОТА / ОБНОВЛЕНО СЕГОДНЯ\nВСЯ КОЛЛЕКЦИЯ →");
  const featuredItems = [
    { img: "p2.jpg", badge: "1ST PRESS", no: "VN—001", artist: "MILES DAVIS", title: "Kind of Blue", meta: "1959 · COLUMBIA · NM/VG+", price: "48 000 ₽" },
    { img: "p1.jpg", badge: "РЕДКОСТЬ", no: "VN—002", artist: "JOY DIVISION", title: "Unknown Pleasures", meta: "1979 · FACTORY · NM/VG+", price: "95 000 ₽" },
    { img: "p5.jpg", badge: "КОЛЛЕКЦИЯ", no: "VN—003", artist: "PINK FLOYD", title: "The Dark Side of the Moon", meta: "1973 · HARVEST · VG+/VG+", price: "120 000 ₽" },
    { img: "p4.jpg", badge: "АРХИВ", no: "VN—004", artist: "CHET BAKER", title: "Chet Baker Sings", meta: "1956 · PACIFIC JAZZ · VG+/VG", price: "56 000 ₽" }
  ];
  featuredItems.forEach(function (item, i) {
    addProductCard(featured, M + i * 334, 240, 310, item);
  });

  const manifesto = section("04 / Manifesto", 1000, C.ink);
  addText(manifesto, "МАНИФЕСТ / 02", M, 80, 300, { font: FONT.mono, size: 9, fill: C.white, upper: true, ls: 1.4 });
  addText(manifesto, "О ПРОИСХОЖДЕНИИ", M, 104, 300, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2 });
  addText(manifesto, "Первое издание — это не формат.\nЭто происхождение.", 460, 70, 900, {
    font: FONT.display, size: 56, fill: C.white, lh: 110, ls: -1.6
  });
  addText(manifesto, "Мы не продаём «винил». Мы ищем конкретные\nиздания: год, матрицу, завод, конверт.\nСостояние проверяем на слух и фиксируем\nв карточке лота — без слова «отличное».", 460, 270, 700, {
    font: FONT.body, size: 14, fill: "#A3A3A3", lh: 175
  });
  addImage(manifesto, "wall.jpg", M, 400, 760, 560);
  addImage(manifesto, "editorial.jpg", 900, 440, 430, 480);
  addText(manifesto, "АРХИВ / СТЕНА ПЕРВЫХ ПРЕССОВ", M, 970, 600, {
    font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1.1
  });
  addText(manifesto, "ДВИЖЕНИЕ / 33⅓", 900, 930, 430, {
    font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1.1
  });
  addText(manifesto, "СМОТРЕТЬ ОТОБРАННОЕ →", 1100, 970, 276, {
    font: FONT.mono, size: 9, fill: C.white, upper: true, ls: 1.2, align: "RIGHT"
  });

  const services = section("05 / Services", 640);
  addSectionHead(services, M, 70, CW, "СЕРВИС · 03", "Больше, чем полка с пластинками", "ДЛЯ КОЛЛЕКЦИОНЕРОВ И ТЕХ, КТО ТОЛЬКО НАЧИНАЕТ");
  const serviceData = [
    ["01 / GRADING", "Экспертиза\nи грейдинг", "Сверяем матрицы, лейблы и конверты. Проверяем каждую сторону на тонаре и описываем состояние по шкале Goldmine."],
    ["02 / DELIVERY", "Доставка\nв жёстком кейсе", "Пластинка едет отдельно от конверта. Москва — в день заказа, Россия — 2–5 дней."],
    ["03 / LISTENING", "Комната\nпрослушивания", "Linn, McIntosh и Koetsu в тихой комнате без спешки. Можно прийти со своей пластинкой."],
    ["04 / CURATION", "Подбор\nпод коллекцию", "Знаем, чего не хватает в собрании. Ищем редкие издания под запрос — от джаза 50-х до электроники."]
  ];
  serviceData.forEach(function (s, i) {
    const sx = M + i * 328;
    addLine(services, sx, 240, i === 3 ? 300 : 300, C.line);
    addText(services, s[0], sx, 258, 296, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2 });
    addText(services, s[1], sx, 310, 280, { font: FONT.display, size: 28, fill: C.ink, lh: 112, ls: -0.8 });
    addText(services, s[2], sx, 402, 272, { font: FONT.body, size: 12.5, fill: C.grey, lh: 165 });
    addText(services, "↗", sx, 530, 30, { font: FONT.body, size: 18, fill: C.greyLight });
  });

  const room = section("06 / Listening room", 900);
  addImage(room, "speakers.jpg", M, 60, 620, 760);
  addImage(room, "editorial.jpg", 520, 620, 240, 240, { stroke: C.paper, strokeWeight: 10 });
  addText(room, "КОМНАТА ПРОСЛУШИВАНИЯ · 04", 790, 100, 500, { font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.3 });
  addText(room, "Послушать до того,\nкак решите.", 790, 136, 560, {
    font: FONT.display, size: 54, fill: C.ink, lh: 108, ls: -1.5
  });
  addText(room, "Винтажная акустика, ламповый тракт и тишина без\nконсультанта за спиной. Записывайтесь на час —\nпринесём несколько изданий одного альбома.", 790, 300, 540, {
    font: FONT.body, size: 14, fill: "#3C3C3C", lh: 172
  });
  const roomRows = [
    ["ОБОРУДОВАНИЕ", "LINN / MCINTOSH / KOETSU"],
    ["СЕАНС", "60 МИНУТ · ПО ЗАПИСИ"],
    ["АДРЕС", "СТОЛЯРНЫЙ ПЕР., 3, СТР. 2"]
  ];
  roomRows.forEach(function (row, i) {
    addLine(room, 790, 440 + i * 44, 560, C.line);
    addText(room, row[0], 790, 454 + i * 44, 240, { font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1.1 });
    addText(room, row[1], 1030, 454 + i * 44, 320, { font: FONT.mono, size: 7.5, fill: C.ink, upper: true, ls: 1, align: "RIGHT" });
  });
  addButton(room, 790, 600, 220, "ЗАПИСАТЬСЯ →", { dark: false });

  const about = section("07 / About", 820);
  addImage(about, "about.jpg", M, 60, 560, 700);
  addRect(about, M, 660, 260, 100, C.white);
  addText(about, "СТОЛЯРНЫЙ ПЕРЕУЛОК, 3\nМОСКВА · С 2014", M + 16, 678, 230, {
    font: FONT.mono, size: 7, fill: C.ink, upper: true, lh: 170, ls: 1
  });
  addText(about, "О МАГАЗИНЕ · 05", 720, 100, 400, { font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.3 });
  addText(about, "Мы ищем не пластинки.\nМы ищем состояние.", 720, 136, 620, {
    font: FONT.display, size: 54, fill: C.ink, lh: 108, ls: -1.6
  });
  addText(about, "VINYL NOIR начался с одной коробки джазовых первопрессов,\nкупленной в Копенгагене. Сегодня это тихий магазин\nв Столярном переулке и архив, в котором каждая запись\nпрошла ручную проверку.", 720, 320, 600, {
    font: FONT.body, size: 14, fill: "#3C3C3C", lh: 175
  });
  addText(about, "Мы работаем с частными коллекциями и небольшими лейблами,\nне берём тиражи «на поток» и не прячем дефекты за словом «винтаж».", 720, 420, 600, {
    font: FONT.body, size: 14, fill: "#3C3C3C", lh: 175
  });
  addLine(about, 720, 520, 620, C.line);
  const stats = [["12", "ЛЕТ ПОИСКА"], ["4 800", "ПЛАСТИНОК В АРХИВЕ"], ["38", "СТРАН"]];
  stats.forEach(function (s, i) {
    addText(about, s[0], 720 + i * 210, 550, 200, { font: FONT.display, size: 44, fill: C.ink, ls: -1 });
    addText(about, s[1], 720 + i * 210, 610, 190, { font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1 });
  });

  const footer = section("08 / Footer", 760, C.ink);
  addDesktopFooter(footer, {});

  home.resize(W, cy);
  return home;
}

/* ---------- catalog ---------- */

function buildCatalog(page, x, y) {
  const f = addFrame(page, "03 / CATALOG · DESKTOP", x, y, W, 2440, C.paper);
  const header = addFrame(f, "Header", 0, 0, W, 78);
  addHeader(header);

  const head = addFrame(f, "Page head", 0, 78, W, 380, C.paper);
  addText(head, "КАТАЛОГ · АРХИВ 2026", M, 50, 400, { font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.3 });
  addText(head, "Коллекция", M, 76, 900, { font: FONT.display, size: 132, fill: C.ink, ls: -4.5 });
  addText(head, "Первопрессы, редкие тиражи и издания, которые встречаются\nраз в несколько лет. Все пластинки проверены на слух.", M, 250, 620, {
    font: FONT.body, size: 14, fill: "#3C3C3C", lh: 170
  });
  addText(head, "ОБНОВЛЕНО\n11 ДЕКАБРЯ 2026\n\n10 ЛОТОВ\nВ ОДНОМ ЭКЗЕМПЛЯРЕ", W - M - 300, 70, 300, {
    font: FONT.mono, size: 8, fill: C.grey, upper: true, lh: 175, ls: 1, align: "RIGHT"
  });
  addLine(head, 0, 379, W, C.line);

  const filters = addFrame(f, "Filters", 0, 458, W, 64, C.paper);
  addLine(filters, 0, 0, W, C.line);
  addRect(filters, M, 14, 66, 36, C.ink);
  addText(filters, "ВСЕ", M, 26, 66, { font: FONT.mono, size: 8, fill: C.white, upper: true, ls: 1, align: "CENTER" });
  const genres = ["ДЖАЗ", "РОК", "СОУЛ", "ЭЛЕКТРОНИКА"];
  genres.forEach(function (g, i) {
    addText(filters, g, M + 84 + i * 100, 26, 100, { font: FONT.mono, size: 8, fill: C.ink, upper: true, ls: 0.8 });
  });
  addRect(filters, 850, 14, 200, 36, null, { stroke: C.line });
  addText(filters, "ПОИСК ПО КАТАЛОГУ", 862, 26, 180, { font: FONT.mono, size: 7, fill: C.greyLight, upper: true, ls: 0.8 });
  addRect(filters, 1062, 14, 150, 36, null, { stroke: C.line });
  addText(filters, "СОСТОЯНИЕ: ЛЮБОЕ ↓", 1072, 26, 132, { font: FONT.mono, size: 6.5, fill: C.ink, upper: true, ls: 0.6 });
  addRect(filters, 1224, 14, 152, 36, null, { stroke: C.line });
  addText(filters, "ПОДБОРКА ↓", 1236, 26, 130, { font: FONT.mono, size: 7, fill: C.ink, upper: true, ls: 0.8 });
  addLine(filters, 0, 63, W, C.line);

  const grid = addFrame(f, "Grid", 0, 522, W, 1600, C.paper);
  addText(grid, "ПОКАЗАНО 10 ИЗ 10", M, 16, 300, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1 });
  addText(grid, "VN — ARCHIVE / 2026", W - M - 300, 16, 300, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1, align: "RIGHT" });
  addLine(grid, M, 42, CW, C.line);

  const items = [
    { img: "p2.jpg", badge: "1ST PRESS", no: "VN—001", artist: "MILES DAVIS", title: "Kind of Blue", meta: "1959 · COLUMBIA · NM/VG+", price: "48 000 ₽" },
    { img: "p1.jpg", badge: "РЕДКОСТЬ", no: "VN—002", artist: "JOY DIVISION", title: "Unknown Pleasures", meta: "1979 · FACTORY · NM/VG+", price: "95 000 ₽" },
    { img: "p5.jpg", badge: "КОЛЛЕКЦИЯ", no: "VN—003", artist: "PINK FLOYD", title: "The Dark Side of the Moon", meta: "1973 · HARVEST · VG+/VG+", price: "120 000 ₽" },
    { img: "p4.jpg", badge: "АРХИВ", no: "VN—004", artist: "CHET BAKER", title: "Chet Baker Sings", meta: "1956 · PACIFIC JAZZ · VG+/VG", price: "56 000 ₽" },
    { img: "p3.jpg", badge: "1ST PRESS", no: "VN—005", artist: "JOHN COLTRANE", title: "A Love Supreme", meta: "1965 · IMPULSE! · VG+/VG+", price: "72 000 ₽" },
    { img: "editorial.jpg", badge: "MONO", no: "VN—006", artist: "NINA SIMONE", title: "I Put a Spell on You", meta: "1965 · PHILIPS · NM/NM", price: "34 000 ₽" },
    { img: "about.jpg", badge: "1ST PRESS", no: "VN—007", artist: "RADIOHEAD", title: "OK Computer", meta: "1997 · PARLOPHONE · NM/NM", price: "65 000 ₽" },
    { img: "wall.jpg", badge: "180 G", no: "VN—008", artist: "DAFT PUNK", title: "Random Access Memories", meta: "2013 · COLUMBIA · M/M", price: "18 000 ₽" },
    { img: "p3.jpg", badge: "LIVE", no: "VN—009", artist: "BILL EVANS", title: "Sunday at the Village Vanguard", meta: "1961 · RIVERSIDE · VG+/VG+", price: "46 000 ₽" },
    { img: "hero.jpg", badge: "1ST PRESS", no: "VN—010", artist: "MARVIN GAYE", title: "What’s Going On", meta: "1971 · TAMLA · VG+/VG+", price: "38 000 ₽" }
  ];
  items.forEach(function (item, i) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    addProductCard(grid, M + col * 334, 76 + row * 500, 310, item);
  });

  const foot = addFrame(f, "Footer", 0, 2122, W, 318, C.ink);
  addDesktopFooter(foot, { compact: true, h: 318 });
  return f;
}

/* ---------- product ---------- */

function buildProduct(page, x, y) {
  const f = addFrame(page, "04 / PRODUCT · DESKTOP", x, y, W, 1880, C.paper);
  const header = addFrame(f, "Header", 0, 0, W, 78);
  addHeader(header);

  addText(f, "ГЛАВНАЯ   /   ДЖАЗ   /   KIND OF BLUE", M, 106, 500, {
    font: FONT.mono, size: 7.5, fill: C.grey, upper: true, ls: 1
  });

  addImage(f, "p2.jpg", M, 140, 620, 775);
  const thumbs = ["p2.jpg", "editorial.jpg", "p4.jpg"];
  thumbs.forEach(function (img, i) {
    addImage(f, img, M + i * 210, 925, 200, 200, { stroke: i === 0 ? C.ink : C.line, strokeWeight: 1 });
  });

  addTag(f, 760, 140, "1ST PRESS", { w: 80 });
  addText(f, "ДЖАЗ      1959", 852, 146, 200, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.1 });
  addText(f, "MILES DAVIS", 760, 186, 500, { font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1.2 });
  addText(f, "Kind of Blue", 760, 206, 620, { font: FONT.display, size: 64, fill: C.ink, ls: -2 });
  addText(f, "COLUMBIA · CL 1355 · США", 760, 286, 500, { font: FONT.mono, size: 8.5, fill: C.grey, upper: true, ls: 1 });
  addLine(f, 760, 324, 616, C.line);
  addText(f, "48 000 ₽", 760, 342, 300, { font: FONT.display, size: 36, fill: C.ink, ls: -1 });
  addButton(f, 760, 400, 420, "ДОБАВИТЬ В КОРЗИНУ →");
  addRect(f, 1192, 400, 184, 54, null, { stroke: C.line });
  addText(f, "1 ЭКЗ.", 1204, 411, 160, { font: FONT.mono, size: 7.5, fill: C.ink, upper: true, ls: 1 });
  addText(f, "LOT VN—001", 1204, 426, 160, { font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1 });
  addText(f, "Первый пресс легендарного альбома, записанного за две\nсессии в 1959 году. Плотный, тёплый моно-звук и конверт\nс минимальными следами времени.", 760, 484, 600, {
    font: FONT.body, size: 13, fill: "#3C3C3C", lh: 170
  });

  const specs = [
    ["ЛЕЙБЛ", "Columbia"],
    ["КАТАЛОГ", "CL 1355"],
    ["СТРАНА", "США"],
    ["ФОРМАТ", "LP, 12″, 33⅓"],
    ["ПРЕСС", "Mono · 1st press · «6-eye» labels"],
    ["СОСТОЯНИЕ", "Пластинка NM / конверт VG+"],
    ["ТИРАЖ", "1 экземпляр в наличии"]
  ];
  specs.forEach(function (s, i) {
    const sy = 596 + i * 38;
    addLine(f, 760, sy, 616, C.line);
    addText(f, s[0], 760, sy + 12, 140, { font: FONT.mono, size: 7, fill: C.grey, upper: true, ls: 1 });
    addText(f, s[1], 900, sy + 12, 476, { font: FONT.body, size: 12, fill: C.ink });
  });
  addLine(f, 760, 596 + 7 * 38, 616, C.line);

  addText(f, "ТРЕКЛИСТ", 760, 878, 200, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2 });
  const tracks = ["So What", "Freddie Freeloader", "Blue in Green", "All Blues", "Flamenco Sketches"];
  tracks.forEach(function (t, i) {
    addText(f, "0" + (i + 1), 760, 908 + i * 24, 28, { font: FONT.mono, size: 7, fill: C.grey });
    addText(f, t, 792, 906 + i * 24, 300, { font: FONT.body, size: 12, fill: C.ink });
  });
  addLine(f, 760, 1040, 616, C.line);
  addText(f, "Пластинка едет отдельно от конверта, в жёстком кейсе.\nВ Москве можно забрать в магазине или послушать лот\nв комнате прослушивания перед покупкой.", 760, 1058, 616, {
    font: FONT.body, size: 11, fill: C.grey, lh: 165
  });

  addLine(f, 0, 1200, W, C.line);
  addText(f, "ИЗ ТОГО ЖЕ АРХИВА", M, 1240, 400, { font: FONT.mono, size: 8, fill: C.grey, upper: true, ls: 1.2 });
  addText(f, "Ещё из коллекции", M, 1264, 700, { font: FONT.display, size: 48, fill: C.ink, ls: -1.5 });
  addText(f, "ВСЕ ЛОТЫ →", W - M - 200, 1280, 200, { font: FONT.mono, size: 8, fill: C.ink, upper: true, ls: 1.1, align: "RIGHT" });
  const related = [
    { img: "p4.jpg", badge: "АРХИВ", no: "VN—004", artist: "CHET BAKER", title: "Chet Baker Sings", meta: "1956 · PACIFIC JAZZ", price: "56 000 ₽" },
    { img: "p3.jpg", badge: "LIVE", no: "VN—005", artist: "JOHN COLTRANE", title: "A Love Supreme", meta: "1965 · IMPULSE!", price: "72 000 ₽" },
    { img: "editorial.jpg", badge: "MONO", no: "VN—006", artist: "NINA SIMONE", title: "I Put a Spell on You", meta: "1965 · PHILIPS", price: "34 000 ₽" },
    { img: "hero.jpg", badge: "1ST PRESS", no: "VN—010", artist: "MARVIN GAYE", title: "What’s Going On", meta: "1971 · TAMLA", price: "38 000 ₽" }
  ];
  related.forEach(function (item, i) {
    addProductCard(f, M + i * 334, 1340, 310, item);
  });
  return f;
}

/* ---------- mobile ---------- */

function buildMobile(page, x, y) {
  const mw = 390;
  const f = addFrame(page, "05 / HOME · MOBILE", x, y, mw, 3400, C.paper);
  let cy = 0;
  function section(name, h, bg) {
    const s = addFrame(f, name, 0, cy, mw, h, bg || C.paper);
    cy += h;
    return s;
  }

  const header = section("00 / Header", 66);
  addText(header, "VINYL NOIR", 18, 16, 220, { font: FONT.display, size: 18, fill: C.ink });
  addText(header, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", 18, 41, 220, {
    font: FONT.mono, size: 5.5, fill: C.grey, upper: true, ls: 1.5
  });
  addText(header, "КОРЗИНА   ☰", 270, 26, 102, { font: FONT.mono, size: 7, fill: C.ink, upper: true, ls: 0.8, align: "RIGHT" });
  addLine(header, 0, 65, mw, C.line);

  const hero = section("01 / Hero", 1080);
  addText(hero, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", 18, 28, 300, {
    font: FONT.mono, size: 6.5, fill: C.grey, upper: true, ls: 1.2
  });
  addLine(hero, 18, 50, 354, C.line);
  addText(hero, "Тишина перед\nпервым оборотом.", 18, 80, 340, {
    font: FONT.display, size: 44, fill: C.ink, lh: 102, ls: -1.5
  });
  addText(hero, "Первопрессы, редкие тиражи и архивы частных коллекций. Каждая пластинка проверена по дорожкам.", 18, 268, 340, {
    font: FONT.body, size: 13, fill: "#3C3C3C", lh: 165
  });
  addButton(hero, 18, 370, 354, "ОТКРЫТЬ КОЛЛЕКЦИЮ →");
  addText(hero, "КАК МЫ ОТБИРАЕМ", 18, 452, 354, {
    font: FONT.mono, size: 7.5, fill: C.ink, upper: true, ls: 1.1, align: "CENTER"
  });
  addLine(hero, 130, 470, 130, C.ink);
  addLine(hero, 18, 510, 354, C.line);
  addText(hero, "ПЕРВЫЙ ПРЕСС     РУЧНАЯ ПРОВЕРКА", 18, 526, 354, {
    font: FONT.mono, size: 6, fill: C.grey, upper: true, ls: 0.7
  });
  addText(hero, "ДОСТАВКА В ЖЁСТКОМ КЕЙСЕ", 18, 542, 354, {
    font: FONT.mono, size: 6, fill: C.grey, upper: true, ls: 0.7
  });
  addImage(hero, "hero.jpg", 0, 580, 390, 500);
  addRect(hero, 0, 580, 390, 500, C.ink, { opacity: 0.08 });
  addRect(hero, 18, 600, 100, 26, C.white);
  addText(hero, "LOT 001 · SILENCE", 24, 608, 90, { font: FONT.mono, size: 6, fill: C.ink, upper: true, ls: 0.7 });

  const ticker = section("02 / Ticker", 32, C.ink);
  addRect(ticker, 0, 0, mw, 32, C.ink);
  addText(ticker, "FIRST PRESS ✦ MONO ✦ 180 GRAM ✦ LIMITED ✦ COLLECTOR’S GRADE ✦ MOSCOW", 0, 11, mw, {
    font: FONT.mono, size: 6, fill: C.white, upper: true, ls: 0.8, align: "CENTER"
  });

  const featured = section("03 / Featured", 820);
  addText(featured, "НОВЫЕ ПОСТУПЛЕНИЯ · 01", 18, 50, 300, { font: FONT.mono, size: 6.5, fill: C.grey, upper: true, ls: 1 });
  addText(featured, "Избранное недели", 18, 70, 320, { font: FONT.display, size: 30, fill: C.ink, ls: -1 });
  addText(featured, "ВСЯ КОЛЛЕКЦИЯ →", 220, 92, 152, { font: FONT.mono, size: 6.5, fill: C.ink, upper: true, ls: 0.8, align: "RIGHT" });
  addLine(featured, 18, 130, 354, C.line);
  const mobileItems = [
    { img: "p2.jpg", badge: "1ST PRESS", no: "VN—001", artist: "MILES DAVIS", title: "Kind of Blue", meta: "1959 · COLUMBIA", price: "48 000 ₽" },
    { img: "p1.jpg", badge: "РЕДКОСТЬ", no: "VN—002", artist: "JOY DIVISION", title: "Unknown Pleasures", meta: "1979 · FACTORY", price: "95 000 ₽" },
    { img: "p5.jpg", badge: "КОЛЛЕКЦИЯ", no: "VN—003", artist: "PINK FLOYD", title: "The Dark Side of the Moon", meta: "1973 · HARVEST", price: "120 000 ₽" },
    { img: "p4.jpg", badge: "АРХИВ", no: "VN—004", artist: "CHET BAKER", title: "Chet Baker Sings", meta: "1956 · PACIFIC JAZZ", price: "56 000 ₽" }
  ];
  mobileItems.forEach(function (item, i) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    addProductCard(featured, 18 + col * 182, 160 + row * 310, 172, item, { mobile: true });
  });

  const manifesto = section("04 / Manifesto", 760, C.ink);
  addText(manifesto, "МАНИФЕСТ / 02", 18, 48, 200, { font: FONT.mono, size: 6.5, fill: C.white, upper: true, ls: 1.1 });
  addText(manifesto, "О ПРОИСХОЖДЕНИИ", 250, 48, 122, { font: FONT.mono, size: 6, fill: C.grey, upper: true, ls: 0.8, align: "RIGHT" });
  addText(manifesto, "Первое издание —\nэто не формат.\nЭто происхождение.", 18, 76, 354, {
    font: FONT.display, size: 30, fill: C.white, lh: 112, ls: -0.8
  });
  addImage(manifesto, "wall.jpg", 18, 240, 354, 220);
  addText(manifesto, "АРХИВ / СТЕНА ПЕРВЫХ ПРЕССОВ", 18, 470, 300, { font: FONT.mono, size: 5.5, fill: C.grey, upper: true, ls: 0.8 });
  addImage(manifesto, "editorial.jpg", 18, 500, 354, 180);
  addText(manifesto, "ДВИЖЕНИЕ / 33⅓", 18, 690, 300, { font: FONT.mono, size: 5.5, fill: C.grey, upper: true, ls: 0.8 });

  const footer = section("05 / Footer", 800, C.ink);
  addText(footer, "Раз в месяц —\nписьмо о редких\nнаходках.", 18, 48, 354, {
    font: FONT.display, size: 30, fill: C.white, lh: 112, ls: -0.8
  });
  addText(footer, "Без скидочных рассылок. Только новые лоты из архива и даты прослушиваний.", 18, 176, 330, {
    font: FONT.body, size: 11, fill: "#A9A9A9", lh: 165
  });
  addLine(footer, 18, 236, 354, C.lineDark);
  addText(footer, "ВАШ E-MAIL", 18, 250, 200, { font: FONT.mono, size: 6, fill: C.greyLight, upper: true, ls: 1 });
  addText(footer, "ПОДПИСАТЬСЯ →", 240, 250, 132, { font: FONT.mono, size: 6.5, fill: C.white, upper: true, ls: 0.8, align: "RIGHT" });
  addLine(footer, 18, 286, 354, C.lineDark);
  addText(footer, "VINYL NOIR", 18, 318, 354, { font: FONT.display, size: 24, fill: C.white });
  addText(footer, "КОЛЛЕКЦИОННЫЕ ПЛАСТИНКИ · МОСКВА", 18, 350, 354, {
    font: FONT.mono, size: 5.5, fill: C.greyLight, upper: true, ls: 1.6
  });
  addText(footer, "Магазин коллекционных пластинок и комната прослушивания. Первопрессы, редкие тиражи, архивы частных коллекций.", 18, 380, 330, {
    font: FONT.body, size: 11, fill: "#A9A9A9", lh: 165
  });
  addText(footer, "НАВИГАЦИЯ", 18, 456, 160, { font: FONT.mono, size: 6, fill: C.grey, upper: true, ls: 1 });
  addText(footer, "Коллекция\nПоступления\nО магазине\nКомната прослушивания", 18, 476, 200, {
    font: FONT.body, size: 11, fill: C.white, lh: 190
  });
  addText(footer, "КОНТАКТЫ", 220, 456, 152, { font: FONT.mono, size: 6, fill: C.grey, upper: true, ls: 1 });
  addText(footer, "+7 (495) 120-33-45\narchive@vinylnoir.ru\nСтолярный пер., 3\nВт–Сб 12:00–21:00", 220, 476, 152, {
    font: FONT.body, size: 10.5, fill: C.white, lh: 190
  });
  addLine(footer, 18, 610, 354, C.lineDark);
  addText(footer, "© 2026 VINYL NOIR", 18, 626, 200, { font: FONT.mono, size: 5.5, fill: C.grey, upper: true, ls: 0.8 });
  addText(footer, "СДЕЛАНО В МОСКВЕ", 220, 626, 152, { font: FONT.mono, size: 5.5, fill: C.grey, upper: true, ls: 0.8, align: "RIGHT" });
  addText(footer, "VINYL NOIR", 0, 668, 390, { font: FONT.display, size: 52, fill: C.white, align: "CENTER", ls: -2 });

  f.resize(mw, cy);
  return f;
}

/* ---------- styles ---------- */

async function createStyles() {
  try {
    const local = typeof figma.getLocalPaintStylesAsync === "function"
      ? await figma.getLocalPaintStylesAsync()
      : figma.getLocalPaintStyles();
    const exists = local.some(function (s) {
      return s.name === "VN / Ink";
    });
    if (exists) return;

    const paints = [
      ["VN / Ink", C.ink],
      ["VN / Paper", C.paper],
      ["VN / White", C.white],
      ["VN / Grey", C.grey],
      ["VN / Line", C.line]
    ];
    paints.forEach(function (p) {
      const s = figma.createPaintStyle();
      s.name = p[0];
      s.paints = [solid(p[1])];
    });

    const texts = [
      ["VN / Display XL", FONT.display, 94, 96, -3],
      ["VN / Display L", FONT.display, 56, 104, -1.5],
      ["VN / Display M", FONT.display, 32, 110, -0.8],
      ["VN / Body", FONT.body, 14, 160, 0],
      ["VN / Caption", FONT.mono, 9, 140, 1],
      ["VN / Mono", FONT.mono, 8, 140, 1]
    ];
    texts.forEach(function (t) {
      const s = figma.createTextStyle();
      s.name = t[0];
      s.fontName = t[1];
      s.fontSize = t[2];
      s.lineHeight = { unit: "PERCENT", value: t[3] };
      s.letterSpacing = { unit: "PIXELS", value: t[4] };
    });
  } catch (e) {}
}

/* ---------- main ---------- */

async function createAll() {
  try {
    FONT = await loadFonts();
    status("Создаём страницу…");

    let page = null;
    for (const child of figma.root.children) {
      if (child.type === "PAGE" && child.name === "VINYL NOIR — Design") {
        page = child;
        break;
      }
    }
    if (!page) {
      page = figma.createPage();
      page.name = "VINYL NOIR — Design";
    } else {
      await setPage(page);
      if (typeof page.loadAsync === "function") await page.loadAsync();
      for (const child of page.children.slice()) child.remove();
    }
    await setPage(page);
    page.backgrounds = [solid(C.paper)];

    await createStyles();

    status("Собираем обложку и дизайн-систему…");
    const cover = buildCover(page, 0, 0);
    buildDesignSystem(page, 1700, 0);

    status("Собираем главную, каталог и карточку лота…");
    buildHome(page, 0, 1160);
    buildCatalog(page, 1640, 2000);
    buildProduct(page, 3240, 2000);
    buildMobile(page, 4840, 2000);

    addText(page, "02 / HOME · DESKTOP", 0, 1120, 400, {
      font: FONT.mono, size: 9, fill: C.grey, upper: true, ls: 1.4
    });
    addText(page, "03 / CATALOG", 1640, 1960, 300, {
      font: FONT.mono, size: 9, fill: C.grey, upper: true, ls: 1.4
    });
    addText(page, "04 / PRODUCT", 3240, 1960, 300, {
      font: FONT.mono, size: 9, fill: C.grey, upper: true, ls: 1.4
    });
    addText(page, "05 / MOBILE", 4840, 1960, 300, {
      font: FONT.mono, size: 9, fill: C.grey, upper: true, ls: 1.4
    });

    figma.currentPage.selection = [cover];
    figma.viewport.scrollAndZoomIntoView([cover]);
    figma.notify("VINYL NOIR: дизайн готов");
    try {
      figma.ui.postMessage({ type: "done" });
    } catch (e) {}
  } catch (e) {
    fail(e);
  }
}
