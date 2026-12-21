import { given } from "../../questions/reponses.ts";
import type {
  IssuePrescripteur,
  ScenarioPrescripteur,
} from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";

export class ScenariosDeLaCaisse {
  static readonly LU = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles(
      "cible_convocation_inconnue_decisive",
      "cible_couverture_inconnue_decisive",
      "cible_dap_motif_camsp_cmpp",
      "cible_reconnaissance_mineur_inconnue_decisive",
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

type LuParLaCaisse = TraceDe<typeof ScenariosDeLaCaisse.LU>;

type RaisonIssueCaisse = readonly [
  scenario: string,
  estOuverte: (trace: LuParLaCaisse) => boolean,
];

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
  [
    "mineur",
    ({ cibles }) =>
      cibles.cible_reconnaissance_mineur_inconnue_decisive.isOui(),
  ],
];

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

function parSaRaison(
  actifs: readonly ScenarioPrescripteur[],
  { cibles }: LuParLaCaisse,
): readonly ScenarioPrescripteur[] {
  const raison = cibles.cible_reason_code.value;
  const portent = actifs.filter((scenario) => saRaison(scenario) === raison);
  return portent.length === 1 ? portent : [];
}

type PlusieursRaisons = undefined;

function saRaison({
  codes,
  reason,
}: ScenarioPrescripteur): string | PlusieursRaisons {
  if (!codes) return reason;
  return codes.length === 1 ? codes[0] : undefined;
}
