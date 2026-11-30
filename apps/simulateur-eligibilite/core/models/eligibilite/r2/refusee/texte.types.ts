// La forme du texte de la fiche patient négative, que `TexteRefusee` écrit et
// que l'écran affiche.

import type { BlocDeConsigne } from "../textes/blocs-de-consigne.types.ts";
import type { IssueNegative } from "../textes/catalogue.types.ts";
import type { Motif } from "../textes/motif.types.ts";

type Bloc = IssueNegative["finance"];

/** La fiche patient négative, et le titre que le prescripteur lit au-dessus. */
export type TexteDeLaFicheNegative = {
  readonly titreDuPrescripteur: string;
  readonly titreDuPatient: string;
  readonly raison: string;
  readonly informationInstitutionnelle: IssueNegative["institutionalInformation"];
  readonly consignes: {
    readonly titre: string;
    /** Absent quand le catalogue le laisse vide. */
    readonly sousTitre?: string;
    readonly blocs: readonly BlocDeConsigne[];
  };
  readonly finance: Bloc;
  /** Le motif de la raison. */
  readonly motifs: readonly Motif[];
};
