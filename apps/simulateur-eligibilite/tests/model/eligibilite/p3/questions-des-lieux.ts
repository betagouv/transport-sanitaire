import { model } from "../../../../core/models/eligibilite";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import {
  type Answers,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";

import { ciblesValant } from "../r2/traces-du-prescripteur";

export type Reponses = Answers<Questions>;

export const ALLER: Reponses = { "Q3.1.1": 1, "Q3.1.2": "1_ALLER" };
export const RETOUR: Reponses = { "Q3.1.1": 1, "Q3.1.2": "2_RETOUR" };
export const ADRESSE = {
  street: "1 rue de la Paix",
  postalCode: "75002",
  city: "Paris",
};

export function posees(pageId: string, reponses: Reponses, cibles = PMT) {
  const pages = model.complement.pages;
  const page = pages.find(({ id }) => id === pageId);
  if (!page) throw new Error(`${pageId} n'existe pas`);
  return new Questionnaire(pages).readWith(reponses, cibles).questionsOn(page);
}

export function ids(pageId: string, reponses: Reponses) {
  return posees(pageId, reponses).map(({ id }) => id);
}

export function posee(pageId: string, id: keyof Questions, reponses: Reponses) {
  const trouvee = posees(pageId, reponses).find((q) => q.id === id);
  if (!trouvee) throw new Error(`${id} ne se pose pas`);
  return trouvee;
}

export function rappel(
  pageId: string,
  id: keyof Questions,
  reponses: Reponses,
) {
  return posee(pageId, id, reponses).reminder;
}

export function reponsesPossiblesDe(
  pageId: string,
  id: keyof Questions,
  reponses: Reponses,
) {
  const question = posee(pageId, id, reponses);
  return question.kind === "single choice"
    ? question.possibleAnswers.map(({ value }) => value)
    : [];
}

const PMT = ciblesValant({ cible_support_id: "S3138g" });
