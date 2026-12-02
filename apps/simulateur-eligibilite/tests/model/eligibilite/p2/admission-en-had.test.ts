// L'admission en HAD que le trajet établit déjà (v10.2.3, réutilisation 01) :
// un séjour en établissement, le retour au domicile pour commencer la HAD, et
// le départ de cet établissement. Q2.13.admission_had demande ce seul départ :
// « Oui » établit l'exception sans Q2.5 ni Q2.6, « Non » ne déduit rien.

import { describe, expect, it } from "vitest";
import { model as metier } from "../../../../core/models/eligibilite";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import type { Answers } from "../../../../core/socle/questionnaire-engine";
import {
  EstablishAPreconisation,
  Simulation,
} from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";

type Reponses = Answers<Questions>;

const posees = (simulation: Simulation) =>
  simulation
    .pages()
    .flatMap((page) => simulation.questionsOn(page).map(({ id }) => id));
const avantLeVerrou = (reponses: Reponses) =>
  posees(Simulation.resume(model.core, reponses));
const apresLeVerrou = (reponses: Reponses) =>
  posees(Simulation.resume(model.core, reponses).lock());
const preconisation = (reponses: Reponses) =>
  new EstablishAPreconisation(metier).execute(reponses);
const admissionEnHad = (reponses: Reponses) =>
  (preconisation(reponses).faits as Faits)
    .fait_exception_article80_admission_had.value;
const cibles = (reponses: Reponses) =>
  Object.fromEntries(
    Object.entries(preconisation(reponses).cibles).map(([nom, cible]) => [
      nom,
      cible.value,
    ]),
  );

// Un patient hospitalisé en établissement, hors permission, qui rentre au
// domicile pour commencer une HAD : seul le départ manque.
const ADMISSION: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "8_HOSPITALISATION",
  "Q2.1.g": "3_ADMISSION_HAD",
  "Q2.2.1": ["1_HOSPITALISATION"],
  "Q2.2.1.cadre": "1_ETABLISSEMENT",
  "Q2.2.1.a": "2_NON",
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};
const DEPART_CONFIRME: Reponses = {
  ...ADMISSION,
  "Q2.13.admission_had": "1_OUI",
};
const DEPART_ECARTE: Reponses = {
  ...ADMISSION,
  "Q2.13.admission_had": "2_NON",
};
// Le même dossier, qualifié en entier par Q2.5 et la réponse possible 10 de
// Q2.6.
const QUALIFIE: Reponses = {
  ...DEPART_ECARTE,
  "Q2.5": "2_AUTRE_DEPLACEMENT",
  "Q2.6": ["10_ADMISSION_HAD"],
};

describe("le départ d'une admission en HAD", () => {
  it("se demande une fois, avant Q2.5", () => {
    const questions = avantLeVerrou(ADMISSION);

    expect(questions.filter((id) => id === "Q2.13.admission_had")).toHaveLength(
      1,
    );
    expect(questions).not.toContain("Q2.5");
  });

  it("confirmé, il établit l'admission sans Q2.5 ni Q2.6", () => {
    expect(avantLeVerrou(DEPART_CONFIRME).slice(-3)).toEqual([
      "Q2.3.1",
      "Q2.3.2",
      "Q2.13.admission_had",
    ]);
    expect(admissionEnHad(DEPART_CONFIRME)).toBe(true);
  });

  it("confirmé, il donne le résultat et le complément du dossier qualifié en entier", () => {
    expect(cibles(DEPART_CONFIRME)).toEqual(cibles(QUALIFIE));
    expect(cibles(DEPART_CONFIRME).cible_issue_id).toBe("ISSUE_PMT");
    expect(apresLeVerrou(DEPART_CONFIRME)).toEqual(apresLeVerrou(QUALIFIE));
  });

  it("écarté, il ne déduit rien : Q2.5 puis Q2.6 se posent", () => {
    expect(avantLeVerrou(DEPART_ECARTE).slice(-3)).toEqual([
      "Q2.13.admission_had",
      "Q2.5",
      "Q2.6",
    ]);
    expect(admissionEnHad(DEPART_ECARTE)).toBeUndefined();
  });
});

describe("ce qui n'établit pas l'admission en HAD", () => {
  it.each<[string, Reponses]>([
    [
      "un séjour déjà en HAD",
      { ...ADMISSION, "Q2.2.1.cadre": "2_HAD", "Q2.2.1.a": undefined },
    ],
    [
      "une admission sans séjour coché",
      { ...ADMISSION, "Q2.2.1": ["0_AUCUNE"], "Q2.2.1.cadre": undefined },
    ],
    ["une sortie simple", { ...ADMISSION, "Q2.1.g": "2_SORTIE" }],
    ["une permission", { ...ADMISSION, "Q2.2.1.a": "1_OUI" }],
  ])("%s : le départ ne se demande pas", (_, reponses) => {
    expect(avantLeVerrou(reponses)).not.toContain("Q2.13.admission_had");
    expect(admissionEnHad(reponses)).not.toBe(true);
  });

  it("un retour arrière sur le cadre du séjour retire la déduction", () => {
    const corrige: Reponses = { ...DEPART_CONFIRME, "Q2.2.1.cadre": "2_HAD" };

    expect(avantLeVerrou(corrige)).not.toContain("Q2.13.admission_had");
    expect(admissionEnHad(corrige)).not.toBe(true);
  });
});
