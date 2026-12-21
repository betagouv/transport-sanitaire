const ETATS_A_CONSERVER = [
  "started",
  "version",
  "p1At",
  "intent",
  "pages",
  "exposures",
  "milestones",
  "firstR2",
  "firstR3",
  "currentR2",
  "currentR3",
  "documentRevision",
  "generationErrors",
];

export function figerALaCloture(s) {
  s.etatALaCloture = structuredClone(
    Object.fromEntries(ETATS_A_CONSERVER.map((cle) => [cle, s[cle]])),
  );
}

export function etatVisible(s) {
  if (s.closed?.reason !== "inactivity" || !s.etatALaCloture) return s;
  const etat = { ...s, ...s.etatALaCloture };
  delete etat.etatALaCloture;
  return etat;
}
