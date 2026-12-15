import type { AccesGrist } from "./grist/grist-api.client.ts";
import type { Build } from "./journal/journal-entry.entity.ts";

export type Env = Record<string, string | undefined>;

type FonctionnaliteEteinte = undefined;

export type Configuration = {
  port: number;
  grist: AccesGrist | FonctionnaliteEteinte;
  journal: string | FonctionnaliteEteinte;
  journalReadToken: string | FonctionnaliteEteinte;
  environment: string;
  build: Build;
  daterLesPremieresSimulations: boolean;
};
