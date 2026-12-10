import { given, question } from "../../question.ts";
import { DEBUT } from "./debut.question.ts";

const fin = question.datetime("fin", "Quand finit-il ?");

const reponse = given.question(fin).answer();
const finAvantDebut = reponse
  .toDate()
  .isBefore(given.question(DEBUT).answer().toDate());
const finUnDimanche = reponse.compute(({ value }) =>
  value ? isSunday(value) : false,
);

export const FIN = fin
  .hint(
    "Démontre : deux messages ensemble, sous la même réponse. Une fin avant le début, un jour de fermeture : choisissez un dimanche avant le début pour voir les deux. Corrigée, la page se valide.",
  )
  .inconsistentWhen(finAvantDebut, "La fin du retrait précède son début.")
  .inconsistentWhen(
    finUnDimanche,
    "Le comptoir est fermé le dimanche : choisissez un autre jour.",
  );

function isSunday(dateTime: string): boolean {
  return new Date(dateTime).getDay() === 0;
}
