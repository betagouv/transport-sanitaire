// Le scénario du résultat du prescripteur qui convient à une trace, pour les
// quatre issues qui en ont un. Une fonction pure, sans React.
//
// L'établissement, la permission et la convocation se choisissent par leur
// contexte. La caisse se choisit par les points que les règles laissent
// ouverts (`scenarios-de-la-caisse.service.ts`) : il lit ce qu'elle lit
// (`ce-que-lit-un-bloc.types.ts`).

import type {
  AucunScenario,
  IssuePrescripteur,
  ScenarioPrescripteur,
} from "./catalogue.types.ts";
import type { ReponsesLues, TraceDe } from "./ce-que-lit-un-bloc.types.ts";
import type { NonProuve } from "./precisions.types.ts";
import { ScenariosDeLaCaisse } from "./scenarios-de-la-caisse.service.ts";

/** Les issues dont le texte est un scénario de l'éditeur. */
export type IssueDuPrescripteur =
  | "ISSUE_CAISSE"
  | "ISSUE_ETABLISSEMENT"
  | "ISSUE_PERMISSION_PATIENT"
  | "ISSUE_CONVOCATION";

export class ScenariosDuPrescripteur {
  /** Ce que lisent les scénarios du prescripteur : ce que lit la caisse. */
  static readonly LU = ScenariosDeLaCaisse.LU;

  /**
   * Les scénarios que la trace montre, dans l'ordre. Un seul pour
   * l'établissement, la permission et la convocation. Aucun pour la caisse
   * quand les règles ne laissent aucun point que le catalogue sait nommer :
   * rien n'est alors deviné.
   */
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

// ---- implémentation ----

type Contexte = Readonly<Record<string, string | undefined>>;

function contexteDe(
  issue: Exclude<IssueDuPrescripteur, "ISSUE_CAISSE">,
  { precisions }: ReponsesLues,
): Contexte | NonProuve {
  if (issue === "ISSUE_ETABLISSEMENT") return precisions.article80Context;
  if (issue === "ISSUE_PERMISSION_PATIENT") return precisions.permissionContext;
  return precisions.convocationContext;
}

// Le scénario le plus précis dont tous les paramètres sont prouvés par le
// contexte ; à défaut, le repli. Un scénario inactif n'est jamais choisi.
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

// Le repli n'est pas un contexte : il se prend quand aucun autre ne tient.
function estProuve(
  scenario: ScenarioPrescripteur,
  contexte: Contexte,
): boolean {
  if (scenario.params?.kind === "fallback") return false;
  return parametres(scenario).every(
    ([nom, valeur]) => contexte[nom] === valeur,
  );
}

// Les paramètres dont le scénario demande la preuve.
function parametres({ params }: ScenarioPrescripteur): [string, string][] {
  return Object.entries(params ?? {}).flatMap(([nom, valeur]) =>
    nom !== "scenario_id" && valeur != null ? [[nom, valeur]] : [],
  );
}
