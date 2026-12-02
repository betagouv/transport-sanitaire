// Les lectures que donnent les entrées des conditions (`reading.factory.ts`) : la réponse
// d'une question, le jour, un fait, une cible. Chacune sait ce qu'elle lit, et
// donne les conditions qui la comparent.

import type { Box, Choice } from "../answers/given-answers.vo.ts";
import type { ValidatedAnswer } from "../answers/validated-answers.vo.ts";
import type { AnyQuestions } from "../question/question.types.ts";
import { LocalDateTime } from "./local-date-time.vo.ts";
import { type Condition, type Context, Reading } from "./reading.vo.ts";
import { Reads } from "./reads.vo.ts";

/** La réponse d'une question, telle que l'endroit la voit. */
export class AnswerReading<Given extends Answer> extends Reading<
  ValidatedAnswer<Given>
> {
  /** La réponse de la question `id`. */
  static of<Given extends Answer>(id: string): AnswerReading<Given> {
    return new AnswerReading(
      Reads.ofQuestion(id),
      (context) => context.answer(id) as ValidatedAnswer<Given>,
    );
  }

  /** La réponse est cette réponse possible. Sans réponse : non. */
  is(possibleAnswer: Choice<Given>): Condition {
    return this.compute((answer) => answer.is(possibleAnswer));
  }

  /** La réponse est l'une de ces réponses possibles. Sans réponse : non. */
  isOneOf(...possibleAnswers: readonly Choice<Given>[]): Condition {
    return this.compute((answer) => answer.isOneOf(...possibleAnswers));
  }

  /** La question n'a pas de réponse : pas encore, ou elle ne se pose pas. */
  isMissing(): Condition {
    return this.compute((answer) => !answer.hasAnswer());
  }

  /** La question a sa réponse. */
  isPresent(): Condition {
    return this.compute((answer) => answer.hasAnswer());
  }

  /** La question est validée : elle s'est posée, et sa réponse tient. */
  isValidated(): Condition {
    return this.compute((answer) => answer.isValidated());
  }

  /** Au moins une case est cochée. Sans réponse : non. */
  anyChecked(): Condition {
    return this.compute((answer) => answer.hasAnyChecked());
  }

  /** Cette case est cochée. Sans réponse : non. */
  checked(box: Box<Given>): Condition {
    return this.compute((answer) => answer.checked(box));
  }

  /** Cette réponse possible se proposait. */
  offered(possibleAnswer: Choice<Given> | Box<Given>): Condition {
    return this.compute((answer) => answer.offers(possibleAnswer));
  }

  /** La date répondue. Sans réponse, ou mal écrite, elle est illisible. */
  toDate(): DateReading {
    const date = this.compute(({ value }) =>
      LocalDateTime.parse(typeof value === "string" ? value : undefined),
    );
    return new DateReading(date.reads, (context) => date.in(context));
  }
}

/** Une date lue. Illisible, toute comparaison avec elle vaut « non ». */
export class DateReading extends Reading<LocalDateTime> {
  /** Aujourd'hui, à minuit, à Paris. */
  static today(): DateReading {
    return new DateReading(Reads.none(), (context) => context.today());
  }

  isBefore(other: DateReading): Condition {
    return this.computeWith(other, (a, b) => a.isBefore(b));
  }

  isAfter(other: DateReading): Condition {
    return this.computeWith(other, (a, b) => a.isAfter(b));
  }

  isAtOrBefore(other: DateReading): Condition {
    return this.computeWith(other, (a, b) => a.isAtOrBefore(b));
  }

  plusDays(days: number): DateReading {
    return this.shifted((date) => date.plusDays(days));
  }

  plusHours(hours: number): DateReading {
    return this.shifted((date) => date.plusHours(hours));
  }

  startOfDay(): DateReading {
    return this.shifted((date) => date.startOfDay());
  }

  private shifted(shift: (date: LocalDateTime) => LocalDateTime): DateReading {
    return new DateReading(this.reads, (context) => shift(this.in(context)));
  }
}

