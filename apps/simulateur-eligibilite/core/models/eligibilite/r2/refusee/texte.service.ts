import { BlocsDeConsigne } from "../textes/blocs-de-consigne.service.ts";
import type { CatalogueResultats } from "../textes/catalogue.types.ts";
import type { TraceDe } from "../textes/ce-que-lit-un-bloc.types.ts";
import { MotifFactory } from "../textes/motif.factory.ts";
import { RaisonsNonEligibles } from "../textes/raison-non-eligible.service.ts";
import type { TexteDeLaFicheNegative } from "./texte.types.ts";

export class TexteRefusee {
  static readonly LU = RaisonsNonEligibles.LU;

  static fiche(
    catalogue: CatalogueResultats,
    trace: TraceDe<typeof TexteRefusee.LU>,
  ): TexteDeLaFicheNegative {
    const issue = catalogue.issues.ISSUE_NON_ELIGIBLE;
    const { intro, body } = issue.instructions;
    const raison = RaisonsNonEligibles.retenue(issue, trace);
    return {
      titreDuPrescripteur: issue.prescriberTitle,
      titreDuPatient: issue.title,
      raison: RaisonsNonEligibles.texte(raison, trace),
      informationInstitutionnelle: issue.institutionalInformation,
      consignes: {
        titre: intro.title,
        ...(intro.subtitle !== "" && { sousTitre: intro.subtitle }),
        blocs: BlocsDeConsigne.duTexte(body),
      },
      finance: issue.finance,
      motifs: [MotifFactory.de(raison)],
    };
  }
}
