import type { AcceptedIssueId, OrientedIssueId } from "../cibles/issue.vo.ts";
import type { Cibles } from "../cibles/noms.constants.ts";
import type { Faits } from "../faits/noms.constants.ts";
import type { TexteDeLaFichePositive } from "./acceptee/texte.types.ts";
import type { TexteDuPrescripteur } from "./orientee/texte.types.ts";
import type { TexteDeLaFicheNegative } from "./refusee/texte.types.ts";
import type { Lu, ReponsesLues } from "./textes/ce-que-lit-un-bloc.types.ts";

export type Trace = Lu<keyof Cibles & string, keyof Faits & string> &
  ReponsesLues;

export type FeuilleDuPatient = {
  readonly introduction: string;
  readonly avis: { readonly texte: string; readonly courriel: string };
};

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

export type DemandeLeCatalogue = undefined;
