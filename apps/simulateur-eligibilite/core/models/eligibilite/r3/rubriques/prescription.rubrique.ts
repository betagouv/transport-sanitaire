import { given } from "../../questions/reponses.ts";
import type { Rubrique } from "./rubrique.types.ts";

export type Prescription = {
  readonly date_prescription: string;
};

export const PRESCRIPTION: Rubrique<Prescription> = {
  date_prescription: given.today().compute((jour) => jour.day() ?? ""),
};
