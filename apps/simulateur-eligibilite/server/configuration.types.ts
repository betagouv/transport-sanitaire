import type { AccesGrist } from "./grist/grist-api.client.ts";
import type { Build } from "./journal/journal-entry.entity.ts";

export type Env = Record<string, string | undefined>;

export type Configuration = {
  port: number;
  grist: AccesGrist | undefined;
  journal: string | undefined;
  journalReadToken: string | undefined;
  environment: string;
  build: Build;
};
