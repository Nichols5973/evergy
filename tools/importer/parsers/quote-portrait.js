/* eslint-disable */
/* global WebImporter */
/**
 * Parser: quote-portrait (base: quote)
 * Source: div.content-panel--blue
 * Row 1: linked round portrait image + quotation paragraph
 * Row 2: attribution with leading dash and link, e.g. "-Adriana P., Kansas City, MO"
 */
export default function parse(element, { document }) {
  const cells = [];

  // Attribution: the <strong> holding the linked name (inside the quote paragraph)
  const attributionLink = element.querySelector('strong a[href]');
  const attributionStrong = attributionLink ? attributionLink.closest('strong') : null;

  // Portrait image (may have lost its wrapping link if it had no text)
  const img = element.querySelector('img');
  let portrait = null;
  if (img) {
    const imgLink = img.closest('a[href]');
    const href = (imgLink && imgLink.getAttribute('href'))
      || (attributionLink && attributionLink.getAttribute('href'));
    const p = document.createElement('p');
    if (href) {
      const a = document.createElement('a');
      a.setAttribute('href', href);
      a.append(img);
      p.append(a);
    } else {
      p.append(img);
    }
    portrait = p;
  }

  // Detach attribution before reading quote text
  let attribution = null;
  if (attributionStrong) {
    attributionStrong.remove();
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    const link = document.createElement('a');
    link.setAttribute('href', attributionLink.getAttribute('href'));
    link.textContent = attributionLink.textContent.replace(/\s+/g, ' ').trim();
    const name = link.textContent.replace(/^[-–—]\s*/, '');
    link.textContent = name;
    strong.append('-', link);
    p.append(strong);
    attribution = p;
  }

  // Quotation text: all non-empty paragraphs (excluding image-only ones)
  const quoteParas = [];
  element.querySelectorAll('p').forEach((p) => {
    const text = p.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) return;
    const qp = document.createElement('p');
    const em = document.createElement('em');
    em.textContent = text;
    qp.append(em);
    quoteParas.push(qp);
  });

  const quoteCell = [];
  if (portrait) quoteCell.push(portrait);
  quoteCell.push(...quoteParas);
  cells.push([quoteCell]);
  if (attribution) cells.push([attribution]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'quote-portrait', cells });
  element.replaceWith(block);
}
