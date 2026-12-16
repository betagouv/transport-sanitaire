const SUPPORTS_DE_PRESCRIPTION = new Set(["S3138g", "S3139h", "S3141"]);

export function simulationCards(result) {
  const rows = result.rows.filter((s) => s.p1At !== null);
  const parts = partsDesCartes(rows);
  return {
    abandonDetails: {
      total: rows.filter((s) => s.status === "abandoned").length,
      afterResultInvalidation: parts.afterInvalidation,
    },
    cards: cartesDeSimulation(rows, parts),
    successParts: { A: parts.A, B: parts.B, C: parts.C },
    quality: {
      missingIntent: rows.filter((s) => !s.intent).length,
      missingStart: rows.filter((s) => s.started === undefined).length,
    },
    preIntentExits: result.rows.filter((s) => s.status === "pre_intent_exit")
      .length,
  };
}

function partsDesCartes(rows) {
  const eligible = rows.filter(
    (s) =>
      s.intent === "eligibilite_et_prescription" && s.currentR2?.canComplete,
  );
  return {
    A: rows.filter(
      (s) => s.intent === "eligibilite_seule" && s.firstR2 !== null,
    ).length,
    B: rows.filter(
      (s) =>
        s.intent === "eligibilite_et_prescription" &&
        s.currentR2 &&
        !s.currentR2.canComplete,
    ).length,
    C: eligible.filter(documentCourant).length,
    eligible: eligible.length,
    hit: rows.filter((s) => s.firstR2 !== null).length,
    affiches: rows.filter(
      (s) =>
        documentCourant(s) && SUPPORTS_DE_PRESCRIPTION.has(s.currentR3.support),
    ).length,
    abandonnes: rows.filter((s) => s.closed && s.firstR2 === null).length,
    sansDocumentCourant: eligible.filter((s) => s.closed && !documentCourant(s))
      .length,
    afterInvalidation: rows.filter(resteApresInvalidation).length,
  };
}

function documentCourant(s) {
  return Boolean(
    s.currentR3 &&
      s.currentR2 &&
      s.currentR3.revision === s.currentR2.revision &&
      s.currentR3.documentRevision === s.documentRevision,
  );
}

function resteApresInvalidation(s) {
  return Boolean(
    s.started !== undefined &&
      s.status === "abandoned" &&
      s.intent === "eligibilite_et_prescription" &&
      s.firstR2 !== null &&
      s.currentR2 === null,
  );
}

function cartesDeSimulation(rows, parts) {
  const n = rows.length;
  return [
    {
      id: "S01",
      count: n,
      uniquePeople: null,
      uniquePeopleReason: "Clé de dédoublonnage des personnes indisponible",
    },
    carte("S02", parts.A + parts.B + parts.C, n),
    carte("S03", parts.hit, n),
    carte("S04", parts.abandonnes, n),
    carte("S05", parts.sansDocumentCourant, parts.eligible),
    carte("S06", parts.hit, n),
    carte("S07", parts.C, parts.eligible),
    carte("S08", parts.affiches, n),
  ];
}

function carte(id, count, base) {
  return {
    id,
    count,
    denominator: base,
    percent: base ? (100 * count) / base : null,
  };
}
