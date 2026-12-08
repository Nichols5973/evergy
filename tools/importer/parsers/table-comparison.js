/* eslint-disable */
/* global WebImporter */
/**
 * Parser: table-comparison (base: table)
 * Source: main table
 * Row 1: column headers (e.g. SMART THERMOSTAT | MANUAL THERMOSTAT)
 * Following rows: one comparison line per row. Empty source rows are dropped.
 */
export default function parse(element, { document }) {
  const table = element.tagName === 'TABLE' ? element : element.querySelector('table');
  const cells = [];
  if (!table) return;

  const rows = [...table.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr, :scope > tr')];
  let maxCols = 0;
  const parsed = [];
  rows.forEach((tr) => {
    const rowCells = [...tr.querySelectorAll(':scope > th, :scope > td')];
    if (!rowCells.length) return;
    if (!rowCells.some((c) => c.textContent.trim() || c.querySelector('img, picture, a'))) return;
    const cellContent = rowCells.map((c) => {
      const text = c.textContent.replace(/\s+/g, ' ').trim();
      // Header cells wrap their text in div/span; flatten to plain text
      if (c.tagName === 'TH' && !c.querySelector('a, img, picture')) return text;
      return [...c.childNodes];
    });
    maxCols = Math.max(maxCols, cellContent.length);
    parsed.push(cellContent);
  });

  parsed.forEach((row) => {
    while (row.length < maxCols) row.push('');
    cells.push(row);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'table-comparison', cells });
  element.replaceWith(block);
}
