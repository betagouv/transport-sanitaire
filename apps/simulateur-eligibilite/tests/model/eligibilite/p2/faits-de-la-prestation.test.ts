// Les faits que la page de la prestation établit, à trois états : « oui »,
// « non », ou absent. `CONTRAT_REPONSES_FAITS.json` et son correctif disent ce
// qui donne chaque état.

import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import type { Answers } from "../../../../core/socle/questionnaire-engine";
import { EstablishAPreconisation } from "../../../../core/socle/simulation";

type Reponses = Answers<Questions>;

const valeur = (fait: keyof Faits, reponses: Reponses) =>
  (new EstablishAPreconisation(model).execute(reponses).faits as Faits)[fait]
    .value;

const SEUL: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "1_SEUL",
  "Q1.3": ["7_AUCUNE"],
  "Q1.4": "1_VEHICULE_PERSONNEL",
};
const motif = (q21: Questions["Q2.1"], autres: Reponses = {}): Reponses => ({
  ...SEUL,
  "Q2.1": q21,
  ...autres,
});

describe("la permission", () => {
  it.each([
    [
      "Q2.2.1.a la dit, pendant un séjour",
      motif("14_AUTRE", {
        "Q2.2.1": ["1_HOSPITALISATION"],
        "Q2.2.1.cadre": "1_ETABLISSEMENT",
        "Q2.2.1.a": "1_OUI",
      }),
      true,
    ],
    [
      "un autre motif, Q2.2.1 encore à venir",
      motif("1_CONSULTATION"),
      undefined,
    ],
  ] as const)("%s", (_, reponses, attendu) => {
    expect(valeur("fait_permission", reponses)).toBe(attendu);
  });
});

describe("l'événement sans soin", () => {
  it.each([
    ["une consultation, un soin ordinaire", motif("1_CONSULTATION"), undefined],
    [
      "une hospitalisation",
      motif("8_HOSPITALISATION", { "Q2.1.g": "1_ENTREE" }),
      undefined,
    ],
    ["l'autre motif, seul", motif("14_AUTRE"), undefined],
    ["Q2.1 pas encore validée", SEUL, undefined],
  ] as const)("%s", (_, reponses, attendu) => {
    expect(valeur("fait_evenement_sans_soin", reponses)).toBe(attendu);
  });
});

describe("le CAMSP", () => {
  it.each([
    [
      "un soin CAMSP ou CMPP coché en Q2.2.1.b",
      motif("1_CONSULTATION", {
        "Q2.2.1": ["0_AUCUNE"],
        "Q2.2.1.b": ["6_CAMSP"],
      }),
      true,
    ],
    ["un motif, Q2.2.1.b encore à venir", motif("1_CONSULTATION"), undefined],
  ] as const)("%s", (_, reponses, attendu) => {
    expect(valeur("fait_motif_camsp", reponses)).toBe(attendu);
  });
});

describe("l'hospitalisation", () => {
  it.each([
    ["une entrée", "1_ENTREE", true, true],
    ["une sortie", "2_SORTIE", true, true],
    ["une admission en HAD à domicile", "3_ADMISSION_HAD", undefined, false],
  ] as const)("%s", (_, sousType, hospitalisation, soins) => {
    const reponses = motif("8_HOSPITALISATION", { "Q2.1.g": sousType });
    expect(valeur("fait_hospitalisation", reponses)).toBe(hospitalisation);
    expect(valeur("fait_situation_soins_qualifiante", reponses)).toBe(soins);
  });

  it("une consultation, « déjà hospitalisé » écarté : ni séjour, ni soin qualifiant", () => {
    const reponses = motif("1_CONSULTATION", {
      "Q2.2.1": ["0_AUCUNE"],
      "Q2.2.1.b": ["0_AUCUN"],
    });
    expect(valeur("fait_hospitalisation", reponses)).toBe(false);
    expect(valeur("fait_situation_soins_qualifiante", reponses)).toBe(false);
  });

  it("garde celle que P1 prouve par une séance", () => {
    const chimio: Reponses = {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
      "Q1.2": ["1_PAS_AUTONOME"],
      "Q1.3": ["3_CHIMIOTHERAPIE"],
    };
    expect(valeur("fait_hospitalisation", chimio)).toBe(true);
  });
});
