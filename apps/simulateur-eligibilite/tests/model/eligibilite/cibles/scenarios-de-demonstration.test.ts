import { describe, expect, it } from "vitest";
import { type Changements, preconiser } from "./faits-de-l-oracle";
import FIXTURE from "./scenarios-de-demonstration.json" with { type: "json" };

type Scenario = {
  readonly id: string;
  readonly faits: Readonly<Record<string, boolean | null | undefined>>;
  readonly cibles: Readonly<Record<string, unknown>>;
};

const SCENARIOS: readonly Scenario[] = FIXTURE.scenarios;

describe("les scénarios de démonstration de l'éditeur", () => {
  it("sont les 128 actifs de son paquet", () => {
    expect(SCENARIOS).toHaveLength(128);
  });

  it.each(SCENARIOS.map((scenario) => [scenario.id, scenario] as const))(
    "%s",
    (_id, { faits, cibles }) => {
      const valeurs: Readonly<Record<string, unknown>> = preconiser(
        changementsDe(faits),
      );
      const obtenues = Object.fromEntries(
        Object.keys(cibles).map((cible) => [cible, valeurs[cible] ?? null]),
      );
      expect(obtenues).toEqual(selonR31(cibles));
    },
  );
});

function changementsDe(faits: Scenario["faits"]): Changements {
  return Object.fromEntries(
    Object.entries(faits).map(([fait, value]) => [fait, value ?? undefined]),
  );
}

function selonR31(cibles: Scenario["cibles"]): Scenario["cibles"] {
  if (
    cibles.cible_issue_id !== "ISSUE_DAP_ETRANGER_A_EXAMINER" ||
    cibles.cible_dap_requise !== false
  ) {
    return cibles;
  }
  return {
    ...cibles,
    cible_issue_id: "ISSUE_CAISSE",
    cible_support_id: "AUCUN",
    cible_reason_code: "TRANSPORT_ETRANGER_CIRCUIT_A_CONFIRMER",
    cible_attente_accord: null,
    cible_reponse_explicite_caisse: null,
  };
}
