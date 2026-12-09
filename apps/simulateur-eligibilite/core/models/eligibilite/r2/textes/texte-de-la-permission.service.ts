import { given } from "../../questions/reponses.ts";
import type { AucunTexte, CatalogueResultats } from "./catalogue.types.ts";
import { CeQueLitUnBlocFactory } from "./ce-que-lit-un-bloc.factory.ts";
import type { ReponsesLues, TraceDe } from "./ce-que-lit-un-bloc.types.ts";

type IssueS3141 = CatalogueResultats["issues"]["ISSUE_S3141"];

export class TexteDeLaPermission {
  static readonly LU = CeQueLitUnBlocFactory.lecture({
    cibles: given.cibles("cible_mode_ambulance"),
  });

  static phrase(
    issue: IssueS3141,
    trace: TraceDe<typeof TexteDeLaPermission.LU>,
  ): Texte | AucunTexte {
    if (trace.permissionRepeated === undefined) return undefined;
    const repetee = trace.permissionRepeated ? "R" : "U";
    const ambulance = trace.cibles.cible_mode_ambulance.isOui() ? "-B" : "";
    return texte(issue.permissionPhrases, `E-S3141-${repetee}${ambulance}`);
  }

  static motifAdministratif(
    issue: IssueS3141,
    trace: ReponsesLues,
  ): string | AucunTexte {
    if (trace.permissionRepeated === undefined) return undefined;
    const suffixe = trace.permissionRepeated ? "N" : "1";
    return texte(issue.permissionAdministrative, `MA-S3141-${suffixe}`)?.text;
  }
}

type Texte = { readonly id: string; readonly text: string };

function texte(textes: readonly Texte[], id: string): Texte | AucunTexte {
  return textes.find((candidat) => candidat.id === id);
}
