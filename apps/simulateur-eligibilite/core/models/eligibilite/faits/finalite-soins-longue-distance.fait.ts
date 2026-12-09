import { unFait } from "../../../socle/index.ts";
import { given } from "./lectures-des-faits.ts";

const SOINS = given.question("Q1.3").answer();
const FINALITE = given.question("Q2.3.1.finalite").answer();
const SEANCES = ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"] as const;
const UNE_SEULE_SEANCE = SOINS.compute(
  (cochees) => SEANCES.filter((seance) => cochees.checked(seance)).length === 1,
);

export const finaliteSoinsLongueDistance = unFait(
  "fait_finalite_soins_longue_distance",
)
  .ouiSi(
    given
      .question("Q2.1")
      .answer()
      .isOneOf(
        "1_CONSULTATION",
        "2_DENTISTE_OU_SAGE_FEMME",
        "3_IMAGERIE",
        "4_BIOLOGIE",
        "5_PARAMEDICAL",
      ),
    "Un soin ou un examen motive ce déplacement.",
  )
  .ouiSi(
    given
      .question("Q2.1.g")
      .answer()
      .isOneOf("1_ENTREE", "2_SORTIE", "3_ADMISSION_HAD"),
    "Un segment de soin établi.",
  )
  .ouiSi(
    SOINS.checked("2_ALD").and(
      given.question("Q1.3.b").answer().is("1_LIEN_DIRECT"),
    ),
    "Un soin ou un examen lié à l'ALD.",
  )
  .ouiSi(UNE_SEULE_SEANCE, "Une séance motive ce déplacement.")
  .ouiSi(FINALITE.is("1_OUI"))
  .nonSi(FINALITE.is("2_NON"), "Le déplacement n'est pas nécessaire aux soins.")
  .sinon("Aucune réponse ne prouve la finalité de soins.");
