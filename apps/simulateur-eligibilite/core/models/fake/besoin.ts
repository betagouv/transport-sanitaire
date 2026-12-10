import { given } from "./questions/reponses.ts";

export const BESOIN = given
  .question("boisson")
  .answer()
  .is("cafe")
  .compute((cafe) => (cafe ? "prescribe" : "check"));
