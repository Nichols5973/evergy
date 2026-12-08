/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-discounts-link.js
  var import_discounts_link_exports = {};
  __export(import_discounts_link_exports, {
    default: () => import_discounts_link_default
  });

  // tools/importer/parsers/hero-product-banner.js
  function parse(element, { document }) {
    const cells = [];
    const imageCell = [];
    const desktopImg = element.querySelector(".homepage-hero__bg--desktop img");
    const mobileImg = element.querySelector(".homepage-hero__bg--mobile img");
    if (desktopImg) imageCell.push(desktopImg);
    if (mobileImg && mobileImg !== desktopImg) imageCell.push(mobileImg);
    if (!imageCell.length) {
      const anyImg = element.querySelector("img");
      if (anyImg) imageCell.push(anyImg);
    }
    if (imageCell.length) cells.push([imageCell]);
    const textCell = [];
    const title = element.querySelector(".homepage-hero__title, h1");
    if (title) {
      if (title.tagName === "H1") {
        textCell.push(title);
      } else {
        const h1 = document.createElement("h1");
        h1.textContent = title.textContent.trim();
        textCell.push(h1);
      }
    }
    const desc = element.querySelector(".homepage-hero__description");
    if (desc && desc.textContent.trim()) textCell.push(desc);
    const textWrap = element.querySelector(".homepage-hero__text") || element;
    textWrap.querySelectorAll("a[href]").forEach((a) => {
      if (!a.textContent.trim()) return;
      const p = document.createElement("p");
      p.append(a);
      textCell.push(p);
    });
    cells.push([textCell]);
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-product-banner", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/table-comparison.js
  function parse2(element, { document }) {
    const table = element.tagName === "TABLE" ? element : element.querySelector("table");
    const cells = [];
    if (!table) return;
    const rows = [...table.querySelectorAll(":scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr, :scope > tr")];
    let maxCols = 0;
    const parsed = [];
    rows.forEach((tr) => {
      const rowCells = [...tr.querySelectorAll(":scope > th, :scope > td")];
      if (!rowCells.length) return;
      if (!rowCells.some((c) => c.textContent.trim() || c.querySelector("img, picture, a"))) return;
      const cellContent = rowCells.map((c) => {
        const text = c.textContent.replace(/\s+/g, " ").trim();
        if (c.tagName === "TH" && !c.querySelector("a, img, picture")) return text;
        return [...c.childNodes];
      });
      maxCols = Math.max(maxCols, cellContent.length);
      parsed.push(cellContent);
    });
    parsed.forEach((row) => {
      while (row.length < maxCols) row.push("");
      cells.push(row);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "table-comparison", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/quote-portrait.js
  function parse3(element, { document }) {
    const cells = [];
    const attributionLink = element.querySelector("strong a[href]");
    const attributionStrong = attributionLink ? attributionLink.closest("strong") : null;
    const img = element.querySelector("img");
    let portrait = null;
    if (img) {
      const imgLink = img.closest("a[href]");
      const href = imgLink && imgLink.getAttribute("href") || attributionLink && attributionLink.getAttribute("href");
      const p = document.createElement("p");
      if (href) {
        const a = document.createElement("a");
        a.setAttribute("href", href);
        a.append(img);
        p.append(a);
      } else {
        p.append(img);
      }
      portrait = p;
    }
    let attribution = null;
    if (attributionStrong) {
      attributionStrong.remove();
      const p = document.createElement("p");
      const strong = document.createElement("strong");
      const link = document.createElement("a");
      link.setAttribute("href", attributionLink.getAttribute("href"));
      link.textContent = attributionLink.textContent.replace(/\s+/g, " ").trim();
      const name = link.textContent.replace(/^[-–—]\s*/, "");
      link.textContent = name;
      strong.append("-", link);
      p.append(strong);
      attribution = p;
    }
    const quoteParas = [];
    element.querySelectorAll("p").forEach((p) => {
      const text = p.textContent.replace(/ /g, " ").replace(/\s+/g, " ").trim();
      if (!text) return;
      const qp = document.createElement("p");
      const em = document.createElement("em");
      em.textContent = text;
      qp.append(em);
      quoteParas.push(qp);
    });
    const quoteCell = [];
    if (portrait) quoteCell.push(portrait);
    quoteCell.push(...quoteParas);
    cells.push([quoteCell]);
    if (attribution) cells.push([attribution]);
    const block = WebImporter.Blocks.createBlock(document, { name: "quote-portrait", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/evergy-cleanup.js
  var CHROME_SELECTORS = [
    "header.site-header",
    "footer.site-footer",
    "nav.breadcrumbs",
    // InMoment feedback / intercept widgets
    'section[id^="_im_feedbackTab__"]',
    'sidebar[id^="_im_feedbackTab_tab__"]',
    "section.im_iframe_overlay",
    'section[id^="_im_iframe_overlay__"]',
    "section.intercept-section",
    'section[id^="intercept_section__"]',
    ".intercept_application_region",
    ".feedback-tab-spinner",
    ".iframe-tab-spinner",
    // misc page chrome
    ".region-selector-wrap",
    "#region-selector-msg-vals",
    ".scrim"
  ];
  var NON_CONTENT_SELECTORS = [
    "script",
    "style",
    "noscript",
    "link",
    "iframe",
    "input",
    "form",
    'img[src*="adsrvr.org"]',
    'img[src*="brandcdn.com"]',
    'img[src^="data:image/gif"]'
  ];
  var TRACKING_ATTR_PREFIXES = ["data-gtm", "data-ga", "data-track", "data-analytics"];
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  function promotePseudoHeadings(document, root) {
    root.querySelectorAll(".content-panel.wysiwyg > .page-width").forEach((panel) => {
      const first = panel.firstElementChild;
      if (!first || first.tagName !== "P") return;
      const next = first.nextElementSibling;
      if (!next || next.tagName !== "P") return;
      const kids = [...first.children];
      if (kids.length !== 1 || kids[0].tagName !== "SPAN") return;
      if (kids[0].querySelector("a, strong, b, img, em")) return;
      const text = first.textContent.replace(/\s+/g, " ").trim();
      if (!text || text.length > 80 || /[.!?:]$/.test(text)) return;
      const h2 = document.createElement("h2");
      h2.textContent = text;
      first.replaceWith(h2);
    });
  }
  function transform(hookName, element, payload) {
    const document = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      removeAll(element, CHROME_SELECTORS);
      removeAll(element, NON_CONTENT_SELECTORS);
      element.querySelectorAll("main.main > hr").forEach((hr) => hr.remove());
      promotePseudoHeadings(document, element);
    }
    if (hookName === "afterTransform") {
      removeAll(element, NON_CONTENT_SELECTORS);
      removeAll(element, ["header", "footer", "nav"]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          if (TRACKING_ATTR_PREFIXES.some((p) => attr.name.startsWith(p))) {
            el.removeAttribute(attr.name);
          }
        });
      });
    }
  }

  // tools/importer/transformers/evergy-sections.js
  var MARKER = "data-excat-section-id";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const document = element.ownerDocument || payload.document;
    const sections = payload && payload.template && payload.template.sections || [];
    if (sections.length < 2) return;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (!el || !el.parentNode) continue;
        if (i > 0 || section.style) {
          const hr = document.createElement("hr");
          if (section.style) hr.setAttribute(MARKER, section.id);
          el.parentNode.insertBefore(hr, el);
        }
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        const metadata = WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { style: section.style }
        });
        if (marker) {
          let cursor = marker.nextSibling;
          let end = null;
          while (cursor) {
            if (cursor.nodeType === 1 && cursor.tagName === "HR") {
              end = cursor;
              break;
            }
            cursor = cursor.nextSibling;
          }
          if (end) end.parentNode.insertBefore(metadata, end);
          else marker.parentNode.appendChild(metadata);
          if (i === 0) marker.remove();
          else marker.removeAttribute(MARKER);
        } else {
          const el = findSectionElement(element, section);
          if (el && el.parentNode) el.parentNode.insertBefore(metadata, el.nextSibling);
        }
      }
    }
  }

  // tools/importer/import-discounts-link.js
  var PAGE_TEMPLATE = {
    "name": "discounts-link",
    "urls": [
      "https://www.evergy.com/ways-to-save/discounts-link/thermostats"
    ],
    "representativeUrl": "https://www.evergy.com/ways-to-save/discounts-link/thermostats",
    "description": "Discount program detail pages (Ways to Save > Discounts): product hero banner, program details with comparison table, and customer testimonial.",
    "urlPattern": "/ways-to-save/discounts-link/*",
    "blocks": [
      {
        "name": "hero-product-banner",
        "instances": [
          "section.homepage-hero"
        ]
      },
      {
        "name": "table-comparison",
        "instances": [
          "#main-content > div.page-width.col-wrap.content-wrap main table",
          "main.main table"
        ]
      },
      {
        "name": "quote-portrait",
        "instances": [
          "div.content-panel--blue"
        ]
      }
    ],
    "sections": [
      {
        "id": "section-1",
        "name": "Hero",
        "selector": [
          "section.homepage-hero",
          "#main-content > section.homepage-hero.homepage-hero--no-cta"
        ],
        "style": null,
        "blocks": [
          "hero-product-banner"
        ],
        "defaultContent": []
      },
      {
        "id": "section-2",
        "name": "Program details",
        "selector": [
          "#main-content > div.page-width.col-wrap.content-wrap:nth-of-type(1)"
        ],
        "style": null,
        "blocks": [
          "table-comparison"
        ],
        "defaultContent": [
          "main.main > div.content-panel.wysiwyg.content-panel--white",
          "main.main > div.col-wrap.col-wrap--nested"
        ]
      },
      {
        "id": "section-3",
        "name": "Testimonial",
        "selector": [
          "#main-content > div.page-width.col-wrap.content-wrap:nth-of-type(2)"
        ],
        "style": "light-blue",
        "blocks": [
          "quote-portrait"
        ],
        "defaultContent": []
      }
    ]
  };
  var parsers = {
    "hero-product-banner": parse,
    "table-comparison": parse2,
    "quote-portrait": parse3
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
      matches.forEach((element) => {
        if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
        pageBlocks.push({ name: blockDef.name, selector, element });
      });
    };
    template.blocks.forEach((blockDef) => {
      const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
      (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
    });
    template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
    return pageBlocks;
  }
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_discounts_link_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_discounts_link_exports);
})();
