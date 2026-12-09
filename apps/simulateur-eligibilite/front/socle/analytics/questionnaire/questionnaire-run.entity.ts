import type { RattachementDuReferentiel } from "../../../../shared/rattachement-du-referentiel.vo";
import {
  AudienceEvent,
  type AudienceEventName,
  EventName,
  type NothingToCount,
} from "../envoi/audience-event.entity";

export type QuestionnaireRunOptions = {
  rattachement: RattachementDuReferentiel | null;
  counted: boolean;
  resumed: boolean;
};

export class QuestionnaireRun {
  readonly #rattachement: RattachementDuReferentiel | null;
  readonly #counted: boolean;
  readonly #resumed: boolean;
  #completed = false;

  constructor({ rattachement, counted, resumed }: QuestionnaireRunOptions) {
    this.#rattachement = rattachement;
    this.#counted = counted;
    this.#resumed = resumed;
  }

  start(): AudienceEvent | NothingToCount {
    return this.#resumed ? null : this.#event(EventName.simulationStart);
  }

  pass(page: number): AudienceEvent | NothingToCount {
    return this.#event(EventName.simulationStep, page);
  }

  complete(): AudienceEvent | NothingToCount {
    this.#completed = true;
    return this.#event(EventName.simulationComplete);
  }

  leave(page: number): AudienceEvent | NothingToCount {
    if (this.#completed) return null;
    return this.#event(EventName.simulationAbandon, page);
  }

  #event(
    name: AudienceEventName,
    value?: number,
  ): AudienceEvent | NothingToCount {
    if (!this.#counted) return null;
    return AudienceEvent.of(name, this.#rattachement, value);
  }
}
