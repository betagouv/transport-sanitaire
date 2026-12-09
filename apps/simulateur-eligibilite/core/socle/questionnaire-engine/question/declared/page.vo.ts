import type { Condition } from "../../conditions/reading.vo.ts";
import { QuestionnaireDeclarationError } from "../../questionnaire-declaration.error.ts";
import type { Answer, AnyQuestions } from "../question.types.ts";
import type { DeclaredQuestion } from "./question.vo.ts";

export class DeclaredPage<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Declared extends AnyDeclared<Questions, Cibles, Faits> = AnyDeclared<
    Questions,
    Cibles,
    Faits
  >,
> {
  readonly id: string;
  readonly questions: readonly Declared[];

  constructor(id: string, questions: readonly Declared[]) {
    this.id = id;
    this.questions = questions;
  }

  appliesWhen(
    condition: Condition,
  ): DeclaredPage<Questions, Cibles, Faits, Declared> {
    const questions = this.questions.map(
      (question) => question.appliesWhen(condition) as Declared,
    );
    return new DeclaredPage(this.id, questions);
  }

  mattersWhile(
    condition: Condition,
  ): DeclaredPage<Questions, Cibles, Faits, Declared> {
    const questions = this.questions.map(
      (question) => question.mattersWhile(condition) as Declared,
    );
    return new DeclaredPage(this.id, questions);
  }
}

export function page<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
  Declared extends readonly AnyDeclared<Questions, Cibles, Faits>[],
>(
  id: string,
  ...questions: Declared & readonly AnyDeclared<Questions, Cibles, Faits>[]
): DeclaredPage<Questions, Cibles, Faits, Declared[number]> {
  const ids = questions.map((question) => question.id);
  questions.forEach((question, rang) => {
    for (const { question: parent } of question.places)
      if (ids.lastIndexOf(parent) >= rang)
        throw new QuestionnaireDeclarationError(
          `${question.id} s'affiche sous ${parent}, qui ne la précède pas sur la page ${id}.`,
        );
  });
  return new DeclaredPage(id, questions);
}

export function afterLock<
  Part extends {
    readonly pages: readonly {
      readonly id: string;
      readonly questions: unknown;
    }[];
  },
>(part: Part): Part {
  const pages = part.pages.map(({ id, questions }) => ({
    id,
    questions,
    afterLock: true as const,
  }));
  return { ...part, pages } as Part;
}

type AnyDeclared<
  Questions extends AnyQuestions,
  Cibles,
  Faits,
> = DeclaredQuestion<Questions, Cibles, Faits, object, string, Answer>;
