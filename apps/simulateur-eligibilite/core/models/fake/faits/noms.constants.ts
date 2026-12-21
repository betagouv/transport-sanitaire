import type { Fait } from "../../../socle/index.ts";

export type Faits = {
  boisson: string | null;
  boisson_choisie: Fait<string>;
  accompagnements: readonly string[];
  lait: Fait;
  citron: Fait;
};

export const FAITS = [
  "boisson",
  "boisson_choisie",
  "accompagnements",
  "lait",
  "citron",
] as const satisfies readonly (keyof Faits)[];
