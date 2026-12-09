import type { CerfaDto, CerfaMapping } from "./cerfa/index.ts";
import type { AnyCibles, DecisionGraphData } from "./decision-engine/index.ts";
import type {
  AnyQuestions,
  GivenAnswers,
  QuestionnairePart,
  Reading,
  Reads,
  ValidatedAnswers,
} from "./questionnaire-engine/index.ts";

import type { Relevance } from "./relevance/index.ts";
import type { Seed } from "./simulation/index.ts";

export type Intent = "check" | "prescribe";

type UnknownIntent = null;

type NoComplement = null;

export type AnyFaits = Readonly<Record<string, unknown>>;

export type AnyDocuments = Readonly<Record<string, CerfaDto>>;

export type CoreModel<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
  FirstReading = unknown,
  CerfaReading = unknown,
  Documents extends AnyDocuments = AnyDocuments,
  Resultat = unknown,
> = {
  preconisation: {
    faits: (
      answers: GivenAnswers<Questions>,
      validated: ValidatedAnswers<Questions>,
      relevance?: Relevance,
    ) => Faits;
    cibles: (faits: Faits) => Cibles;
    reads: ReadonlyMap<string, Reads>;
  };
  questionnaire: readonly QuestionnairePart<Questions, undefined>[];
  complement: QuestionnairePart<Questions, Cibles>;
  seeds: () => Promise<readonly Seed<Questions, Cibles>[]>;
  decision?: {
    graph: DecisionGraphData;
    imposed: readonly (keyof Faits & string)[];
    faits: (validated: ValidatedAnswers<Questions>) => Faits;
  };
  result: {
    reading: Reading<FirstReading>;
    compute?: (reading: FirstReading) => Promise<Resultat>;
  };
  cerfa: {
    document: Reading<(keyof Documents & string) | null>;
    values: { readonly [Key in keyof Documents]: CerfaMapping<Documents[Key]> };
    title: Reading<string>;
    pendingTitle?: Reading<string>;
    reading: Reading<CerfaReading>;
    startLabel: Reading<string | NoComplement>;
    measured?: Readonly<Record<string, string>>;
  };
  intent?: Reading<Intent | UnknownIntent>;
  relevance?: Relevance;
};

export type SimulationModel<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
> = Pick<
  CoreModel<Questions, Faits, Cibles>,
  "preconisation" | "questionnaire" | "complement" | "seeds" | "relevance"
>;

export type CoreModelDeclaration<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
  FirstReading = unknown,
  CerfaReading = unknown,
  Documents extends AnyDocuments = AnyDocuments,
  Resultat = unknown,
> = Omit<
  CoreModel<
    Questions,
    Faits,
    Cibles,
    FirstReading,
    CerfaReading,
    Documents,
    Resultat
  >,
  "relevance"
>;
