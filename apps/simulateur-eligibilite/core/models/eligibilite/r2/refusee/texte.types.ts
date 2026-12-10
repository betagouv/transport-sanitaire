import type { BlocDeConsigne } from "../textes/blocs-de-consigne.types.ts";
import type { IssueNegative } from "../textes/catalogue.types.ts";
import type { Motif } from "../textes/motif.types.ts";

type Bloc = IssueNegative["finance"];

export type TexteDeLaFicheNegative = {
  readonly titreDuPrescripteur: string;
  readonly titreDuPatient: string;
  readonly raison: string;
  readonly informationInstitutionnelle: IssueNegative["institutionalInformation"];
  readonly consignes: {
    readonly titre: string;
    readonly sousTitre?: string;
    readonly blocs: readonly BlocDeConsigne[];
  };
  readonly finance: Bloc;
  readonly motifs: readonly Motif[];
};
