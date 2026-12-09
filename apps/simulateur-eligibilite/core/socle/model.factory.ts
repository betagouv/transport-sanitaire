import type { AnyCibles } from "./decision-engine/index.ts";
import type {
  AnyDocuments,
  AnyFaits,
  CoreModel,
  CoreModelDeclaration,
} from "./model.types.ts";
import {
  type AnyQuestions,
  Questionnaire,
  Reads,
} from "./questionnaire-engine/index.ts";
import { Relevance } from "./relevance/index.ts";

export class CoreModelFactory {
  static define<
    Questions extends AnyQuestions,
    Faits extends AnyFaits,
    Cibles extends AnyCibles,
    FirstReading,
    CerfaReading,
    Documents extends AnyDocuments,
    Resultat = unknown,
  >(
    model: CoreModelDeclaration<
      Questions,
      Faits,
      Cibles,
      FirstReading,
      CerfaReading,
      Documents,
      Resultat
    >,
  ): CoreModel<
    Questions,
    Faits,
    Cibles,
    FirstReading,
    CerfaReading,
    Documents,
    Resultat
  > {
    const untyped = model as unknown as CoreModelDeclaration;
    const { decision } = untyped;
    if (!decision) return model;
    const relevance = new Relevance({
      graph: decision.graph,
      pages: [
        ...Questionnaire.pagesOf(untyped.questionnaire),
        ...untyped.complement.pages,
      ],
      faits: {
        reads: untyped.preconisation.reads,
        imposed: decision.imposed,
        of: decision.faits,
      },
      shown: CoreModelFactory.#shown(untyped),
    });
    return { ...model, relevance };
  }

  static #shown({
    result,
    cerfa,
    intent,
  }: Pick<CoreModelDeclaration, "result" | "cerfa" | "intent">): Reads {
    const readings = [
      result.reading,
      cerfa.document,
      cerfa.title,
      ...(cerfa.pendingTitle ? [cerfa.pendingTitle] : []),
      cerfa.reading,
      cerfa.startLabel,
      ...(intent ? [intent] : []),
    ];
    return Reads.union(...readings.map((reading) => reading.reads));
  }
}
