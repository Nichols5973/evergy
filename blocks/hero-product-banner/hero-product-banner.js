/**
 * Hero Product Banner
 * Row 1: background image(s) - first picture is the desktop banner,
 *        an optional second picture is used on mobile.
 * Row 2: H1 title, subtitle paragraph, optional CTA link(s).
 * @param {Element} block
 */
export default function decorate(block) {
  const rows = [...block.children];
  const pictures = [...block.querySelectorAll('picture')];

  const media = document.createElement('div');
  media.className = 'hero-product-banner-media';
  if (pictures.length) {
    pictures.slice(0, 2).forEach((pic, i) => {
      pic.classList.add(i === 0 ? 'hero-product-banner-desktop' : 'hero-product-banner-mobile');
      const img = pic.querySelector('img');
      if (img) {
        img.loading = 'eager';
        img.setAttribute('fetchpriority', 'high');
      }
      media.append(pic);
    });
    if (pictures.length > 1) block.classList.add('has-mobile-image');
  }

  const content = document.createElement('div');
  content.className = 'hero-product-banner-content';
  rows.forEach((row) => {
    [...row.children].forEach((cell) => {
      // keep only meaningful remaining content (pictures were moved out)
      [...cell.childNodes].forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.tagName === 'P' && !node.textContent.trim() && !node.querySelector('img, a')) return;
          content.append(node);
        } else if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
          const p = document.createElement('p');
          p.textContent = node.textContent.trim();
          content.append(p);
        }
      });
    });
  });

  content.querySelectorAll('a').forEach((a) => {
    const parent = a.parentElement;
    if (parent && parent.tagName === 'P' && parent.children.length === 1
      && parent.textContent.trim() === a.textContent.trim()) {
      a.classList.add('button');
      parent.classList.add('button-container');
    }
  });

  const inner = document.createElement('div');
  inner.className = 'hero-product-banner-inner';
  inner.append(content);

  block.replaceChildren(...(media.children.length ? [media] : []), inner);
  if (!media.children.length) block.classList.add('no-image');
}
