import {
  Cible,
  FaitCatalogue,
  type GivenAnswers,
  ReadingFactory,
  unFait,
  type ValidatedAnswers,
} from "../../../../core/socle";
import type { Cibles } from "./declarations/cibles";
import type { Faits } from "./declarations/faits";
import type { Questions } from "./declarations/questions";

const given = new ReadingFactory<Questions, Faits>();

const BOISSONS: Record<Questions["boisson"], string | null> = {
  the: "thé",
  cafe: "café",
  rien: null,
};

const ACCOMPAGNEMENTS: Record<string, string | undefined> = {
  lait: "lait",
  sucre: "sucre",
};

export const CATALOGUE_DES_FAITS = new FaitCatalogue<Faits>(
  ["boisson", "accompagnements"],
  [
    unFait("boisson").vaut(
      given
        .question("boisson")
        .answer()
        .compute((boisson) =>
          boisson.hasAnswer() ? BOISSONS[boisson.value] : null,
        ),
    ),
    unFait("accompagnements").vaut(
      given
        .question("accompagnements")
        .answer()
        .compute((avec) =>
          avec.checkedBoxes().flatMap((item) => ACCOMPAGNEMENTS[item] ?? []),
        ),
    ),
  ],
);

export function faits(
  _answers: GivenAnswers<Questions>,
  validated: ValidatedAnswers<Questions>,
): Faits {
  return CATALOGUE_DES_FAITS.read(validated);
}

export function cibles({ boisson, accompagnements }: Faits): Cibles {
  if (boisson === null) return { commande: Cible.of(SANS_COMMANDE) };
  return {
    commande: Cible.of(
      accompagnements.length > 0
        ? `${boisson}, ${accompagnements.join(" et ")}`
        : boisson,
    ),
  };
}

export const SANS_COMMANDE = "aucune";
