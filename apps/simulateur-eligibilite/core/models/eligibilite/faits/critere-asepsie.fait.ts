import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

export const critereAsepsie = unFait("fait_critere_asepsie")
  .ouiSi(given.question("Q1.2").answer().checked("11_ASEPSIE"))
  .nonSi(given.question("Q1.2").answer().isPresent())
  .nonSi(
    given.question("Q1.1").answer().isOneOf("1_SEUL", "2_AVEC_UN_PROCHE"),
    "Q1.2 ne se pose pas : aucun professionnel n'intervient.",
  )
  .sinon("Q1.2 n'est pas encore validée.");
