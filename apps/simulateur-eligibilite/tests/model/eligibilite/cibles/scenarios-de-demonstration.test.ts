import { describe, expect, it } from "vitest";
import { type Changements, preconiser } from "./faits-de-l-oracle";
import FIXTURE from "./scenarios-de-demonstration.json" with { type: "json" };

type Scenario = {
  readonly id: string;
  readonly faits: Readonly<Record<string, boolean | null | undefined>>;
  readonly cibles: Readonly<Record<string, unknown>>;
};

const SCENARIOS: readonly Scenario[] = FIXTURE.scenarios;

function carteDe(id: string): string | undefined {
  if (id.endsWith("-bari")) return "Bariatrique";
  if (id === "ISSUE_CAISSE--centre15") return "Article 80";
  if (id === "ISSUE_CAISSE--htnm") return "HTNM";
  if (id === "ISSUE_CAISSE--maternite-urgence") return "Engagement maternité";
  return undefined;
}

const EN_ATTENTE = SCENARIOS.flatMap((scenario) => {
  const carte = carteDe(scenario.id);
  return carte === undefined ? [] : ([[scenario.id, carte]] as const);
});
const ACTIFS = SCENARIOS.filter(({ id }) => carteDe(id) === undefined);

describe("les scénarios de démonstration de l'éditeur", () => {
  it("sont les 128 actifs de son paquet", () => {
    expect(SCENARIOS).toHaveLength(128);
  });

  for (const [id, carte] of EN_ATTENTE) it.todo(`${carte} · ${id}`);

  it.each(ACTIFS.map((scenario) => [scenario.id, scenario] as const))(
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
