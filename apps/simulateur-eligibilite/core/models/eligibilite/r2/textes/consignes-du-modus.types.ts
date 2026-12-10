import type { BlocDeConsigne } from "./blocs-de-consigne.types.ts";

export type Etape = {
  readonly numero: number;
  readonly titre: string;
  readonly blocs: readonly BlocDeConsigne[];
};

export type Introduction = {
  readonly title: string;
  readonly subtitle: string;
};

export type Consignes = {
  readonly introduction: string;
  readonly complement: readonly string[];
  readonly etapes: readonly Etape[];
};
