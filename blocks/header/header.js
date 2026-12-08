/*
 * Header block — builds a two-row utility header from the nav fragment.
 *
 * The fragment (content/nav.plain.html) is flat, semantic content. Each top-level
 * section is classified by its shape (never by its text):
 *   - no heading, logo link            -> brand
 *   - heading + single link, no lists  -> search (link text = placeholder, href = action)
 *   - heading + plain-text list        -> option switcher (e.g. audience)
 *   - heading + h3/h4 + plain list     -> selector panel with form + figure
 *   - heading + list of groups         -> main menu (one per option; heading = option)
 *   - heading + link lists             -> utility drawer
 */

const DESKTOP_MQ = window.matchMedia('(width >= 1025px)');
const STORAGE_PREFIX = 'evergy-nav-';

let idCounter = 0;
const uid = (prefix) => {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
};

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === undefined || v === null || v === false) return;
    if (k === 'className') node.className = v;
    else node.setAttribute(k, v === true ? '' : v);
  });
  children.flat().forEach((c) => {
    if (c === null || c === undefined) return;
    node.append(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return node;
}

function readStore(key) {
  try { return window.localStorage.getItem(STORAGE_PREFIX + key); } catch (e) { return null; }
}

function writeStore(key, value) {
  try { window.localStorage.setItem(STORAGE_PREFIX + key, value); } catch (e) { /* ignore */ }
}

/* ---------- fragment loading ---------- */

async function fetchNavFragment() {
  // metadata-independent: /content first (local preview), then root (DA/EDS)
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const html = await resp.text();
  const base = new URL(resp.url || '/content/nav.plain.html', window.location.href);
  const tpl = document.createElement('div');
  tpl.innerHTML = html;
  // resolve relative image paths against the fragment URL
  tpl.querySelectorAll('img[src]').forEach((img) => {
    const src = img.getAttribute('src');
    if (src && !/^(https?:|data:|\/)/.test(src)) img.src = new URL(src, base).href;
  });
  return tpl;
}

function classifySection(section) {
  const heading = section.querySelector(':scope > h2');
  if (!heading) return 'brand';
  const topList = section.querySelector(':scope > ul');
  const hasLinksInTopList = topList && topList.querySelector('a');
  if (topList && topList.querySelector(':scope > li > p') && topList.querySelector(':scope > li > ul')) return 'menu';
  if (topList && !hasLinksInTopList && section.querySelector(':scope > h3, :scope > h4')) return 'selector';
  if (topList && !hasLinksInTopList) return 'switcher';
  if (!section.querySelector(':scope > ul') && section.querySelector(':scope > p > a')) return 'search';
  return 'drawer';
}

function sectionIcon(section) {
  const heading = section.querySelector(':scope > h2');
  const next = heading && heading.nextElementSibling;
  if (next && next.tagName === 'P' && next.querySelector('img') && !next.textContent.trim()) {
    const img = next.querySelector('img');
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    next.remove();
    return img;
  }
  return null;
}

/* ---------- shared open/close state ---------- */

function createController(header) {
  const scrim = el('div', { className: 'nav-scrim', 'aria-hidden': 'true' });
  const state = { open: null };

  const close = () => {
    if (!state.open) return;
    const { trigger, panel, onClose } = state.open;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (panel) panel.classList.remove('is-open');
    if (onClose) onClose();
    header.classList.remove('nav-open', 'drawer-open');
    state.open = null;
  };

  const open = (entry) => {
    close();
    state.open = entry;
    if (entry.trigger) entry.trigger.setAttribute('aria-expanded', 'true');
    if (entry.panel) entry.panel.classList.add('is-open');
    header.classList.add(entry.drawer ? 'drawer-open' : 'nav-open');
  };

  const toggle = (entry) => {
    if (state.open && state.open.trigger === entry.trigger) close();
    else open(entry);
  };

  scrim.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.open) {
      const { trigger } = state.open;
      close();
      if (trigger) trigger.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!state.open || state.open.drawer) return;
    const { trigger, panel } = state.open;
    if (trigger && trigger.contains(e.target)) return;
    if (panel && panel.contains(e.target)) return;
    close();
  });

  return {
    scrim, open, close, toggle, state,
  };
}

/* ---------- builders ---------- */

