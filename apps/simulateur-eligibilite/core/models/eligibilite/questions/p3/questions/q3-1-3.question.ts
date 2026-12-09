import { Q2_8_5 } from "../../p2/questions/q2-8-5.question.ts";
import { Q2_8_6_A } from "../../p2/questions/q2-8-6.question.ts";
import { given, question } from "../../question.ts";
import type { Context, Inconnu } from "../../question.types.ts";
import { unS3141 } from "../conditions/supports-du-complement.condition.ts";

const declaree = question.number(
  "Q3.1.3",
  "Combien d’allers-retours faut-il prescrire par mois pour ces permissions de sortie ?",
);

type Rappel = { readonly label: string; readonly value: string }[];

const semaines = given.question(Q2_8_6_A).answer();

const desTrajetsMensuelsAPoser = unS3141.and(
  given.question(Q2_8_5).answer().is("1_OUI"),
);

const JOURS_D_UN_MOIS = 31;
const JOURS_D_UNE_SEMAINE = 7;

function allersRetoursMensuelsAuPlus(
  semaines: number | Inconnu,
): number | Inconnu {
  if (semaines === undefined || semaines < 1) return undefined;
  return Math.ceil(JOURS_D_UN_MOIS / (JOURS_D_UNE_SEMAINE * semaines));
}

const desTrajetsAuDelaDeLaFrequence = given
  .question(declaree)
  .answer()
  .computeWith(semaines, (nombre, frequence) => {
    const maximum = allersRetoursMensuelsAuPlus(frequence.value);
    return (
      maximum !== undefined &&
      nombre.value !== undefined &&
      nombre.value > maximum
    );
  });

const FREQUENCE_DEPASSEE = semaines.compute(
  ({ value }) =>
    `Avec une permission toutes les ${value} semaine(s), un mois compte au plus ${allersRetoursMensuelsAuPlus(value)} allers-retours.`,
);

function rappelDesPermissions({ answers }: Context): Rappel {
  const semaines = answers.question(Q2_8_6_A).value;
  if (semaines === undefined || semaines < 1) return [];
  const frequence =
    semaines === 1
      ? "Une permission aller-retour par semaine"
      : `Une permission aller-retour toutes les ${semaines} semaines`;
  return [{ label: "Fréquence", value: frequence }];
}

export const Q3_1_3 = declaree
  .hint("Exemple : 2 allers-retours par mois = 2 allers et 2 retours par mois.")
  .integer()
  .min(1)
  .unit("aller(s)-retour(s) par mois")
  .mattersWhile(desTrajetsMensuelsAPoser)
  .reminderFrom(rappelDesPermissions)
  .inconsistentWhen(desTrajetsAuDelaDeLaFrequence, FREQUENCE_DEPASSEE);
