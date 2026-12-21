import { decisionEngine } from "../../../../core/models/eligibilite/cibles/evaluation";
import type { Cibles } from "../../../../core/models/eligibilite/cibles/noms.constants";
import {
  FAITS,
  type Faits,
} from "../../../../core/models/eligibilite/faits/noms.constants";
import { Cible, Fait } from "../../../../core/socle";

export type Changements = Partial<
  Record<keyof Faits, boolean | string | undefined>
>;
export type Issue = NonNullable<Cibles["cible_issue_id"]["value"]>;

export const ABSENTS = Object.fromEntries(
  FAITS.map((fait) => [fait, undefined]),
);
const FAITS_A_VALEUR = new Set(["fait_htnm_couple_lieux"]);
const FAITS_BOOLEENS = FAITS.filter((fait) => !FAITS_A_VALEUR.has(fait));
const TOUS_NON = Object.fromEntries(
  FAITS_BOOLEENS.map((fait) => [fait, false]),
);

export const faitsDe = (valeurs: Changements) =>
  Object.fromEntries(
    Object.entries(valeurs).map(([fait, value]) => [
      fait,
      etabliPar(value, "oracle de l'éditeur"),
    ]),
  ) as unknown as Faits;

function etabliPar(
  value: boolean | string | undefined,
  provenance: string,
): Fait<boolean | string> {
  if (value === undefined) return Fait.inconnu(provenance);
  if (typeof value === "string") return Fait.valant(value, provenance);
  return value ? Fait.oui(provenance) : Fait.non(provenance);
}

export const faitsDuCas = (changements: Changements) =>
  faitsDe({
    ...TOUS_NON,
    fait_p1_complete: true,
    fait_p2_complete: true,
    ...changements,
  });

export const preconiser = (changements: Changements) =>
  Cible.valuesOf(decisionEngine.cibles(faitsDuCas(changements)));

const SITUATION: Changements = {
  fait_situation_soins_qualifiante: true,
  fait_regime_verifie: true,
};
export const BRANCARD: Changements = { fait_critere_brancard: true };
export const ALD: Changements = {
  fait_ald_liee: true,
  fait_ald_exonerante_3_ou_4: true,
  fait_critere_tap: true,
  fait_autonomie_professionnel: true,
};
export const SERIE: Changements = {
  fait_distance_plus_50: true,
  fait_serie_qualifiante: true,
  fait_urgence_repondue: true,
};
export const LONGUE_DISTANCE: Changements = {
  fait_distance_plus_150: true,
  fait_finalite_soins_longue_distance: true,
  fait_urgence_repondue: true,
};
export const TRANSFERT: Changements = {
  fait_transfert_article80: true,
  fait_hospitalisation: true,
};
export const MATERNITE: Changements = {
  fait_evenement_sans_soin: true,
  fait_dap_maternite: true,
  fait_urgence_repondue: true,
};
export const HOSPITALISATION: Changements = {
  ...SITUATION,
  fait_hospitalisation: true,
};
export const URGENCE: Changements = { fait_urgence_attestee: true };
export const CONVOCATION: Changements = {
  fait_convocation: true,
  fait_evenement_sans_soin: true,
};
export const ALD_NON_EXONERANTE: Changements = {
  ...ALD,
  fait_ald_exonerante_3_ou_4: false,
};
