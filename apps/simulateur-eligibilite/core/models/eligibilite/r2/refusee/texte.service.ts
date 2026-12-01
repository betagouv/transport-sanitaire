// Le texte de la fiche patient négative, pour `ISSUE_NON_ELIGIBLE`.
// Une fonction pure, sans React.
//
// Tous les mots viennent du catalogue de l'éditeur, recopiés tels quels. Ce
// fichier choisit la raison, puis range les textes de la fiche : il n'en écrit
// aucun. Elle lit ce que lit la raison (`ce-que-lit-un-bloc.types.ts`). Depuis la
// v10.1.4 (TS1014-J05), ni cartes ni conseil sur l'ALD : le bloc de ce que
// l'Assurance Maladie ne rembourse pas les remplace.

import { BlocsDeConsigne } from "../textes/blocs-de-consigne.service.ts";
import type { CatalogueResultats } from "../textes/catalogue.types.ts";
import type { TraceDe } from "../textes/ce-que-lit-un-bloc.types.ts";
import { MotifFactory } from "../textes/motif.factory.ts";
import { RaisonsNonEligibles } from "../textes/raison-non-eligible.service.ts";
import type { TexteDeLaFicheNegative } from "./texte.types.ts";

export class TexteRefusee {
  /** Ce que lit la fiche négative : ce que lit sa raison. */
  static readonly LU = RaisonsNonEligibles.LU;

  /** Le texte de la fiche négative pour cette trace. */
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
