import { readFileSync } from "node:fs";
import { z } from "zod";
import {
  ErreurDeConfiguration,
  type ProblemeDeConfiguration,
} from "./configuration.error.ts";
import type { Configuration, Env } from "./configuration.types.ts";

export function lireConfiguration(env: Env = process.env): Configuration {
  const schema = enProduction(env) ? EN_PRODUCTION : VARIABLES;
  const lu = schema.safeParse(sansValeursVides(env));
  if (!lu.success) throw new ErreurDeConfiguration(problemesDe(lu.error));
  const variables = lu.data;
  const cleApi = variables.GRIST_API_KEY;
  const grist =
    cleApi && variables.GRIST_DOC_URL
      ? { cleApi, docUrl: variables.GRIST_DOC_URL }
      : sansGrist();
  const journal = variables.SCALINGO_POSTGRESQL_URL ?? sansJournal();
  return {
    port: variables.PORT,
    grist,
    journal,
    journalReadToken: variables.JOURNAL_READ_TOKEN,
    environment: variables.APP,
    build: {
      app_version: versionDeLApp(),
      commit_sha: variables.CONTAINER_VERSION?.slice(0, 7) ?? "inconnu",
    },
    daterLesPremieresSimulations: datesDemandeesEtPossibles(
      variables.FF_DATER_LES_PREMIERES_SIMULATIONS,
      grist !== undefined && journal !== undefined,
    ),
  };
}

const VARIABLES = z.object({
  PORT: z.coerce
    .number({ error: "doit être un numéro de port" })
    .int({ error: "doit être un entier" })
    .positive({ error: "doit être un entier positif" })
    .default(3000),
  GRIST_DOC_URL: z.url({ error: "doit être une URL" }).optional(),
  SCALINGO_POSTGRESQL_URL: z.url({ error: "doit être une URL" }).optional(),
  JOURNAL_READ_TOKEN: z
    .string()
    .min(32, { error: "doit compter au moins 32 caractères" })
    .optional(),
  GRIST_API_KEY: z.string().optional(),
  APP: z.string().default("local"),
  FF_DATER_LES_PREMIERES_SIMULATIONS: z.string().optional(),
  CONTAINER_VERSION: z
    .string()
    .regex(/^[0-9a-f]{7,40}$/)
    .optional()
    .catch(undefined),
});

const SANS_DEFAUT =
  "sans valeur par défaut, elle doit être posée en production";

const EN_PRODUCTION = VARIABLES.extend({
  GRIST_DOC_URL: z.url({
    error: (probleme) =>
      probleme.input === undefined ? SANS_DEFAUT : "doit être une URL",
  }),
  GRIST_API_KEY: z.string({ error: SANS_DEFAUT }),
});

function problemesDe(erreur: z.ZodError): ProblemeDeConfiguration[] {
  return erreur.issues.map((probleme) => ({
    variable: String(probleme.path[0]),
    raison: probleme.message,
  }));
}

function enProduction(env: Env): boolean {
  return env.NODE_ENV?.trim() === "production";
}

function sansValeursVides(env: Env): Env {
  const remplies = Object.entries(env).filter(([, brut]) => brut?.trim());
  return Object.fromEntries(remplies.map(([nom, brut]) => [nom, brut?.trim()]));
}

function versionDeLApp(): string {
  const chemin = new URL("../package.json", import.meta.url);
  const { version } = JSON.parse(readFileSync(chemin, "utf8")) as {
    version: string;
  };
  return version;
}

function datesDemandeesEtPossibles(
  demande: string | undefined,
  possible: boolean,
): boolean {
  if (demande === undefined) return false;
  if (demande !== "true") {
    console.warn(
      `[simulateur] FF_DATER_LES_PREMIERES_SIMULATIONS vaut « ${demande} » au lieu de true — dates de première simulation non écrites dans Grist.`,
    );
    return false;
  }
  if (!possible) {
    console.warn(
      "[simulateur] FF_DATER_LES_PREMIERES_SIMULATIONS posée sans Grist ou sans journal — dates de première simulation non écrites.",
    );
  }
  return possible;
}

function sansJournal(): undefined {
  console.warn(
    "[simulateur] SCALINGO_POSTGRESQL_URL absente — journal des parcours désactivé, aucun événement n'est gardé.",
  );
  return undefined;
}

function sansGrist(): undefined {
  console.warn(
    "[simulateur] GRIST_API_KEY ou GRIST_DOC_URL absente — référentiel snapshot (dev/fallback).",
  );
  return undefined;
}
