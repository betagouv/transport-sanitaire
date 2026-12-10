import type { Answered, Reading } from "../../../../../socle/index.ts";
import type { Nature } from "../../p2/lieux/natures-du-lieu.constants.ts";
import type { Context as Contexte } from "../../question.types.ts";
import type { Categorie } from "../lieux/categories-du-lieu.constants.ts";
import type { NonChoisie } from "../lieux/categories-du-lieu.types.ts";

export type Etat = {
  readonly categorie: Reading<Categorie | undefined>;
  readonly nature: Reading<Nature | undefined>;
};

export type Categories = {
  readonly categorie: Answered;
  readonly categorieLue: (contexte: Contexte) => Categorie | NonChoisie;
};

export type Rappel = (
  contexte: Contexte,
) => ReadonlyArray<{ label: string; value: string }> | SansRappel;

type SansRappel = undefined;
