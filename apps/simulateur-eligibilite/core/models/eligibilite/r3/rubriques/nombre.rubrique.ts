import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Nombre = {
  readonly nombre?: string;
};

export const NOMBRE: Rubrique<Nombre> = {
  nombre: given
    .question("Q3.1.1")
    .answer()
    .compute(({ value }) => (value === undefined ? undefined : String(value))),
};
