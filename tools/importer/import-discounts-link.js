/* eslint-disable */
/* global WebImporter */

import heroProductBannerParser from "./parsers/hero-product-banner.js";
import tableComparisonParser from "./parsers/table-comparison.js";
import quotePortraitParser from "./parsers/quote-portrait.js";
import cleanupTransformer from "./transformers/evergy-cleanup.js";
import sectionsTransformer from "./transformers/evergy-sections.js";

const PAGE_TEMPLATE = {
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

const parsers = {
  "hero-product-banner": heroProductBannerParser,
  "table-comparison": tableComparisonParser,
  "quote-portrait": quotePortraitParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (evergy-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, "")}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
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

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute("data-excat-block", String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute("data-excat-section", String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers("beforeTransform", main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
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

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, "")
      .replace(/\.html?$/, "");
    const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