/**
 * Un fait, tel qu'une condition le lit. Le moteur de décision le fournit
 * (`Fait`) : ce moteur ne le connaît que par ce qu'il en lit.
 */
export type ReadFait<Of extends boolean | number | string> = {
  readonly value: Of | undefined;
  isInconnu(): boolean;
};

/**
 * Une cible, telle qu'une condition la lit. Le moteur de décision la fournit
 * (`Cible`).
 */
export type ReadCible<Of extends boolean | string> = {
  readonly value: Of | null | undefined;
  isInconnue(): boolean;
  isSansObjet(): boolean;
};

/**
 * Un fait, tel que les réponses de l'endroit le donnent. `Read` : le fait du
 * modèle, que la lecture donne tel quel.
 */
export class FaitReading<
  Read extends ReadFait<boolean | number | string>,
> extends Reading<Read> {
  static of<Read extends ReadFait<boolean | number | string>>(
    nom: string,
  ): FaitReading<Read> {
    return new FaitReading(
      Reads.ofFait(nom),
      (context) => context.fait(nom) as Read,
    );
  }

  isOui(): Condition {
    return this.compute(({ value }) => value === true);
  }

  isNon(): Condition {
    return this.compute(({ value }) => value === false);
  }

  isInconnu(): Condition {
    return this.compute((fait) => fait.isInconnu());
  }

  /** Le fait vaut ce nombre ou ce texte. */
  is(value: FaitValueOf<Read>): Condition {
    return this.compute((fait) => fait.value === value);
  }
}

/**
 * Une cible, telle que les règles la donnent sur les faits de l'endroit.
 * `Read` : la cible du modèle, que la lecture donne telle quelle.
 */
export class CibleReading<
  Read extends ReadCible<boolean | string>,
  FaitNom extends string,
> extends Reading<Read> {
  readonly #nom: string;

  private constructor(nom: string, evaluate: (context: Context) => Read) {
    super(Reads.ofCible(nom), evaluate);
    this.#nom = nom;
  }

  static of<Read extends ReadCible<boolean | string>, FaitNom extends string>(
    nom: string,
  ): CibleReading<Read, FaitNom> {
    return new CibleReading(nom, (context) => context.cible(nom) as Read);
  }

  /**
   * La cible, si ce fait valait « oui ». Une garde ne suppose une partie finie
   * que pour lire une règle qui attend sa fin : le commentaire dit pourquoi.
   */
  assuming(fait: FaitNom): CibleReading<Read, FaitNom> {
    const nom = this.#nom;
    return new CibleReading(
      nom,
      (context) => context.cibleAssuming(nom, fait) as Read,
    );
  }

  isOui(): Condition {
    return this.compute(({ value }) => value === true);
  }

  isNon(): Condition {
    return this.compute(({ value }) => value === false);
  }

  /** La cible vaut cette constante. */
  is(value: CibleValueOf<Read>): Condition {
    return this.compute((cible) => cible.value === value);
  }

  /**
   * `value`, qui ne compte que quand cette cible vaut l'une de `values` : la
   * branche que choisit celui qui l'affiche (`onBranch`).
   */
  branch<Branched>(
    values: readonly CibleValueOf<Read>[],
    value: Reading<Branched>,
  ): Reading<Branched> {
    return value.onBranch(this.#nom, values);
  }

  /** Il manque un fait pour la calculer. */
  isInconnue(): Condition {
    return this.compute((cible) => cible.isInconnue());
  }

  /** Elle ne s'applique pas à ces faits. */
  isSansObjet(): Condition {
    return this.compute((cible) => cible.isSansObjet());
  }
}

// ---- implémentation ----

type Answer = AnyQuestions[string];

type FaitValueOf<Read> = Read extends ReadFait<infer Of> ? Of : never;
type CibleValueOf<Read> = Read extends ReadCible<infer Of> ? Of : never;
