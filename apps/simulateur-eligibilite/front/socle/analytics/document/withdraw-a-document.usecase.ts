import type { Journey } from "../simulation/journey.entity";

export class WithdrawADocument {
  execute(journey: Journey): void {
    journey.withdrawButtons("R3");
  }
}
