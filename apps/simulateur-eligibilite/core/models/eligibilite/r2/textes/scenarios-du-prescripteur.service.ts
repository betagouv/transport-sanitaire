import type {
  AucunScenario,
  IssuePrescripteur,
  ScenarioPrescripteur,
} from "./catalogue.types.ts";
import type { ReponsesLues, TraceDe } from "./ce-que-lit-un-bloc.types.ts";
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

type Contexte = Readonly<Record<string, string | undefined>>;

function contexteDe(
  issue: Exclude<IssueDuPrescripteur, "ISSUE_CAISSE">,
  { precisions }: ReponsesLues,
): Contexte | NonProuve {
  if (issue === "ISSUE_ETABLISSEMENT") return precisions.article80Context;
  if (issue === "ISSUE_PERMISSION_PATIENT") return precisions.permissionContext;
  return precisions.convocationContext;
}

function scenarioDuContexte(
  { scenarios }: IssuePrescripteur,
  contexte: Contexte | undefined,
): ScenarioPrescripteur | AucunScenario {
  const actifs = scenarios.filter(({ inactive }) => !inactive);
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
