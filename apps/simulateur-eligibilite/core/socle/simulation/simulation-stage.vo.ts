import type { Answers } from "../questionnaire-engine/index.ts";
import type { Preconisation } from "./preconisation.vo.ts";

export class Lock {
  readonly answers: Answers;
  readonly preconisation: Preconisation;

  constructor(answers: Answers, preconisation: Preconisation) {
    this.answers = answers;
    this.preconisation = preconisation;
  }
}

type StageName = "questionnaire" | "resultat" | "complement" | "cerfa";

export class SimulationStage {
  static questionnaire(): SimulationStage {
    return new SimulationStage("questionnaire");
  }

  static resultat(): SimulationStage {
    return new SimulationStage("resultat");
  }

  static complement(lock: Lock): SimulationStage {
    return new SimulationStage("complement", lock);
  }

  static cerfa(lock: Lock, completedAt: Date): SimulationStage {
    return new SimulationStage("cerfa", lock, completedAt);
  }

  readonly name: StageName;
  readonly #lock: Lock | undefined;
  readonly #completedAt: Date | undefined;

  private constructor(name: StageName, lock?: Lock, completedAt?: Date) {
    this.name = name;
    this.#lock = lock;
    this.#completedAt = completedAt;
  }

  isLocked(): boolean {
    return this.#lock !== undefined;
  }

  get locked(): Lock {
    if (!this.#lock) throw new Error(`L'étape ${this.name} précède le verrou.`);
    return this.#lock;
  }

  get completedAt(): Date {
    if (!this.#completedAt)
      throw new Error(`L'étape ${this.name} n'est pas le cerfa.`);
    return this.#completedAt;
  }

  next(on: Date): SimulationStage {
    if (this.name === "questionnaire") return SimulationStage.resultat();
    if (this.name === "complement")
      return SimulationStage.cerfa(this.locked, on);
    return this;
  }

  previous(): SimulationStage {
    if (this.name === "resultat") return SimulationStage.questionnaire();
    if (this.name === "cerfa") return SimulationStage.complement(this.locked);
    return this;
  }
}
