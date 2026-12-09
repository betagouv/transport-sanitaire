import { ValidatedAnswer } from "../answers/validated-answers.vo.ts";
import type { AskedQuestion } from "../question/asked/question.vo.ts";
import type { Answers, Validated } from "../question/question.types.ts";
import { QuestionnaireDeclarationError } from "../questionnaire-declaration.error.ts";
import type {
  QuestionPosition,
  QuestionPositions,
} from "./question-positions.vo.ts";
import type { ReadAnswer } from "./reading.vo.ts";

type Parts = {
  readonly id: string;
  readonly at: QuestionPosition;
  readonly positions: QuestionPositions;
  readonly onPage: ReadonlyMap<string, AskedQuestion>;
  readonly validated: Validated;
  readonly answers: Answers;
};

export class GuardPlace {
  readonly id: string;
  readonly at: QuestionPosition;
  readonly validated: Validated;
  readonly #positions: QuestionPositions;
  readonly #onPage: ReadonlyMap<string, AskedQuestion>;
  readonly #answers: Answers;

  constructor({ id, at, positions, onPage, validated, answers }: Parts) {
    this.id = id;
    this.at = at;
    this.validated = validated;
    this.#positions = positions;
    this.#onPage = onPage;
    this.#answers = answers;
    Object.freeze(this);
  }

  reading({ own }: { readonly own: boolean }): ReadAnswer {
    return (id) => {
      const position = this.#positions.of(id);
      if (position === undefined) return given(id, this.#answers[id]);
      if (id === this.id && own) return given(id, this.#answers[id]);
      if (id === this.id) throw readsLater(this.id, id, own);
      if (this.#onPage.has(id)) return this.#onThePage(id);
      if (!before(position, this.at)) throw readsLater(this.id, id, own);
      if (position.page < this.at.page)
        return new ValidatedAnswer(id, this.validated[id]);
      return this.#onThePage(id);
    };
  }

  #onThePage(id: string): ValidatedAnswer {
    const asked = this.#onPage.get(id);
    if (!asked) return new ValidatedAnswer(id, undefined);
    const offered = asked.offeredValues();
    const answer = this.#answers[id];
    return new ValidatedAnswer(id, {
      ...(offered && { offered }),
      ...(answer !== undefined && { answer }),
    });
  }
}

function given(id: string, answer: Answers[string]): ValidatedAnswer {
  return new ValidatedAnswer(id, answer === undefined ? undefined : { answer });
}

function before(position: QuestionPosition, at: QuestionPosition): boolean {
  return (
    position.page < at.page ||
    (position.page === at.page && position.index < at.index)
  );
}

function readsLater(
  owner: string,
  id: string,
  own: boolean,
): QuestionnaireDeclarationError {
  return new QuestionnaireDeclarationError(
    own
      ? `Une incohérence de ${owner} lit ${id}, qui se pose après : déclare-la sur ${id}.`
      : `Une garde de ${owner} lit ${id}, qui ne se pose pas avant elle.`,
  );
}
