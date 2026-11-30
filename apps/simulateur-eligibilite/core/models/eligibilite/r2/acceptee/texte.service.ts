// Le texte de la fiche patient positive, pour `ISSUE_PMT`, `ISSUE_S3141`
// et les deux issues d'accord préalable. Une fonction pure, sans React.
//
// Tous les mots viennent du catalogue de l'éditeur, recopiés tels quels. Ce
// fichier choisit le titre, la phrase du contexte, la carte, les badges et le
// modus, puis les range : il n'en écrit aucun. Les blocs propres à l'accord
// préalable sont l'introduction (dans les consignes) et la justification dans
// la raison. Un trajet en avion ou en bateau de ligne régulière prend ses
// titres et son modus, ses cartes ont leur préfixe et il n'a pas de badge ;
// en accord préalable, ni cartes ni étapes. Son mode se dit en texte,
// avant la raison. Avec une partie terrestre (Q2.3.2.terrestre), celle-ci se
// dit aussi en texte, après la raison, et ses étapes viennent à part, sans
// badge (v10.2.1, R01 et R03 ; `rendu-resultats.mjs` de l'éditeur). Elle lit
// ce que lisent ces textes (`ce-que-lit-un-bloc.types.ts`).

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
  /** Ce que lit la fiche positive : ce que lisent ses textes. */
  static readonly LU = CeQueLitUnBlocFactory.lecture(
    {},
    VarianteDuResultat.LU_PAR_LE_LIBELLE,
    VarianteDuResultat.LU_PAR_LE_RANG_DU_TITRE,
    ContexteDuResultat.LU,
    TexteDeLaPermission.LU,
    FondementDeLAccordPrealable.LU,
    CartesEtBadges.LU,
  );

  /**
   * Le texte de la fiche de cette issue pour cette trace ; absent si les règles
   * n'ont pas donné de mode, ou si le catalogue n'a rien pour lui.
   */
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

// ---- implémentation ----

type LuParLaFiche = TraceDe<typeof TexteAcceptee.LU>;

// Le mode d'un trajet en ligne régulière, et celui de sa partie terrestre. Ces
// mots ne sont pas dans le catalogue : ce sont ceux de la projection et du
// rendu de l'éditeur (`integration_resultats/projection-positive.mjs` et
// `rendu-resultats.mjs`, v10.2.1).
const MODE_EN_LIGNE_REGULIERE =
  "Mode de transport : Avion ou bateau de ligne régulière";
const PARTIE_TERRESTRE = "Partie terrestre : ";
const TITRE_DE_LA_PARTIE_TERRESTRE = "Pour la partie terrestre du trajet";

type ModeDuTrajet = Pick<
  TexteDeLaFichePositive,
  "modeDuTrajet" | "partieTerrestre"
>;

// Le mode d'un trajet en ligne régulière, et sa partie terrestre si
// Q2.3.2.terrestre l'établit. Ses étapes sont celles du modus de son mode,
// sans badge : l'éditeur n'en donne aucun en ligne régulière (R01).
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

// Une demande d'accord préalable en ligne régulière n'a pas de cartes, même
// avec une partie terrestre (TS1014-J04, R01), ni étapes : elle ne garde que
// son introduction. Les étapes de la partie terrestre viennent à part.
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

// Pourquoi le transport est pris en charge : le contexte du soin pour la
// prescription médicale de transport, la permission pour le S3141, le contexte
// et la justification de l'accord pour une demande d'accord préalable.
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