function buildBrand(section) {
  const links = [...section.querySelectorAll('a')];
  const link = links.find((a) => a.querySelector('img'));
  const brand = el('div', { className: 'nav-brand' });
  if (link) {
    link.className = 'nav-brand-link';
    // keep the link's text for screen readers only; the logo image is decorative
    const text = [...link.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent).join(' ').trim();
    [...link.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).forEach((n) => n.remove());
    const img = link.querySelector('img');
    if (text) {
      if (img) img.alt = '';
      link.append(el('span', { className: 'nav-sr-only' }, text));
    }
    brand.append(link);
  }
  const skip = links.find((a) => a !== link && a.getAttribute('href').startsWith('#'));
  if (skip) {
    skip.className = 'nav-skip-link';
    const target = skip.getAttribute('href').slice(1);
    const main = document.querySelector('main');
    if (main && target && !document.getElementById(target)) main.id = target;
  }
  return { brand, skip };
}

function toolButton(label, icon, controls) {
  return el(
    'button',
    {
      type: 'button', className: 'nav-tool-btn', 'aria-expanded': 'false', 'aria-controls': controls,
    },
    icon,
    el('span', {}, label),
  );
}

function buildSearch(section, ctrl) {
  const heading = section.querySelector(':scope > h2');
  const label = heading.textContent.trim();
  const icon = sectionIcon(section);
  const link = section.querySelector(':scope > p > a');
  const panelId = uid('nav-search');
  const action = link ? new URL(link.getAttribute('href'), window.location.href).pathname : '/search';
  const input = el('input', {
    type: 'search', name: 'q', placeholder: link ? link.textContent.trim() : '', 'aria-label': label, autocomplete: 'off',
  });
  const form = el(
    'form',
    {
      className: 'nav-search', id: panelId, action, method: 'get', role: 'search',
    },
    el('div', { className: 'nav-search-inner' }, input, el('button', { type: 'submit', className: 'nav-search-submit' }, el('span', {}, label))),
  );
  const btn = toolButton(label, icon, panelId);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    ctrl.toggle({ trigger: btn, panel: form });
    if (form.classList.contains('is-open')) input.focus();
  });
  return el('li', { className: 'nav-tool nav-tool-search' }, btn, form);
}

function buildDrawer(section, ctrl, drawerHost) {
  const heading = section.querySelector(':scope > h2');
  const label = heading.textContent.trim();
  const icon = sectionIcon(section);
  const drawerId = uid('nav-drawer');
  const headingId = `${drawerId}-title`;

  const closeBtn = el('button', { type: 'button', className: 'nav-drawer-close', 'aria-label': 'Close' });
  const body = el('div', { className: 'nav-drawer-body' });
  let seenSubheading = false;
  [...section.children].forEach((child) => {
    if (child === heading) return;
    if (child.tagName === 'H3') {
      seenSubheading = true;
      child.className = 'nav-drawer-heading';
      body.append(child);
    } else if (child.tagName === 'UL') {
      child.className = seenSubheading ? 'nav-drawer-links' : 'nav-drawer-actions';
      body.append(child);
    } else {
      body.append(child);
    }
  });

  const drawer = el(
    'div',
    {
      className: 'nav-drawer', id: drawerId, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': headingId,
    },
    el('div', { className: 'nav-drawer-header' }, icon ? icon.cloneNode(true) : null, el('h2', { id: headingId }, label), closeBtn),
    body,
  );
  drawerHost.append(drawer);

  const btn = toolButton(label, icon, drawerId);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    ctrl.open({
      trigger: btn,
      panel: drawer,
      drawer: true,
      onClose: () => btn.focus({ preventScroll: true }),
    });
    closeBtn.focus({ preventScroll: true });
  });
  closeBtn.addEventListener('click', () => ctrl.close());
  return el('li', { className: 'nav-tool' }, btn);
}

function configButton(labelText, icon, controls) {
  const labelSpan = el('span', { className: 'nav-config-label' }, labelText);
  const btn = el(
    'button',
    {
      type: 'button', className: 'nav-config-btn', 'aria-expanded': 'false', 'aria-controls': controls,
    },
    icon,
    labelSpan,
  );
  return { btn, labelSpan };
}

