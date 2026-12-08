/**
 * Table Comparison
 * First row is the column header row (e.g. SMART THERMOSTAT | MANUAL THERMOSTAT),
 * every following row is a comparison data row.
 * @param {Element} block
 */
export default function decorate(block) {
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  const hasHeader = !block.classList.contains('no-header');

  [...block.children].forEach((row, i) => {
    const tr = document.createElement('tr');
    const isHeader = i === 0 && hasHeader;
    [...row.children].forEach((cell) => {
      const td = document.createElement(isHeader ? 'th' : 'td');
      if (isHeader) td.setAttribute('scope', 'col');
      td.innerHTML = cell.innerHTML;
      tr.append(td);
    });
    if (isHeader) thead.append(tr);
    else tbody.append(tr);
  });

  if (thead.children.length) table.append(thead);
  table.append(tbody);

  const wrapper = document.createElement('div');
  wrapper.className = 'table-comparison-scroll';
  wrapper.append(table);
  block.replaceChildren(wrapper);
}
