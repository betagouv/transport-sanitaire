import type {
  Answers,
  AskedQuestion,
} from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";
import { PositionInTheAddressService } from "./position-in-the-address.service";

export type RevisitLink = {
  readonly label: string;
  readonly href: string;
  readonly question: string;
};

export class RevisitAnAnswerService {
  readonly #simulation: Simulation;

  constructor(simulation: Simulation) {
    this.#simulation = simulation;
  }

  linksOf(question: AskedQuestion, draft: Answers): readonly RevisitLink[] {
    return question.revisits.flatMap(({ label, question: revisited }) => {
      const opened = this.#simulation.revisit(revisited, draft);
      if (!opened) return [];
      const href = PositionInTheAddressService.hashOf(opened.position);
      return [{ label, href, question: revisited }];
    });
  }
}
