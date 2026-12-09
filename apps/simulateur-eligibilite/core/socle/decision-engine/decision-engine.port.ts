export interface DecisionEngine<Faits, Cibles> {
  cibles(faits: Faits): Cibles;
  cible<Nom extends keyof Cibles>(faits: Faits, nom: Nom): Cibles[Nom];
  lazyCibles(faits: Faits): Cibles;
}