function buildSwitcher(section, ctrl, onChange) {
  const heading = section.querySelector(':scope > h2');
  const icon = sectionIcon(section);
  const options = [...section.querySelectorAll(':scope > ul > li')].map((li) => li.textContent.trim());
  const panelId = uid('nav-switch');
  const groupName = uid('nav-switch-opt');
  const stored = readStore('switch');
  const headingText = heading.textContent.trim();
  let initial = options.includes(headingText) ? headingText : options[0];
  if (options.includes(stored)) initial = stored;
  const { btn, labelSpan } = configButton(initial, icon, panelId);
  const list = el('ul', { className: 'nav-config-options' });
  options.forEach((opt) => {
    const input = el('input', {
      type: 'radio', name: groupName, value: opt, checked: opt === initial,
    });
    input.addEventListener('change', () => {
      labelSpan.textContent = opt;
      writeStore('switch', opt);
      onChange(opt);
      ctrl.close();
    });
    list.append(el('li', {}, el('label', {}, input, opt)));
  });
  const panel = el('div', { className: 'nav-config-panel nav-switch-panel', id: panelId }, list);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    ctrl.toggle({ trigger: btn, panel });
  });
  return { item: el('li', { className: 'nav-config nav-config-switch' }, btn, panel), initial };
}

function buildSelector(section, ctrl) {
  const heading = section.querySelector(':scope > h2');
  const icon = sectionIcon(section);
  const panelId = uid('nav-select');
  const stored = readStore('selector');
  const options = [...section.querySelectorAll(':scope > ul > li')].map((li) => li.textContent.trim());
  const initialLabel = options.includes(stored) ? stored : heading.textContent.trim();
  const { btn, labelSpan } = configButton(initialLabel, icon, panelId);

  const title = section.querySelector(':scope > h3');
  const divider = section.querySelector(':scope > h4');
  const paragraphs = [...section.querySelectorAll(':scope > p')];
  const figureP = paragraphs.find((p) => p.querySelector('img'));
  const isLabel = (p) => {
    const strong = p.querySelector('strong');
    return strong && p.textContent.trim() === strong.textContent.trim();
  };
  const fieldLabels = paragraphs.filter(isLabel);
  const last = paragraphs[paragraphs.length - 1];
  const intro = paragraphs.find((p) => !p.querySelector('img, strong') && p.textContent.trim().length > 20);
  const submitP = paragraphs.find((p) => p !== intro && p !== last && !p.querySelector('img, strong'));
  const caption = last !== figureP ? last : null;

  const main = el('div', { className: 'nav-select-main' });
  if (title) { title.className = 'nav-select-title'; main.append(title); }
  if (intro) { intro.className = 'nav-select-intro'; main.append(intro); }
  fieldLabels.forEach((lp, i) => {
    const inputId = uid('nav-select-field');
    const field = el('div', { className: `nav-select-field${i > 0 ? ' nav-select-field-secondary' : ''}` });
    field.append(el('label', { for: inputId }, el('strong', {}, lp.textContent.trim())));
    const row = el('div', { className: 'nav-select-input-row' });
    row.append(el('input', {
      type: 'text', id: inputId, inputmode: i === 0 ? 'numeric' : null, maxlength: i === 0 ? '5' : null, autocomplete: 'off',
    }));
    if (i === 0 && submitP) row.append(el('button', { type: 'submit', className: 'nav-select-submit' }, submitP.textContent.trim()));
    field.append(row);
    main.append(field);
  });
  if (divider) { divider.className = 'nav-select-divider'; main.append(divider); }
  const groupName = uid('nav-select-opt');
  const list = el('ul', { className: 'nav-select-options' });
  options.forEach((opt) => {
    const input = el('input', {
      type: 'radio', name: groupName, value: opt, checked: opt === stored,
    });
    input.addEventListener('change', () => {
      labelSpan.textContent = opt;
      writeStore('selector', opt);
      ctrl.close();
    });
    list.append(el('li', {}, el('label', {}, input, opt)));
  });
  main.append(list);

  const aside = el('div', { className: 'nav-select-figure' });
  if (figureP) {
    const figure = el('figure', {}, figureP.querySelector('picture') || figureP.querySelector('img'));
    if (caption) figure.append(el('figcaption', {}, caption.textContent.trim()));
    aside.append(figure);
  }
  const form = el('form', { className: 'nav-select-form', action: '#' }, main, aside);
  form.addEventListener('submit', (e) => e.preventDefault());
  const panel = el('div', { className: 'nav-config-panel nav-select-panel', id: panelId }, form);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    ctrl.toggle({ trigger: btn, panel });
  });
  return el('li', { className: 'nav-config nav-config-select' }, btn, panel);
}

