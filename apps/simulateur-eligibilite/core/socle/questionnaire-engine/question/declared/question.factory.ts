import type { Pipeline } from "../asked/context.vo.ts";
import type { AnyQuestions, ReadByObject } from "../question.types.ts";
import { DeclaredMultipleChoice, DeclaredSingleChoice } from "./choices.vo.ts";
import { Inconsistencies } from "./inconsistencies.vo.ts";
import {
  DeclaredAddress,
  DeclaredCheckbox,
  DeclaredDate,
  DeclaredNumber,
  DeclaredText,
} from "./inputs.vo.ts";
import { DeclaredPossibleAnswers } from "./possible-answer.vo.ts";
import type { CommonSettings } from "./settings.types.ts";

export class QuestionFactory<
  Questions extends AnyQuestions = ReadByObject,
  Faits = undefined,
  Cibles = undefined,
> {
  readonly #pipeline: Pipeline<Faits, Cibles>;

  constructor(model: Pipeline<Faits, Cibles> = {}) {
    this.#pipeline = { faits: model.faits, cibles: model.cibles };
  }

  singleChoice<Id extends string>(id: Id, label: string) {
    return new DeclaredSingleChoice<Questions, Cibles, Faits, never, Id>(
      this.#settings(id, label),
      { possibleAnswers: DeclaredPossibleAnswers.of({}) },
    );
  }

  multipleChoice<Id extends string>(id: Id, label: string) {
    return new DeclaredMultipleChoice<Questions, Cibles, Faits, never, Id>(
      this.#settings(id, label),
      { possibleAnswers: DeclaredPossibleAnswers.of({}), incompatible: [] },
    );
  }

  text<Id extends string>(id: Id, label: string) {
    return this.#written(id, label, "text");
  }

  longText<Id extends string>(id: Id, label: string) {
    return this.#written(id, label, "long text");
  }

  date<Id extends string>(id: Id, label: string) {
    return this.#dated(id, label, "date");
  }

  datetime<Id extends string>(id: Id, label: string) {
    return this.#dated(id, label, "datetime");
  }

  number<Id extends string>(id: Id, label: string) {
    return new DeclaredNumber<Questions, Cibles, Faits, Id>(
      this.#settings(id, label),
      {},
    );
  }

  checkbox<Id extends string>(id: Id, label: string, box?: string) {
    return new DeclaredCheckbox<Questions, Cibles, Faits, Id>(
      this.#settings(id, label),
      { box },
    );
  }

  address<Id extends string>(id: Id, label: string) {
    return new DeclaredAddress<Questions, Cibles, Faits, Id>(
      this.#settings(id, label),
      {},
    );
  }

  #written<Id extends string>(
    id: Id,
    label: string,
    kind: "text" | "long text",
  ) {
    return new DeclaredText<Questions, Cibles, Faits, Id>(
      this.#settings(id, label),
      { kind },
    );
  }

  #dated<Id extends string>(id: Id, label: string, kind: "date" | "datetime") {
    return new DeclaredDate<Questions, Cibles, Faits, Id>(
      this.#settings(id, label),
      { kind },
    );
  }

  #settings(
    id: string,
    label: string,
  ): CommonSettings<Questions, Cibles, Faits> {
    return {
      id,
      label,
      pipeline: this.#pipeline,
      conditions: [],
      inconsistencies: Inconsistencies.none(),
      dependsOn: [],
    };
  }
}
