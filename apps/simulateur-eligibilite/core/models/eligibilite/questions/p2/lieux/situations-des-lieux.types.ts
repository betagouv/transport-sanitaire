import type { Nature } from "./natures-du-lieu.constants.ts";

export type Etablie = { readonly nature: Nature; readonly rappel: string };

export type Bornee = { readonly natures: readonly Nature[] };

export type Role = Etablie | Bornee;

export type Lieux = { readonly depart?: Role; readonly arrivee?: Role };

export type Orientation = "aller" | "retour";
