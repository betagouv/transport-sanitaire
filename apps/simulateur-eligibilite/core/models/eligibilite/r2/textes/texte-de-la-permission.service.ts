// Les textes propres à `ISSUE_S3141` : la phrase de la permission, son
// motif (`motif.types.ts`), et le motif administratif du modus. Des fonctions pures
// de la trace, sans React.
//
// L'éditeur les choisit sur Q2.8.5 (`permissionRepeated`) et sur l'ambulance.
// Les quatre phrases ne reprennent pas les motifs administratifs de la
// prescription médicale de transport (README de l'éditeur). Sans réponse à
// Q2.8.5, le catalogue ne dit pas quoi montrer : aucune phrase n'est choisie
// à sa place. La phrase déclare ce qu'elle lit des cibles
// (`ce-que-lit-un-bloc.types.ts`) ; le motif n'en lit rien.

import { given } from "../../questions/reponses.ts";
import type { AucunTexte, CatalogueResultats } from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { ReponsesLues, TraceDe } from "./ce-que-lit-un-bloc.types.ts";

type IssueS3141 = CatalogueResultats["issues"]["ISSUE_S3141"];

export class TexteDeLaPermission {
  /** Ce que lit la phrase de la permission : l'ambulance. */
  static readonly LU = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles("cible_mode_ambulance"),
  });

  /** La phrase qui dit pourquoi la permission ouvre le transport, et son motif. */
  static phrase(
    issue: IssueS3141,
    trace: TraceDe<typeof TexteDeLaPermission.LU>,
  ): Texte | AucunTexte {
    if (trace.permissionRepeated === undefined) return undefined;
    const repetee = trace.permissionRepeated ? "R" : "U";
    const ambulance = trace.cibles.cible_mode_ambulance.isOui() ? "-B" : "";
    return texte(issue.permissionPhrases, `E-S3141-${repetee}${ambulance}`);
  }

  /** Le motif administratif du modus : une permission, ou plusieurs. */
  static motifAdministratif(
    issue: IssueS3141,
    trace: ReponsesLues,
  ): string | AucunTexte {
    if (trace.permissionRepeated === undefined) return undefined;
    const suffixe = trace.permissionRepeated ? "N" : "1";
    return texte(issue.permissionAdministrative, `MA-S3141-${suffixe}`)?.text;
  }
}

// ---- implémentation ----

type Texte = { readonly id: string; readonly text: string };

function texte(textes: readonly Texte[], id: string): Texte | AucunTexte {
  return textes.find((candidat) => candidat.id === id);
}
