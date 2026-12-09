import { ReadingFactory } from "../../../socle/index.ts";
import type { Questions } from "../questions/reponses.types.ts";
import type { Faits } from "./noms.constants.ts";

const given = new ReadingFactory<Questions, Faits>();

export const BOISSON = given.question("boisson").answer();

export const AVEC = given.question("accompagnements").answer();

export const RIEN_COMMANDE = "Rien n'est commandé.";
export const PAS_ENCORE_VALIDES =
  "Les accompagnements ne sont pas encore validés.";
