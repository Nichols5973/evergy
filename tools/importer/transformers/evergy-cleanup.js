/* eslint-disable */
/* global WebImporter */

/**
 * Evergy cleanup transformer.
 * Removes non-authorable site chrome, third-party widgets and tracking pixels,
 * and normalizes styled-paragraph pseudo headings into H2s.
 */

const CHROME_SELECTORS = [
  'header.site-header',
  'footer.site-footer',
  'nav.breadcrumbs',
  // InMoment feedback / intercept widgets
  'section[id^="_im_feedbackTab__"]',
  'sidebar[id^="_im_feedbackTab_tab__"]',
  'section.im_iframe_overlay',
  'section[id^="_im_iframe_overlay__"]',
  'section.intercept-section',
  'section[id^="intercept_section__"]',
  '.intercept_application_region',
  '.feedback-tab-spinner',
  '.iframe-tab-spinner',
  // misc page chrome
  '.region-selector-wrap',
  '#region-selector-msg-vals',
  '.scrim',
];

const NON_CONTENT_SELECTORS = [
  'script',
  'style',
  'noscript',
  'link',
  'iframe',
  'input',
  'form',
  'img[src*="adsrvr.org"]',
  'img[src*="brandcdn.com"]',
  'img[src^="data:image/gif"]',
];

const TRACKING_ATTR_PREFIXES = ['data-gtm', 'data-ga', 'data-track', 'data-analytics'];

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

/**
 * "Welcome to Evergy's Thermostat Program" and "Easy to install, easy to use"
 * are rendered as <p><span>text</span></p> leading a wysiwyg panel. Promote such
 * paragraphs to H2 when they are the first child, contain only a single plain
 * span, are short, and are followed by more paragraphs.
 */
function promotePseudoHeadings(document, root) {
  root.querySelectorAll('.content-panel.wysiwyg > .page-width').forEach((panel) => {
    const first = panel.firstElementChild;
    if (!first || first.tagName !== 'P') return;
    const next = first.nextElementSibling;
    if (!next || next.tagName !== 'P') return;
    const kids = [...first.children];
    if (kids.length !== 1 || kids[0].tagName !== 'SPAN') return;
    if (kids[0].querySelector('a, strong, b, img, em')) return;
    const text = first.textContent.replace(/\s+/g, ' ').trim();
    if (!text || text.length > 80 || /[.!?:]$/.test(text)) return;
    const h2 = document.createElement('h2');
    h2.textContent = text;
    first.replaceWith(h2);
  });
}

export default function transform(hookName, element, payload) {
  const document = element.ownerDocument || payload.document;

  if (hookName === 'beforeTransform') {
    removeAll(element, CHROME_SELECTORS);
    removeAll(element, NON_CONTENT_SELECTORS);

    // Decorative divider inside the program details main column
    element.querySelectorAll('main.main > hr').forEach((hr) => hr.remove());

    promotePseudoHeadings(document, element);
  }

  if (hookName === 'afterTransform') {
    removeAll(element, NON_CONTENT_SELECTORS);
    removeAll(element, ['header', 'footer', 'nav']);

    // Strip tracking attributes
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        if (TRACKING_ATTR_PREFIXES.some((p) => attr.name.startsWith(p))) {
          el.removeAttribute(attr.name);
        }
      });
    });
  }
}
