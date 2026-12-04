// Les documents de R3 : le gabarit de chaque support, son titre et le texte de
// R3, recopiés de `CONTRAT_RENDU_DOCUMENTAIRE.json` (v10.1.3). Les trois se
// remplissent : `s3141-rempli.test.ts`, `s3138g-rempli.test.ts`,
// `s3139h-rempli.test.ts`.

import { describe, expect, it } from "vitest";
import { R3 } from "../../../../core/models/eligibilite/r3/r3.service";
import { ENDROITS } from "../../../../front/models/eligibilite/r3/documents";
import { lu } from "../r2/traces-du-prescripteur";

const PRESCRIPTION = "Prescription préremplie prête à imprimer";
const ACCORD_PREALABLE =
  "Demande d’accord préalable préremplie prête à imprimer";

describe("le document de R3", () => {
  it.each([
    ["S3138g", "prescription-medicale-de-transport"],
    ["S3139h", "demande-d-accord-prealable"],
    ["S3141", "prescription-de-permission-de-sortie"],
  ] as const)("du support %s se nomme %s", (support, nom) => {
    const document = lu(R3.document, { cible_support_id: support });

    expect(document && ENDROITS[document].fileName).toBe(nom);
  });

  it.each([
    ["AUCUN", "AUCUN"],
    ["sans support", undefined],
    ["sans objet", null],
  ] as const)("%s, il n'y en a pas", (_cas, support) => {
    expect(lu(R3.document, { cible_support_id: support })).toBeNull();
  });
});

describe("le titre de R3", () => {
  it.each([
    ["ISSUE_PMT", PRESCRIPTION],
    ["ISSUE_S3141", PRESCRIPTION],
    ["ISSUE_DAP_SANS_URGENCE", ACCORD_PREALABLE],
    ["ISSUE_DAP_URGENCE_ATTESTEE", ACCORD_PREALABLE],
    [
      "ISSUE_DAP_ETRANGER_A_EXAMINER",
      "Demande d’examen préremplie prête à imprimer",
    ],
  ] as const)("de %s est « %s »", (issue, titre) => {
    expect(lu(R3.titre, { cible_issue_id: issue })).toBe(titre);
  });

  it.each([
    ["ISSUE_PMT", "Prescription préremplie"],
    ["ISSUE_DAP_SANS_URGENCE", "Demande d’accord préalable préremplie"],
    ["ISSUE_DAP_ETRANGER_A_EXAMINER", "Demande d’examen préremplie"],
  ] as const)("de %s, pas encore prêt, est « %s »", (issue, titre) => {
    expect(lu(R3.titreEnAttente, { cible_issue_id: issue })).toBe(titre);
  });
});
