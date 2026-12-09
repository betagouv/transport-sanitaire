import type { CarteAffichee } from "../textes/cartes-et-badges.types.ts";
import type { Bloc } from "../textes/catalogue.types.ts";
import type { Consignes } from "../textes/consignes-du-modus.types.ts";
import type { Motif } from "../textes/motif.types.ts";

export type TexteDeLaFichePositive = {
  readonly titreDuPrescripteur: string;
  readonly titreDuPatient: string;
  readonly raison?: string;
  readonly cartes: readonly CarteAffichee[];
  readonly modeDuTrajet?: string;
  readonly partieTerrestre?: PartieTerrestre;
  readonly consignes: Consignes;
  readonly finance: Bloc;
  readonly motifs: readonly Motif[];
};

export type PartieTerrestre = {
  readonly mode: string;
  readonly titre: string;
  readonly etapes: Consignes["etapes"];
};
