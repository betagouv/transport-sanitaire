// Les filtres partagés et les contrôles des graphiques utilisent le même menu que la référence.
import {el} from './rendu.js';

export const chevron = '<svg class="filter-chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 4.5 3 3 3-3"/></svg>';

function menu(label) {
  const group = el('details', undefined, 'review-multi');
  const summary = el('summary'), value = el('strong'), list = el('div', undefined, 'review-options');
  summary.append(el('span', label), value);
  summary.insertAdjacentHTML('beforeend', chevron);
  group.append(summary, list);
  return {group, value, list};
}

export function select(label, options, initial, change) {
  const {group, value, list} = menu(label);
  const name = crypto.randomUUID();
  for (const [id, title] of options) {
    const row = el('label'), radio = el('input');
    radio.type = 'radio'; radio.name = name; radio.checked = id === initial;
    if (radio.checked) value.textContent = title;
    radio.onchange = () => {
      value.textContent = title;
      group.open = false;
      group.querySelector('summary').focus();
      change(id);
    };
    row.append(radio, document.createTextNode(title)); list.append(row);
  }
  return group;
}

export function picker(label, options, initial, change, empty = 'Tous', defaults = []) {
  const {group, value, list} = menu(label);
  const checks = new Map(), selected = new Set(initial);
  function paint() {
    value.textContent = selected.size > 1 ? selected.size + ' sélectionnés'
      : options.find(option => selected.has(option.id))?.label ?? empty;
    checks.forEach((input,id) => {input.checked = selected.has(id)});
  }
  const clear = el('button', label === 'Indicateur' ? 'Sélection par défaut' : empty, 'filter-clear');
  clear.type = 'button';
  clear.onclick = () => {selected.clear(); defaults.forEach(id => selected.add(id)); paint(); change([...selected])};
  list.append(clear);
  for (const option of options) {
    const row = el('label'), input = el('input');
    input.type = 'checkbox'; checks.set(option.id,input);
    input.onchange = () => {if(input.checked) selected.add(option.id); else selected.delete(option.id); paint(); change([...selected])};
    row.append(input, document.createTextNode(option.label)); list.append(row);
  }
  paint(); return group;
}

document.addEventListener('click', event => {
  for (const group of document.querySelectorAll('.review-multi[open]')) {
    if (!event.composedPath().includes(group)) group.open = false;
  }
});
document.addEventListener('keydown', event => {
  const group = event.target.closest('.review-multi[open]');
  if (group && event.key === 'Escape') {group.open = false; group.querySelector('summary').focus()}
});
