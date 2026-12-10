import type { AcceptedIssueId } from "../../cibles/issue.vo.ts";
import { CartesEtBadges } from "../textes/cartes-et-badges.service.ts";
import type {
  AucunTexte,
  CatalogueResultats,
} from "../textes/catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "../textes/ce-que-lit-un-bloc.factory.ts";
import type { TraceDe } from "../textes/ce-que-lit-un-bloc.types.ts";
import { ConsignesDuModus } from "../textes/consignes-du-modus.service.ts";
import { ContexteDuResultat } from "../textes/contexte-du-resultat.service.ts";
import {
  type FondementDeLAccord,
  FondementDeLAccordPrealable,
} from "../textes/fondement-de-l-accord-prealable.service.ts";
import { MotifFactory } from "../textes/motif.factory.ts";
import { TexteDeLaPermission } from "../textes/texte-de-la-permission.service.ts";
import { VarianteDuResultat } from "../textes/variante-du-resultat.service.ts";
import type { TexteDeLaFichePositive } from "./texte.types.ts";

export class TexteAcceptee {
  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {},
    VarianteDuResultat.LU_PAR_LE_LIBELLE,
    VarianteDuResultat.LU_PAR_LE_RANG_DU_TITRE,
    ContexteDuResultat.LU,
    TexteDeLaPermission.LU,
    FondementDeLAccordPrealable.LU,
    CartesEtBadges.LU,
  );

  static fiche(
    catalogue: CatalogueResultats,
    trace: LuParLaFiche,
    issueId: AcceptedIssueId,
  ): TexteDeLaFichePositive | AucunTexte {
    const issue = catalogue.issues[issueId];
    const libelle = VarianteDuResultat.libelle(trace);
    const titre = libelle && issue.titles[libelle];
    const modus = libelle && ConsignesDuModus.modus(issue, libelle);
    const titreDuPrescripteur =
      issue.prescriberTitles[VarianteDuResultat.rangDuTitre(trace)];
    if (!titre || !modus || !titreDuPrescripteur) return undefined;
    const fondement = fondementDe(catalogue, trace, issueId);
    const badges = CartesEtBadges.badges(catalogue.badges, trace);
    const consignes = ConsignesDuModus.de(
      modus,
      fondement.motifAdministratif,
      badges,
      "intro" in issue ? issue.intro : undefined,
    );
    const sansCartes = sansCartesNiEtapes(issue, trace);
    return {
      titreDuPrescripteur,
      titreDuPatient: titre,
      ...(fondement.raison !== undefined && { raison: fondement.raison }),
      cartes: sansCartes ? [] : CartesEtBadges.cartes(issue, trace),
      ...modeDuTrajet(issue, trace, fondement.motifAdministratif),
      consignes: sansCartes ? { ...consignes, etapes: [] } : consignes,
      finance: issue.finance,
      motifs: fondement.motifs,
    };
  }
}

type LuParLaFiche = TraceDe<typeof TexteAcceptee.LU>;

const MODE_EN_LIGNE_REGULIERE =
  "Mode de transport : Avion ou bateau de ligne régulière";
const PARTIE_TERRESTRE = "Partie terrestre : ";
const TITRE_DE_LA_PARTIE_TERRESTRE = "Pour la partie terrestre du trajet";

type ModeDuTrajet = Pick<
  TexteDeLaFichePositive,
  "modeDuTrajet" | "partieTerrestre"
>;

function modeDuTrajet(
  issue: CatalogueResultats["issues"][AcceptedIssueId],
  trace: LuParLaFiche,
  motif: string | undefined,
): ModeDuTrajet {
  if (VarianteDuResultat.portee(trace) === "L") return {};
  const mode = { modeDuTrajet: MODE_EN_LIGNE_REGULIERE };
  const terrestre =
    VarianteDuResultat.portee(trace) === "M-TERRE" &&
    VarianteDuResultat.libelleDuModeTerrestre(trace);
  const modus = terrestre && ConsignesDuModus.modus(issue, terrestre);
  if (!terrestre || !modus) return mode;
  const { etapes } = ConsignesDuModus.de(modus, motif, SANS_BADGE);
  const partieTerrestre = {
    mode: PARTIE_TERRESTRE + terrestre,
    titre: TITRE_DE_LA_PARTIE_TERRESTRE,
    etapes,
  };
  return { ...mode, partieTerrestre };
}

const SANS_BADGE: readonly string[] = [];

function sansCartesNiEtapes(
  issue: CatalogueResultats["issues"][AcceptedIssueId],
  trace: LuParLaFiche,
): boolean {
  return (
    "suppressCardsAndStepsForLine" in issue &&
    issue.suppressCardsAndStepsForLine &&
    VarianteDuResultat.portee(trace) !== "L"
  );
}

function fondementDe(
  catalogue: CatalogueResultats,
  trace: LuParLaFiche,
  issueId: AcceptedIssueId,
): FondementDeLAccord {
  if (issueId === "ISSUE_S3141") {
    const issue = catalogue.issues.ISSUE_S3141;
    const phrase = TexteDeLaPermission.phrase(issue, trace);
    return {
      raison: phrase?.text,
      motifAdministratif: TexteDeLaPermission.motifAdministratif(issue, trace),
      motifs: phrase ? [MotifFactory.de(phrase)] : [],
    };
  }
  const issue = catalogue.issues[issueId];
  if ("intro" in issue) return FondementDeLAccordPrealable.de(issue, trace);
  const contexte = ContexteDuResultat.motif(issue, trace);
  return {
    raison: ContexteDuResultat.phrase(issue, trace),
    motifAdministratif: ContexteDuResultat.motifAdministratif(issue, trace),
    motifs: contexte ? [MotifFactory.de(contexte)] : [],
  };
}
