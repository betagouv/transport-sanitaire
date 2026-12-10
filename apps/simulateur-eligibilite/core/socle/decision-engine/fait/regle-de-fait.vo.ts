import {
  type Answer,
  type Box,
  type Choice,
  type Condition,
  type Context,
  Reading,
  type Reads,
  type ValidatedAnswer,
} from "../../questionnaire-engine/index.ts";

import { Fait } from "./fait.vo.ts";

export type PassesOn = undefined;

export class RegleDeFait extends Reading<Fait | PassesOn> {}

export type Etat = "oui" | "non" | "inconnu";

export type AnswerOf<Given extends Answer> = Reading<ValidatedAnswer<Given>> & {
  offered(possibleAnswer: Choice<Given> | Box<Given>): Condition;
  checked(box: Box<Given>): Condition;
};

export const regles = {
  ouiSi: (condition: Condition, raison?: string) =>
    regle("oui", condition, raison),
  nonSi: (condition: Condition, raison?: string) =>
    regle("non", condition, raison),
  inconnuSi: (condition: Condition, raison?: string) =>
    regle("inconnu", condition, raison),
  nonSiEcartee: <Given extends Answer>(
    answer: AnswerOf<Given>,
    box: Box<Given>,
    raison = `« ${box} » proposée, non cochée.`,
  ) => regle("non", answer.offered(box).and(answer.checked(box).not()), raison),
};

export function uneRegle(): typeof regles {
  return regles;
}

function citation(reads: Reads, context: Context): string {
  return [
    ...reads.questions.map((id) => cited(id, context.answer(id).value)),
    ...reads.faits.map((nom) => citedFait(nom, context.fait(nom) as Fait)),
  ].join(", ");
}

function regle(etat: Etat, condition: Condition, raison?: string) {
  return new RegleDeFait(condition.reads, (context) =>
    condition.in(context)
      ? Fait[etat](provenance(citation(condition.reads, context), raison))
      : undefined,
  );
}

function provenance(cites: string, raison: string | undefined): string {
  const cite = cites === "" ? "" : `${cites}.`;
  return [cite, raison ?? ""].filter((part) => part !== "").join(" ");
}

function cited(id: string, value: unknown): string {
  if (value === undefined) return `${id} : sans réponse`;
  if (Array.isArray(value) && value.length === 0)
    return `${id} : aucune case cochée`;
  return `${id} : « ${formatted(value)} »`;
}

function citedFait(nom: string, fait: Fait<boolean | number | string>): string {
  if (fait.isInconnu()) return `${nom} : inconnu`;
  const value =
    fait.value === true ? "oui" : fait.value === false ? "non" : fait.value;
  return `${nom} : « ${value} »`;
}

function formatted(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "oui" : "non";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