function buildMenu(section, ctrl) {
  const audience = section.querySelector(':scope > h2').textContent.trim();
  const menu = el('ul', { className: 'nav-menu', 'data-option': audience });
  [...section.querySelectorAll(':scope > ul > li')].forEach((li) => {
    const labelP = li.querySelector(':scope > p');
    const links = li.querySelector(':scope > ul');
    if (!links) {
      // standalone link (shown in the mobile menu only)
      const a = li.querySelector('a');
      if (a) {
        a.className = 'nav-menu-standalone-link';
        menu.append(el('li', { className: 'nav-menu-item nav-menu-standalone' }, a));
      }
      return;
    }
    const panelId = uid('nav-menu-panel');
    const trigger = el(
      'button',
      {
        type: 'button', className: 'nav-menu-trigger', 'aria-expanded': 'false', 'aria-controls': panelId,
      },
      el('span', {}, labelP.textContent.trim()),
    );
    const panel = el('div', { className: 'nav-menu-panel', id: panelId });
    const feature = [...li.querySelectorAll(':scope > p')].find((p) => p !== labelP && p.querySelector('a'));
    if (feature) {
      const a = feature.querySelector('a');
      a.className = 'nav-menu-feature';
      panel.classList.add('has-feature');
      panel.append(a);
    }
    links.className = 'nav-menu-links';
    links.querySelectorAll('a').forEach((a) => { a.className = 'nav-menu-card'; });
    panel.append(links);
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      ctrl.toggle({ trigger, panel });
    });
    menu.append(el('li', { className: 'nav-menu-item' }, trigger, panel));
  });
  return menu;
}

/* ---------- mobile toggle ---------- */

function buildHamburger(header, ctrl) {
  const btn = el('button', {
    type: 'button', className: 'nav-hamburger', 'aria-expanded': 'false', 'aria-label': 'Toggle navigation',
  }, el('span', { className: 'nav-hamburger-icon', 'aria-hidden': 'true' }));
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    ctrl.close();
    btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    header.classList.toggle('mobile-open', !expanded);
    document.body.classList.toggle('nav-mobile-open', !expanded);
  });
  return btn;
}

/* ---------- decorate ---------- */

export default async function decorate(block) {
  const fragment = await fetchNavFragment();
  block.textContent = '';
  if (!fragment) return;

  const header = block.closest('header') || block;
  const ctrl = createController(header);

  const nav = el('div', { id: 'nav', className: 'nav' });
  const topInner = el('div', { className: 'nav-inner' });
  const barInner = el('div', { className: 'nav-inner' });
  const tools = el('ul', { className: 'nav-tools' });
  const config = el('ul', { className: 'nav-configs' });
  const menus = el('nav', { className: 'nav-menus', 'aria-label': 'Main navigation' });
  const drawerHost = el('div', { className: 'nav-drawers' });

  const sections = [...fragment.querySelectorAll(':scope > div')];
  const menuSections = sections.filter((s) => classifySection(s) === 'menu');
  let brand = null;
  let skip = null;

  const setOption = (opt) => {
    const menuEls = [...menus.querySelectorAll(':scope > .nav-menu')];
    const match = menuEls.find((m) => m.dataset.option === opt) || menuEls[0];
    menuEls.forEach((m) => { m.hidden = m !== match; });
  };

  let initialOption = null;
  sections.forEach((section) => {
    const kind = classifySection(section);
    if (kind === 'brand') ({ brand, skip } = buildBrand(section));
    else if (kind === 'search') tools.append(buildSearch(section, ctrl));
    else if (kind === 'drawer') tools.append(buildDrawer(section, ctrl, drawerHost));
    else if (kind === 'switcher' && menuSections.length > 1) {
      const { item, initial } = buildSwitcher(section, ctrl, setOption);
      initialOption = initial;
      config.append(item);
    } else if (kind === 'selector') config.append(buildSelector(section, ctrl));
    else if (kind === 'menu') menus.append(buildMenu(section, ctrl));
  });
  setOption(initialOption);

  topInner.append(brand || '', el('nav', { className: 'nav-tools-wrap', 'aria-label': 'Utility navigation' }, tools));
  barInner.append(config, menus, buildHamburger(header, ctrl));
  nav.append(
    el('div', { className: 'nav-top' }, topInner),
    el('div', { className: 'nav-bar' }, barInner),
  );

  const wrapper = el('div', { className: 'nav-wrapper' }, skip || '', nav, ctrl.scrim, drawerHost);
  block.append(wrapper);

  // reset transient state when crossing the desktop/mobile breakpoint
  DESKTOP_MQ.addEventListener('change', () => {
    ctrl.close();
    const ham = nav.querySelector('.nav-hamburger');
    if (ham) ham.setAttribute('aria-expanded', 'false');
    header.classList.remove('mobile-open');
    document.body.classList.remove('nav-mobile-open');
  });
}
