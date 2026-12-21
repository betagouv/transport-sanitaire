export function comparerVersions(a, b) {
  const [coeurA, preA] = separerPreversion(a);
  const [coeurB, preB] = separerPreversion(b);
  return comparerCoeur(coeurA, coeurB) || comparerPreversion(preA, preB);
}

function comparerCoeur(a, b) {
  const nombresA = a.split(".").map(Number);
  const nombresB = b.split(".").map(Number);
  const longs = Math.max(nombresA.length, nombresB.length);
  for (let rang = 0; rang < longs; rang++) {
    const diff = (nombresA[rang] ?? 0) - (nombresB[rang] ?? 0);
    if (diff) return diff;
  }
  return 0;
}

function comparerPreversion(a, b) {
  if (a === b) return 0;
  if (a === "") return 1;
  if (b === "") return -1;
  return comparerIdentifiants(a.split("."), b.split("."));
}

function comparerIdentifiants(a, b) {
  const longs = Math.max(a.length, b.length);
  for (let rang = 0; rang < longs; rang++) {
    if (a[rang] === undefined) return -1;
    if (b[rang] === undefined) return 1;
    const diff = comparerIdentifiant(a[rang], b[rang]);
    if (diff) return diff;
  }
  return 0;
}

function comparerIdentifiant(a, b) {
  if (a === b) return 0;
  const numeriqueA = /^\d+$/.test(a);
  const numeriqueB = /^\d+$/.test(b);
  if (numeriqueA && numeriqueB) return Number(a) - Number(b);
  if (numeriqueA) return -1;
  if (numeriqueB) return 1;
  return a.localeCompare(b, "en");
}

function separerPreversion(version) {
  const tiret = version.indexOf("-");
  return tiret < 0
    ? [version, ""]
    : [version.slice(0, tiret), version.slice(tiret + 1)];
}
