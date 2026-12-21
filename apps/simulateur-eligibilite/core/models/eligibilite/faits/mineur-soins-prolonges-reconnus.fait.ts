import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const cas = given.question("Q1.3").answer();
const case8 = cas.checked("8_MINEUR_SOINS_CONTINUS");
const reconnaissance = given.question("Q2.2.4").answer();

export const mineurSoinsProlongesReconnus = unFait(
  "fait_mineur_soins_prolonges_reconnus",
)
  .nonSi(cas.isPresent().and(case8.not()))
  .nonSi(
    case8.and(given.question("Q1.1").answer().is("1_SEUL")),
    "Le patient se déplace seul.",
  )
  .ouiSi(reconnaissance.is("1_OUI"))
  .nonSi(reconnaissance.is("2_NON"))
  .inconnuSi(
    case8,
    "La reconnaissance par le service médical n'est pas encore établie.",
  )
  .sinon("Q1.3 n'est pas encore validée.");
