// Les points que les règles laissent ouverts pour la caisse, et le scénario
// de l'éditeur qui dit chacun.
//
// La trace ne porte qu'une raison, `cible_reason_code`, celle du premier point.
// Les autres se relisent dans les cibles et les faits, aux conditions mêmes
// des règles : `cible_reason_code` les teste dans cet ordre, et
// `cible_point_cnam` regroupe les points propres à la caisse. Ces conditions
// déclarent ce qu'elles lisent (`ce-que-lit-un-bloc.types.ts`).

import { given } from "../../questions/reponses.ts";
import type {
  IssuePrescripteur,
  ScenarioPrescripteur,
} from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";

export class ScenariosDeLaCaisse {
  /** Ce que lisent les points ouverts pour la caisse. */
  static readonly LU = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles(
      "cible_convocation_inconnue_decisive",
      "cible_couverture_inconnue_decisive",
      "cible_dap_motif_camsp_cmpp",
      "cible_reason_code",
    ),
    faits: given.faits(
      "fait_motif_samsah",
      "fait_motif_pension",
      "fait_centre15_interetablissements",
      "fait_permission",
      "fait_permission_mineur_admissible",
      "fait_permission_charge_patient",
      "fait_hospitalisation",
      "fait_transfert_article80",
      "fait_htnm_hors_maternite",
      "fait_htnm_segment_verifie",
      "fait_urgence_attestee",
      "fait_dap_maternite",
    ),
  });

  /**
   * Les scénarios des points ouverts, dans l'ordre des règles. Si aucun point
   * ne se relit, le seul scénario qui porte la raison des règles ; sinon aucun,
   * et la fiche n'a que son titre.
   */
  static de(
    { scenarios }: IssuePrescripteur,
    trace: LuParLaCaisse,
  ): readonly ScenarioPrescripteur[] {
    const actifs = scenarios.filter(({ inactive }) => !inactive);
    const ouverts = RAISONS.filter(([, estOuverte]) =>
      estOuverte(trace),
    ).flatMap(([id]) => actifs.filter((scenario) => scenario.id === id));
    return ouverts.length > 0 ? ouverts : parSaRaison(actifs, trace);
  }
}

// ---- implémentation ----

type LuParLaCaisse = TraceDe<typeof ScenariosDeLaCaisse.LU>;

type RaisonIssueCaisse = readonly [
  scenario: string,
  estOuverte: (trace: LuParLaCaisse) => boolean,
];

// Dans l'ordre de `cible_reason_code`. Les deux scénarios de
// AUTRE_DROIT_NON_VERIFIABLE se séparent comme `cible_couverture_inconnue_decisive`.
// Ceux de l'ALD et du mineur sont inactifs depuis la v10.1.6 (TS1016-07) : le
// questionnaire ne les ouvre plus, Q1.3.a n'ayant plus de réponse inconnue.
const RAISONS: readonly RaisonIssueCaisse[] = [
  [
    "appareillage",
    ({ cibles }) => cibles.cible_convocation_inconnue_decisive.isOui(),
  ],
  ["permission-inconnue", permissionInconnue],
  ["transfert-inconnu", transfertInconnu],
  ["samsah", ({ faits }) => faits.fait_motif_samsah.isOui()],
  ["pension", ({ faits }) => faits.fait_motif_pension.isOui()],
  ["centre15", ({ faits }) => faits.fait_centre15_interetablissements.isOui()],
  ["htnm", hebergementNonMedicalise],
  ["camsp-urgence", camspEnUrgence],
  ["maternite-urgence", materniteEnUrgence],
];

// Les trois branches de la règle : aucun des deux faits n'est établi, et l'un
// au moins reste inconnu.
function permissionInconnue({ cibles, faits }: LuParLaCaisse): boolean {
  const mineur = faits.fait_permission_mineur_admissible;
  const charge = faits.fait_permission_charge_patient;
  return (
    cibles.cible_couverture_inconnue_decisive.isOui() &&
    faits.fait_permission.isOui() &&
    !mineur.isOui() &&
    !charge.isOui() &&
    (mineur.isInconnu() || charge.isInconnu())
  );
}

function transfertInconnu({ cibles, faits }: LuParLaCaisse): boolean {
  return (
    cibles.cible_couverture_inconnue_decisive.isOui() &&
    faits.fait_hospitalisation.isOui() &&
    faits.fait_transfert_article80.isInconnu()
  );
}

function hebergementNonMedicalise({ faits }: LuParLaCaisse): boolean {
  return (
    faits.fait_htnm_hors_maternite.isOui() &&
    faits.fait_htnm_segment_verifie.isNon()
  );
}

function camspEnUrgence({ cibles, faits }: LuParLaCaisse): boolean {
  return (
    cibles.cible_dap_motif_camsp_cmpp.isOui() &&
    faits.fait_urgence_attestee.isOui()
  );
}

function materniteEnUrgence({ faits }: LuParLaCaisse): boolean {
  return (
    faits.fait_dap_maternite.isOui() && faits.fait_urgence_attestee.isOui()
  );
}

// Un point que les conditions n'ont pas relu : le scénario de la raison des
// règles, s'il est le seul à la porter.
function parSaRaison(
  actifs: readonly ScenarioPrescripteur[],
  { cibles }: LuParLaCaisse,
): readonly ScenarioPrescripteur[] {
  const raison = cibles.cible_reason_code.value;
  const portent = actifs.filter((scenario) => saRaison(scenario) === raison);
  return portent.length === 1 ? portent : [];
}

// Un cumul de codes : le scénario ne porte pas une raison seule.
type PlusieursRaisons = undefined;

// La raison d'un scénario : son seul code, ou sa raison s'il n'a pas de codes,
// comme celui de l'étranger (v10.2.1).
function saRaison({
  codes,
  reason,
}: ScenarioPrescripteur): string | PlusieursRaisons {
  if (!codes) return reason;
  return codes.length === 1 ? codes[0] : undefined;
}
