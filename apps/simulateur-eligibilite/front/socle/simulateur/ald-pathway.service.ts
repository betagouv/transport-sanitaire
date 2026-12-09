import type { Simulation } from "../../../core/socle/simulation";
import { type AldVerdict, EventName } from "../analytics";
import type { AldIndicator, Model } from "../model.types";

export type AldPathway = {
  verdict: AldVerdict;
  pages: number;
  questions: number;
};

export class AldPathwayService {
  readonly #model: Model;

  constructor(model: Model) {
    this.#model = model;
  }

  of(simulation: Simulation): AldPathway | null {
    const indicator = this.#model.aldIndicator;
    if (!indicator) return null;
    const context = simulation.resultContext(new Date());
    if (!indicator.counted.in(context)) return null;
    const { pages, questions } = this.#countOf(indicator, simulation);
    const caisse = indicator.caisse.in(context);
    return {
      verdict:
        EventName[
          AldPathwayService.#verdictOf(
            caisse,
            pages,
            questions,
            indicator.limit,
          )
        ],
      pages,
      questions,
    };
  }

  #countOf({ parts, subFields = [] }: AldIndicator, simulation: Simulation) {
    const counted = new Set(
      this.#model.core.questionnaire
        .filter((part) => parts.includes(part.id))
        .flatMap((part) => part.pages.map((page) => page.id)),
    );
    const pages = simulation.pages().filter((page) => counted.has(page.id));
    const notCounted = new Set(subFields);
    const questions = pages
      .flatMap((page) => simulation.questionsOn(page))
      .filter((question) => !notCounted.has(question.id)).length;
    return { pages: pages.length, questions };
  }

  static #verdictOf(
    caisse: boolean,
    pages: number,
    questions: number,
    limit: number,
  ): VerdictName {
    if (caisse) return "aldCaisse";
    if (pages > limit) return "aldTooManyPages";
    if (questions > limit) return "aldTooManyQuestions";
    return "aldWithinTarget";
  }
}

type VerdictName =
  | "aldWithinTarget"
  | "aldTooManyPages"
  | "aldTooManyQuestions"
  | "aldCaisse";
