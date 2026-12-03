export const datePresets = [
  ['last7', '7 derniers jours'],
  ['last30', '30 derniers jours'],
  ['last60', '60 derniers jours'],
  ['last90', '90 derniers jours'],
  ['week', 'Cette semaine'],
  ['month', 'Ce mois'],
  ['quarter', 'Ce trimestre'],
  ['year', 'Cette année'],
  ['custom', 'Période personnalisée'],
];

export function localToday(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit'}).format(now);
}

export function rangeForPreset(preset, today = localToday(), custom = {}) {
  if (preset === 'custom') return {start:custom.start, end:custom.end};
  const start = new Date(today + 'T00:00:00Z');
  const dayCounts = {last7:7, last30:30, last60:60, last90:90};
  if (dayCounts[preset]) start.setUTCDate(start.getUTCDate() - dayCounts[preset] + 1);
  else if (preset === 'week') start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
  else if (preset === 'month') start.setUTCDate(1);
  else if (preset === 'quarter') start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3, 1);
  else if (preset === 'year') start.setUTCMonth(0, 1);
  else throw new Error('Unknown date preset: ' + preset);
  return {start:start.toISOString().slice(0, 10), end:today};
}
