import type {
  AucunScenario,
  IssuePrescripteur,
  ScenarioPrescripteur,
} from "./catalogue.types.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import type { NonProuve } from "./precisions.types.ts";
import { ScenariosDeLaCaisse } from "./scenarios-de-la-caisse.service.ts";

export type IssueDuPrescripteur =
  | "ISSUE_CAISSE"
  | "ISSUE_ETABLISSEMENT"
  | "ISSUE_PERMISSION_PATIENT"
  | "ISSUE_CONVOCATION";

export class ScenariosDuPrescripteur {
  static readonly LU = ScenariosDeLaCaisse.LU;

  static de(
    issue: IssueDuPrescripteur,
    catalogue: IssuePrescripteur,
    trace: TraceDe<typeof ScenariosDuPrescripteur.LU>,
  ): readonly ScenarioPrescripteur[] {
    if (issue === "ISSUE_CAISSE")
      return ScenariosDeLaCaisse.de(catalogue, trace);
    const scenario = scenarioDuContexte(catalogue, contexteDe(issue, trace));
    return scenario ? [scenario] : [];
  }
}

type Contexte = Readonly<Record<string, string | undefined>> & {
  readonly motif?: string;
};

type LuParLesScenarios = TraceDe<typeof ScenariosDuPrescripteur.LU>;

function contexteDe(
  issue: Exclude<IssueDuPrescripteur, "ISSUE_CAISSE">,
  { cibles, precisions }: LuParLesScenarios,
): Contexte | NonProuve {
  if (issue === "ISSUE_ETABLISSEMENT") {
    if (cibles.cible_reason_code.is("HTNM_ETABLISSEMENT")) {
      return { motif: "HTNM_ETABLISSEMENT" };
    }
    return precisions.article80Context;
  }
  if (issue === "ISSUE_PERMISSION_PATIENT") return precisions.permissionContext;
  return precisions.convocationContext;
}

function scenarioDuContexte(
  { scenarios }: IssuePrescripteur,
  contexte: Contexte | undefined,
): ScenarioPrescripteur | AucunScenario {
  const actifs = scenarios.filter(({ inactive }) => !inactive);
  const motif = contexte?.motif;
  if (motif) {
    const parMotif = actifs.find(({ reason }) => reason === motif);
    if (parMotif) return parMotif;
  }
  const prouves = actifs.filter((scenario) =>
    estProuve(scenario, contexte ?? {}),
  );
  const precis = prouves.reduce<ScenarioPrescripteur | undefined>(
    (meilleur, scenario) =>
      !meilleur || parametres(scenario).length > parametres(meilleur).length
        ? scenario
        : meilleur,
    undefined,
  );
  return precis ?? actifs.find(({ params }) => params?.kind === "fallback");
}

function estProuve(
  scenario: ScenarioPrescripteur,
  contexte: Contexte,
): boolean {
  if (scenario.params?.kind === "fallback") return false;
  const attendus = parametres(scenario);
  return (
    attendus.length > 0 &&
    attendus.every(([nom, valeur]) => contexte[nom] === valeur)
  );
}

function parametres({ params }: ScenarioPrescripteur): [string, string][] {
  return Object.entries(params ?? {}).flatMap(([nom, valeur]) =>
    nom !== "scenario_id" && valeur != null ? [[nom, valeur]] : [],
  );
}
