import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";
import {
  EstablishAPreconisation,
  Simulation,
} from "../../../../core/socle/simulation";
import { model as frontModel } from "../../../../front/models/eligibilite";

type Reponses = Answers<Questions>;

const pages = Questionnaire.pagesOf(model.questionnaire);
const pageDe = (id: string) => {
  const page = pages.find((candidate) => candidate.id === id);
  if (page === undefined) throw new Error(`Page inconnue : ${id}`);
  return page;
};
const LIRE = (reponses: Reponses) =>
  new Questionnaire(pages, model.relevance).readWith(reponses);

const MINEUR: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["8_MINEUR_SOINS_CONTINUS"],
  "Q2.1": "1_CONSULTATION",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};

const REPONDU: Reponses = { ...MINEUR, "Q2.2.4": "1_OUI" };

describe("Avis périmé ou hors contexte, sans révision ni contexte de preuve dans l'application", () => {
  it('Avis périmé ou hors contexte {"revision":"r0"} : couvert par « Retour en Q1.3, avis invalidé »', () => {
    const apres = LIRE(REPONDU).commit(pageDe("P1/3"), {
      "Q1.3": ["7_AUCUNE"],
    });

    expect(apres).not.toHaveProperty("Q2.2.4");
    expect(LIRE(apres).validated.toJSON()).not.toHaveProperty("Q2.2.4");
  });

  it('Avis périmé ou hors contexte {"contextKey":"patient/retour"} : le changement de patient efface la réponse', () => {
    const apres = LIRE(REPONDU).commit(pageDe("P1/1"), {
      "Q1.1": "2_AVEC_UN_PROCHE",
    });
    const nouvelle = Simulation.start(frontModel.core);

    expect(apres).not.toHaveProperty("Q2.2.4");
    expect(nouvelle.answers).not.toHaveProperty("Q2.2.4");
  });

  it('Avis périmé ou hors contexte {"validated":false} : une réponse non validée n\'établit aucune reconnaissance', () => {
    const reponses: Reponses = {
      ...REPONDU,
      "Q2.1": "8_HOSPITALISATION",
      "Q2.1.g": "1_ENTREE",
      "Q2.13.depart": "1_DOMICILE",
    };
    const faits = new EstablishAPreconisation(model).execute(reponses).faits;

    expect(LIRE(reponses).validated.toJSON()).not.toHaveProperty("Q2.2.4");
    expect(faits.fait_mineur_soins_prolonges_reconnus.value).toBeUndefined();
  });
});
