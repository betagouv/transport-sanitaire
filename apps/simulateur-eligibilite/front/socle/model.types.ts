import type { ComponentType, ReactNode } from "react";
import type { AnyCibles } from "../../core/socle/decision-engine";
import type {
  AnyDocuments,
  AnyFaits,
  CoreModel,
  Intent,
} from "../../core/socle/model.types";
import type {
  AnyQuestions,
  Reading,
} from "../../core/socle/questionnaire-engine";

import type {
  Mode,
  TransportComposition,
} from "../../shared/analytics/analytics-event.constants";
import type { TypographicFieldId } from "../../shared/analytics/typographic-fields.constants";
import type {
  MissingFactInJournal,
  NotApplicableInJournal,
  ResultCodes,
} from "./analytics";
import type { Cerfa } from "./cerfa";

export type {
  Intent,
  MissingFactInJournal,
  Mode,
  NotApplicableInJournal,
  ResultCodes,
  TransportComposition,
  TypographicFieldId,
};

export type ResultatProps<Reading = unknown> = {
  readonly reading: Reading;
};

export type FirstResultOrPromiseThatNeverRejects =
  | FirstResult
  | Promise<FirstResult>;

export type FirstResult = {
  title: string;
  intro?: ReactNode;
  body?: ReactNode;
  sheet?: Sheet;
  label?: string;
  tone?: "refusal";
  terminal?: boolean;
};

export type Sheet = {
  title: string;
  preamble?: ReactNode;
  intro?: ReactNode;
  body: ReactNode;
  footer?: ReactNode;
};

export type CerfaInput<Reading = unknown> = ResultatProps<Reading> & {
  readonly completedAt: Date;
};

export type Feedback = {
  url: string;
  label: string;
};

export type Model<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
  FirstReading = unknown,
  CerfaReading = unknown,
  Documents extends AnyDocuments = AnyDocuments,
> = {
  core: CoreModel<
    Questions,
    Faits,
    Cibles,
    FirstReading,
    CerfaReading,
    Documents
  >;
  version: string;
  result: {
    title: string;
    content: (
      props: ResultatProps<FirstReading>,
    ) => FirstResultOrPromiseThatNeverRejects;
  };
  cerfa: {
    places: { readonly [Key in keyof Documents]: Cerfa<Documents[Key]> };
    Resultat: ComponentType<ResultatProps<CerfaReading>>;
    standIn?: (props: CerfaInput<CerfaReading>) => ReactNode;
    printLabel: string;
    downloadLabel: string;
  };
  resultCodes?: Reading<ResultCodes>;
  feedback?: Feedback;
  aldIndicator?: AldIndicator;
};

export type AldIndicator = {
  parts: readonly string[];
  limit: number;
  subFields?: readonly string[];
  counted: Reading<boolean>;
  caisse: Reading<boolean>;
};
