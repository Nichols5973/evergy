/* eslint-disable */
/* global WebImporter */

/**
 * Evergy sections transformer.
 * beforeTransform: insert <hr> section breaks (marking styled sections) while the
 * original section elements still exist.
 * afterTransform: add Section Metadata blocks for styled sections.
 */

const MARKER = 'data-excat-section-id';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    try {
      const el = root.querySelector(sel);
      if (el) return el;
    } catch (e) {
      // invalid selector, try next
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const document = element.ownerDocument || payload.document;
  const sections = (payload && payload.template && payload.template.sections) || [];
  if (sections.length < 2) return;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionElement(element, section);
      if (!el || !el.parentNode) continue;
      if (i > 0 || section.style) {
        const hr = document.createElement('hr');
        if (section.style) hr.setAttribute(MARKER, section.id);
        el.parentNode.insertBefore(hr, el);
      }
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;

      const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
      const metadata = WebImporter.Blocks.createBlock(document, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });

      if (marker) {
        // Place metadata at the end of this section: just before the next section break.
        let cursor = marker.nextSibling;
        let end = null;
        while (cursor) {
          if (cursor.nodeType === 1 && cursor.tagName === 'HR') { end = cursor; break; }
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
