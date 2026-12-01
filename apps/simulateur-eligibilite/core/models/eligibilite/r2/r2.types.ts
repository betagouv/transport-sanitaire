// Ce que dit le résultat de R2 : sa trace, la feuille du patient, et le
// `ResultatR2` que le métier calcule (`r2.service.ts`) et que l'écran affiche.

import type { AcceptedIssueId, OrientedIssueId } from "../cibles/issue.vo.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { TexteDeLaFichePositive } from "./acceptee/texte.types.ts";
import type { TexteDuPrescripteur } from "./orientee/texte.types.ts";
import type { TexteDeLaFicheNegative } from "./refusee/texte.types.ts";
import type { Lu, ReponsesLues } from "./textes/ce-que-lit-un-bloc.types.ts";

/**
 * Tout ce que les blocs de R2 peuvent lire, pour des réponses et leurs
 * cibles. Un bloc n'en reçoit que ce qu'il déclare (`TraceDe`).
 */
export type Trace = Lu<keyof Cibles & string, keyof Faits & string> &
  ReponsesLues;

/**
 * Ce que le patient reçoit avec une fiche : la phrase qui l'annonce
 * (point 28), et l'invitation à donner son avis par courriel (TS1014-J01).
 * `avis.texte` se termine par une espace : le courriel le suit.
 */
export type FeuilleDuPatient = {
  readonly introduction: string;
  readonly avis: { readonly texte: string; readonly courriel: string };
};

/**
 * Le résultat de R2, d'après ses réponses : un cas, et ce qu'il porte. Les
 * cas sans fiche ne portent que leur phrase, s'ils en ont une de l'éditeur.
 */
export type ResultatR2 =
  | {
      readonly cas: "hors circuit";
      readonly titre: string;
      readonly texte: string;
    }
  | { readonly cas: "sans issue" }
  | { readonly cas: "sans mode" }
  | {
      readonly cas: "acceptée";
      readonly issue: AcceptedIssueId;
      readonly fiche: TexteDeLaFichePositive;
      readonly feuille: FeuilleDuPatient;
    }
  | {
      readonly cas: "refusée";
      readonly fiche: TexteDeLaFicheNegative;
      readonly feuille: FeuilleDuPatient;
    }
  | {
      readonly cas: "orientée";
      readonly issue: OrientedIssueId;
      readonly page: TexteDuPrescripteur;
    };

/** Le résultat attend le catalogue : une issue le demande. */
export type DemandeLeCatalogue = undefined;
