type Env = { DEV?: boolean };

export class UnlockService {
  static developerToolsUnlocked(env: Env = import.meta.env): boolean {
    return env.DEV === true;
  }

  static debugTraceUnlocked(
    developerTools: boolean,
    structure: string | null,
  ): boolean {
    return developerTools || structure === UnlockService.#STRUCTURE_DE_LA_TRACE;
  }

  static readonly #STRUCTURE_DE_LA_TRACE = "Assurance Maladie";
}
