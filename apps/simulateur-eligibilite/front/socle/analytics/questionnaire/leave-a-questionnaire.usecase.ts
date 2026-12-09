import type { Audience } from "../envoi/audience.port";
import type { QuestionnaireRun } from "./questionnaire-run.entity";

export class LeaveAQuestionnaire {
  readonly #audience: Audience;

  constructor(audience: Audience) {
    this.#audience = audience;
  }

  execute(run: QuestionnaireRun, page: number): void {
    const event = run.leave(page);
    if (event) this.#audience.track(event);
  }
}
