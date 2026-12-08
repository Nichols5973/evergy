/* eslint-disable */
/* global WebImporter */
/**
 * Parser: hero-product-banner (base: hero)
 * Source: section.homepage-hero
 * Row 1: desktop banner image (+ optional mobile image, used by block under 900px)
 * Row 2: H1 title, subtitle paragraph, optional CTA link
 */
export default function parse(element, { document }) {
  const cells = [];

  // Row 1: images
  const imageCell = [];
  const desktopImg = element.querySelector('.homepage-hero__bg--desktop img');
  const mobileImg = element.querySelector('.homepage-hero__bg--mobile img');
  if (desktopImg) imageCell.push(desktopImg);
  if (mobileImg && mobileImg !== desktopImg) imageCell.push(mobileImg);
  if (!imageCell.length) {
    const anyImg = element.querySelector('img');
    if (anyImg) imageCell.push(anyImg);
  }
  if (imageCell.length) cells.push([imageCell]);

  // Row 2: text content
  const textCell = [];
  const title = element.querySelector('.homepage-hero__title, h1');
  if (title) {
    if (title.tagName === 'H1') {
      textCell.push(title);
    } else {
      const h1 = document.createElement('h1');
      h1.textContent = title.textContent.trim();
      textCell.push(h1);
    }
  }
  const desc = element.querySelector('.homepage-hero__description');
  if (desc && desc.textContent.trim()) textCell.push(desc);

  // Optional CTA(s)
  const textWrap = element.querySelector('.homepage-hero__text') || element;
  textWrap.querySelectorAll('a[href]').forEach((a) => {
    if (!a.textContent.trim()) return;
    const p = document.createElement('p');
    p.append(a);
    textCell.push(p);
  });

  cells.push([textCell]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-product-banner', cells });
  element.replaceWith(block);
}
