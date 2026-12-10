import type { Inconnu } from "../../questions/question.types.ts";
import { given } from "../../questions/reponses.ts";
import type { IssueNegative } from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "./ce-que-lit-un-bloc.types.ts";

export type RaisonNonEligible = IssueNegative["reasons"][number];

export class RaisonsNonEligibles {
  static readonly LU = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles(
      "cible_reason_code",
      "cible_issue_id",
      "cible_motif_transport",
    ),
    faits: given.faits(
      "fait_ald_liee",
      "fait_ald_exonerante_3_ou_4",
      "fait_mineur_soins_prolonges_reconnus",
      "fait_serie_qualifiante",
      "fait_distance_plus_50",
      "fait_exclusion_transport_prouvee",
    ),
  });

  static retenue(
    issue: IssueNegative,
    trace: LuParLaRaison,
  ): RaisonNonEligible {
    const prouvee = issue.reasons
      .filter(
        ({ id, inactive, reason }) =>
          !inactive &&
          reason === codeDeLaRaison(trace) &&
          CONDITIONS[id]?.(trace) === true,
      )
      .sort((a, b) => b.priority - a.priority)[0];
    return prouvee ?? repli(issue);
  }

  static texte(raison: RaisonNonEligible, trace: LuParLaRaison): string {
    const variante = VARIANTES[raison.id]?.(trace);
    return (variante && raison.variants?.[variante]) ?? raison.text;
  }
}

type LuParLaRaison = TraceDe<typeof RaisonsNonEligibles.LU>;

type Condition = (trace: LuParLaRaison) => boolean;

const REPLI = "AUCUN_GENERIQUE";

function codeDeLaRaison({ cibles }: LuParLaRaison): string | Inconnu {
  const code = cibles.cible_reason_code.value;
  if (code != null) return code;
  const sansMotif =
    cibles.cible_issue_id.is("ISSUE_NON_ELIGIBLE") &&
    cibles.cible_motif_transport.isNon();
  return sansMotif ? "AUCUN_MOTIF_TRANSPORT" : undefined;
}

function repli(issue: IssueNegative): RaisonNonEligible {
  const raison = issue.reasons.find(({ id }) => id === REPLI);
  if (!raison) throw new Error(`Le catalogue n'a pas la raison ${REPLI}.`);
  return raison;
}

function familleDeSoin(numero: number): Condition {
  return ({ precisions }) => precisions.careFamily === numero;
}

function sansSejour({ sejourReel }: LuParLaRaison): boolean {
  return sejourReel !== true;
}

function aldConfirmee({ precisions }: LuParLaRaison): boolean {
  return precisions.aldRecognized === true;
}

function aldLiee(trace: LuParLaRaison): boolean {
  return aldConfirmee(trace) && trace.precisions.aldRelated === true;
}

const CONDITIONS: Readonly<Record<string, Condition>> = {
  AUCUN_ALD_SANS_LIEN: (trace) =>
    aldConfirmee(trace) && trace.precisions.aldRelated === false,
  AUCUN_ALD_SANS_DEFICIENCE: (trace) =>
    aldLiee(trace) && trace.faits.fait_ald_liee.isNon(),
  AUCUN_DIALYSE_NON_HEMO: (trace) =>
    trace.precisions.dialysisType === "non-hemodialyse" && sansSejour(trace),
  AUCUN_APPAREILLAGE_HORS_CATEGORIES: ({ precisions }) =>
    precisions.deviceCategory === "hors-categories",
  AUCUN_SERIE_NON_QUALIFIANTE: (trace) =>
    trace.precisions.repeatedTripsPlanned === true &&
    trace.faits.fait_serie_qualifiante.isNon(),
  AUCUN_CONSULTATION: familleDeSoin(1),
  AUCUN_SOINS_DENTAIRES_SAGE_FEMME: familleDeSoin(2),
  AUCUN_IMAGERIE: familleDeSoin(3),
  AUCUN_BIOLOGIE: familleDeSoin(4),
  AUCUN_PARAMEDICAL: familleDeSoin(5),
  AUCUN_PSYCHOLOGUE: familleDeSoin(7),
  AUCUN_AUTRE_DEPLACEMENT: (trace) =>
    trace.precisions.careFamily === 15 &&
    trace.precisions.eventFinalityClarified === true,
  TRANSPORT_EXCLU: (trace) =>
    trace.faits.fait_exclusion_transport_prouvee.isOui() &&
    trace.precisions.transportExclusionRule !== undefined,
};

type SansVariante = undefined;

const VARIANTES: Readonly<
  Record<string, (trace: LuParLaRaison) => string | SansVariante>
> = {
  AUCUN_SERIE_NON_QUALIFIANTE: ({ faits }) =>
    faits.fait_distance_plus_50.isNon() ? "distance_50_ou_moins" : undefined,
};
