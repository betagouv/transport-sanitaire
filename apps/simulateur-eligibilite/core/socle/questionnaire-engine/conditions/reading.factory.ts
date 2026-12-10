import type {
  AnswerOfRef,
  AnyQuestions,
  QuestionRef,
} from "../question/question.types.ts";
import { QuestionId } from "../question/question-id.vo.ts";
import {
  AnswerReading,
  CibleReading,
  DateReading,
  FaitReading,
  type ReadCible,
  type ReadFait,
} from "./given-readings.vo.ts";
import { type Context, Reading } from "./reading.vo.ts";
import { Reads } from "./reads.vo.ts";

export class ReadingFactory<
  Questions extends AnyQuestions,
  Faits = undefined,
  Cibles = undefined,
> {
  readonly all = Reading.all;

  question<Ref extends QuestionRef<Questions>>(question: Ref) {
    return {
      answer: () =>
        AnswerReading.of<AnswerOfRef<Questions, Ref>>(
          QuestionId.of(question).value,
        ),
    };
  }

  fait<Nom extends keyof Faits & string>(nom: Nom) {
    return FaitReading.of<FaitOf<Faits[Nom]>>(nom);
  }

  cible<Nom extends keyof Cibles & string>(nom: Nom) {
    return CibleReading.of<CibleOf<Cibles[Nom]>, keyof Faits & string>(nom);
  }

  faits<Nom extends keyof Faits & string>(...noms: Nom[]) {
    return named<Pick<Faits, Nom>>(noms, Reads.ofFait, (context, nom) =>
      context.fait(nom),
    );
  }

  cibles<Nom extends keyof Cibles & string>(...noms: Nom[]) {
    return named<Pick<Cibles, Nom>>(noms, Reads.ofCible, (context, nom) =>
      context.cible(nom),
    );
  }

  today() {
    return DateReading.today();
  }
}

function named<Of>(
  noms: readonly string[],
  reads: (nom: string) => Reads,
  read: (context: Context, nom: string) => unknown,
): Reading<Of> {
  return new Reading(
    Reads.union(...noms.map(reads)),
    (context) =>
      Object.fromEntries(noms.map((nom) => [nom, read(context, nom)])) as Of,
  );
}

type FaitOf<Read> =
  Read extends ReadFait<boolean | number | string> ? Read : never;
type CibleOf<Read> = Read extends ReadCible<boolean | string> ? Read : never;
