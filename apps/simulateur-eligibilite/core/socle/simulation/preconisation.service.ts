// La préconisation : les faits de réponses, puis leurs cibles. Seules les
// parties d'avant le verrou la font. Ses faits lisent aussi les questions
// validées : une réponse possible qui ne s'est pas proposée n'a pas été
// refusée.
//
// Un service : la simulation s'en sert à chaque étape et pour verrouiller, les
// use cases sur des réponses données d'un coup.

import type { AnyCibles } from "../decision-engine/index.ts";
import type { AnyFaits, SimulationModel } from "../model.types.ts";
import {
  type AnsweredQuestionnaire,
  type Answers,
  type AnyQuestions,
  Questionnaire,
} from "../questionnaire-engine/index.ts";
import { Preconisation } from "./preconisation.vo.ts";
import { Lock } from "./simulation-stage.vo.ts";

export class PreconisationService<
  Questions extends AnyQuestions = AnyQuestions,
  Faits extends AnyFaits = AnyFaits,
  Cibles extends AnyCibles = AnyCibles,
> {
  readonly #core: SimulationModel<Questions, Faits, Cibles>;

  constructor(core: SimulationModel<Questions, Faits, Cibles>) {
    this.#core = core;
  }

  /** La préconisation de ces réponses, lues dans les parties d'avant le verrou. */
  ofAnswers(answers: Answers<Questions>): Preconisation<Faits, Cibles> {
    return this.of(this.#before().readWith(answers));
  }

  /** La préconisation d'une lecture déjà faite des parties d'avant le verrou. */
  of(read: AnsweredQuestionnaire<Questions>): Preconisation<Faits, Cibles> {
    const core = this.#core;
    const faits = core.preconisation.faits(
      read.answers,
      read.validated,
      core.relevance,
    );
    return new Preconisation(faits, core.preconisation.cibles(faits));
  }

  /**
   * Ce que verrouille cette lecture : les réponses des questions validées, et
   * leur préconisation. Une réponse qu'un retour en arrière a laissée sans
   * objet ne passe pas le verrou : rien de ce qui suit ne la lit.
   */
  lock(reading: AnsweredQuestionnaire<Questions>): Lock {
    const answers = reading.validated.answers();
    return new Lock(answers, this.ofAnswers(answers));
  }

  // Le questionnaire d'avant le verrou.
  #before(): Questionnaire<Questions> {
    const core = this.#core;
    return new Questionnaire<Questions>(
      Questionnaire.pagesOf(core.questionnaire),
      core.relevance,
    );
  }
}
