import type { RattachementDuReferentiel } from "../../../../shared/rattachement-du-referentiel.vo";
import type { Audience } from "../envoi/audience.port";
import { type AldVerdict, AudienceEvent } from "../envoi/audience-event.entity";

export class ReachAnAldResult {
  readonly #audience: Audience;

  constructor(audience: Audience) {
    this.#audience = audience;
  }

  execute(
    verdict: AldVerdict,
    questions: number,
    rattachement: RattachementDuReferentiel | null,
  ): void {
    this.#audience.track(AudienceEvent.of(verdict, rattachement, questions));
  }
}
