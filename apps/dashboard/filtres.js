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

const emptyLabels = {
  Établissement:'Aucun établissement', Service:'Aucun service', Version:'Aucune version',
  Issue:'Aucune issue', Document:'Aucun document', Indicateur:'Aucun indicateur',
  'Motif ou situation':'Aucun motif ou situation','Mode de transport':'Aucun mode de transport'
};
export function picker(label, options, initial, change, allLabel, defaults) {
  const {group, value, list} = menu(label);
  const ids = options.map(option=>option.id);
  const selected = new Set(initial == null ? ids : initial.filter(id=>ids.includes(id)));
  const checks = new Map(), actions = el('div', undefined, 'filter-bulk');
  list.append(actions);
  function paint() {
    value.textContent = !selected.size && (options.length || initial != null) ? emptyLabels[label]
      : selected.size === ids.length ? allLabel
      : selected.size === 1 ? options.find(o=>selected.has(o.id)).label : selected.size+' sélectionnés';
    for (const [id, input] of checks) input.checked = selected.has(id);
  }
  function notify() {
    paint();
    change(!defaults && selected.size === ids.length ? undefined : [...selected]);
  }
  function action(title, values) {
    const button = el('button',title,'filter-clear');
    button.type='button';button.disabled=!ids.length;
    button.onclick=()=>{selected.clear();for(const id of values)selected.add(id);notify()};
    actions.append(button);
  }
  action('Tout sélectionner',ids);action('Tout désélectionner',[]);
  if(defaults)action('Sélection par défaut',defaults);
  for(const {id,label:title} of options) {
    const row=el('label'),input=el('input');input.type='checkbox';checks.set(id,input);
    input.onchange=()=>{if(input.checked)selected.add(id);else selected.delete(id);notify()};
    row.append(input,document.createTextNode(title));list.append(row);
  }
  if(!ids.length)list.append(el('span','Aucune option disponible.','filter-no-options'));
  paint();return group;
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
