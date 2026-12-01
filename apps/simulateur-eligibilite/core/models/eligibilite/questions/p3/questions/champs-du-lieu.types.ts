// Ce que les champs d'un lieu du trajet lisent pour se bâtir
// (`champs-du-lieu.factory.ts`).

import type { Answered, Reading } from "../../../../../socle/index.ts";
import type { Nature } from "../../p2/lieux/natures-du-lieu.constants.ts";
import type { Context as Contexte } from "../../question.types.ts";
import type { Categorie } from "../lieux/categories-du-lieu.constants.ts";
import type { NonChoisie } from "../lieux/categories-du-lieu.types.ts";

/** Ce que les champs savent du lieu à leur place sur la page. */
export type Etat = {
  readonly categorie: Reading<Categorie | undefined>;
  readonly nature: Reading<Nature | undefined>;
};

/** La catégorie du lieu : sa question, et celle que lit la page. */
export type Categories = {
  readonly categorie: Answered;
  readonly categorieLue: (contexte: Contexte) => Categorie | NonChoisie;
};

/** Le rappel de ce que P2 établit, sur le champ qui le porte. */
export type Rappel = (
  contexte: Contexte,
) => ReadonlyArray<{ label: string; value: string }> | SansRappel;

/** P2 n'établit rien à rappeler sur ce champ. */
type SansRappel = undefined;
