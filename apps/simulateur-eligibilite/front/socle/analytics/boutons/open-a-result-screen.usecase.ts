import type { Journey, ResultScreen } from "../simulation/journey.entity";

export class OpenAResultScreen {
  execute(journey: Journey, screen: ResultScreen): void {
    journey.openAResultScreen(screen);
  }
}
