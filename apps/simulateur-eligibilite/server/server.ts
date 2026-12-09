import path from "node:path";
import { fileURLToPath } from "node:url";
import { creerApp } from "./app.ts";
import { lireConfiguration } from "./configuration.adapter.ts";
import type { Configuration } from "./configuration.types.ts";
import { adaptersFor, createContainer } from "./container.ts";

const configuration = configurationOuArret();

const container = createContainer(adaptersFor(configuration));
const app = creerApp(container, { dossierDist: dossierDist() });

app.listen(configuration.port, () => {
  console.log(`[simulateur] à l'écoute sur le port ${configuration.port}`);
  chaqueHeure(() => container.reportAlive.execute(new Date()));
});

function configurationOuArret(): Configuration {
  try {
    return lireConfiguration();
  } catch (erreur) {
    console.error(`[simulateur] ${(erreur as Error).message}`);
    process.exit(1);
  }
}

function chaqueHeure(action: () => Promise<void>): void {
  const lancer = () =>
    action().catch((err: unknown) => {
      console.error("[simulateur] signe de vie non écrit:", err);
    });
  const prochaineHeure = () => {
    const ms = HEURE - (Date.now() % HEURE);
    setTimeout(() => {
      lancer();
      prochaineHeure();
    }, ms);
  };
  lancer();
  prochaineHeure();
}

const HEURE = 60 * 60 * 1000;

function dossierDist(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, "..", "dist");
}
