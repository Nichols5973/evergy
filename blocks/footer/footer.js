/*
 * Footer block — renders the footer fragment (content/footer.plain.html).
 * Each top-level section becomes a band. Lists are classified by shape only:
 *   - list preceded by a heading          -> link column (accordion on mobile)
 *   - list of image-only links            -> badge/icon row
 *   - list of image + text links          -> call-to-action pills
 *   - other list of text links            -> inline link list (legal)
 */

const MOBILE_MQ = window.matchMedia('(width < 900px)');
let uid = 0;

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k === 'className') node.className = v;
    else node.setAttribute(k, v === true ? '' : v);
  });
  children.flat().forEach((c) => { if (c !== null && c !== undefined) node.append(c); });
  return node;
}

async function fetchFooterFragment() {
  // metadata-independent: /content first (local preview), then root (DA/EDS)
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const base = new URL(resp.url || '/content/footer.plain.html', window.location.href);
  const tpl = document.createElement('div');
  tpl.innerHTML = await resp.text();
  tpl.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, base).href;
    img.loading = 'lazy';
  });
  return tpl;
}

function linkHasText(a) {
  return [...a.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
}

function classifyList(ul) {
  const links = [...ul.querySelectorAll(':scope > li > a')];
  const prev = ul.previousElementSibling;
  if (prev && /^H[2-6]$/.test(prev.tagName)) return 'column';
  if (links.length && links.every((a) => a.querySelector('img') && !linkHasText(a))) return 'icons';
  if (links.length && links.every((a) => a.querySelector('img') && linkHasText(a))) return 'ctas';
  return 'inline';
}

function decorateBrand(p) {
  const a = p.querySelector('a');
  if (!a) return p;
  a.className = 'footer-brand';
  const text = [...a.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE);
  const label = text.map((n) => n.textContent).join(' ').trim();
  text.forEach((n) => n.remove());
  if (label) a.append(el('span', { className: 'footer-sr-only' }, label));
  return a;
}

function buildColumn(heading, ul) {
  uid += 1;
  const bodyId = `footer-col-${uid}`;
  const toggle = el('button', {
    type: 'button', className: 'footer-col-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId,
  }, heading.textContent.trim());
  heading.replaceChildren(toggle);
  heading.className = 'footer-col-heading';
  ul.className = 'footer-col-links';
  ul.id = bodyId;
  toggle.addEventListener('click', () => {
    if (!MOBILE_MQ.matches) return;
    toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
  });
  return el('div', { className: 'footer-col' }, heading, ul);
}

function buildBand(section, index) {
  const band = el('div', { className: `footer-band footer-band-${index + 1}` });
  const inner = el('div', { className: 'footer-inner' });
  const columns = [];
  const extras = [];
  [...section.children].forEach((child) => {
    if (child.tagName === 'P' && child.querySelector('a img')) {
      inner.append(decorateBrand(child));
    } else if (child.tagName === 'UL') {
      const kind = classifyList(child);
      if (kind === 'column') {
        columns.push(buildColumn(child.previousElementSibling, child));
      } else {
        child.className = `footer-list footer-${kind}`;
        extras.push(child);
      }
    } else if (/^H[2-6]$/.test(child.tagName)) {
      // handled with its list
    } else {
      child.classList.add('footer-text');
      extras.push(child);
    }
  });

  if (columns.length) {
    const nav = el('nav', { className: 'footer-nav', 'aria-label': 'Footer main navigation' }, columns);
    extras.filter((x) => x.classList.contains('footer-ctas')).forEach((x) => nav.append(x));
    inner.append(nav);
    extras.filter((x) => !x.classList.contains('footer-ctas')).forEach((x) => inner.append(x));
  } else {
    const textGroup = el('div', { className: 'footer-legal' });
    extras.forEach((x) => {
      if (x.classList.contains('footer-icons')) {
        inner.append(el('nav', { className: 'footer-social', 'aria-label': 'Social links' }, x));
      } else if (x.classList.contains('footer-inline')) {
        textGroup.append(el('nav', { 'aria-label': 'Legal links' }, x));
      } else {
        textGroup.append(x);
      }
    });
    inner.prepend(textGroup);
  }
  band.append(inner);
  return band;
}

export default async function decorate(block) {
  const fragment = await fetchFooterFragment();
  block.textContent = '';
  if (!fragment) return;
  const sections = [...fragment.querySelectorAll(':scope > div')];
  const wrapper = el('div', { className: 'footer-wrapper-inner' });
  sections.forEach((section, i) => wrapper.append(buildBand(section, i)));
  block.append(wrapper);

  MOBILE_MQ.addEventListener('change', () => {
    block.querySelectorAll('.footer-col-toggle').forEach((t) => t.setAttribute('aria-expanded', 'false'));
  });
}
