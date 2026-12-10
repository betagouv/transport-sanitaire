import type { Fait } from "../../../socle/index.ts";

export type Faits = {
  boisson: string | null;
  accompagnements: readonly string[];
  lait: Fait;
  citron: Fait;
};

export const FAITS = [
  "boisson",
  "accompagnements",
  "lait",
  "citron",
] as const satisfies readonly (keyof Faits)[];
