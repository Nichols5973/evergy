/**
 * Quote Portrait
 * Row 1: quotation cell - portrait image (optionally linked) + quotation paragraph(s).
 * Row 2 (optional): attribution cell - name/location, optionally linked.
 * @param {Element} block
 */
export default function decorate(block) {
  const [quotation, attribution] = [...block.children].map((row) => row.firstElementChild);
  if (!quotation) return;

  const figure = document.createElement('figure');
  figure.className = 'quote-portrait-figure';

  // portrait: first picture in the quotation cell, keeping its link when present
  const picture = quotation.querySelector('picture') || block.querySelector('picture');
  if (picture) {
    const portrait = document.createElement('div');
    portrait.className = 'quote-portrait-image';
    const link = picture.closest('a');
    const holder = link || picture;
    const holderParent = holder.parentElement;
    portrait.append(holder);
    if (holderParent && holderParent.tagName === 'P' && !holderParent.textContent.trim()
      && !holderParent.children.length) holderParent.remove();
    figure.append(portrait);
  }

  const blockquote = document.createElement('blockquote');
  blockquote.className = 'quote-portrait-quotation';
  [...quotation.children].forEach((child) => {
    if (child.tagName === 'P' && !child.textContent.trim() && !child.children.length) return;
    blockquote.append(child);
  });

  const body = document.createElement('figcaption');
  body.className = 'quote-portrait-body';
  const text = document.createElement('div');
  text.className = 'quote-portrait-text';
  text.append(blockquote);

  if (attribution && attribution.textContent.trim()) {
    const cite = document.createElement('div');
    cite.className = 'quote-portrait-attribution';
    cite.append(...attribution.childNodes);
    cite.querySelectorAll('em').forEach((em) => {
      const c = document.createElement('cite');
      c.innerHTML = em.innerHTML;
      em.replaceWith(c);
    });
    text.append(cite);
  }

  body.append(text);
  figure.append(body);
  if (!picture) block.classList.add('no-portrait');
  block.replaceChildren(figure);
}
