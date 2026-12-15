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
  chaqueHeure("signe de vie non écrit", () =>
    container.reportAlive.execute(new Date()),
  );
  const dater = container.daterLesPremieresSimulations;
  if (dater) {
    chaqueHeure("dates de première simulation non écrites", async () => {
      const { diffuses, notees } = await dater.execute();
      if (notees > 0) {
        console.log(
          `[simulateur] ${notees} date(s) de première simulation écrite(s) dans Grist, sur ${diffuses} établissement(s) diffusé(s)`,
        );
      }
    });
  }
});

function configurationOuArret(): Configuration {
  try {
    return lireConfiguration();
  } catch (erreur) {
    console.error(`[simulateur] ${(erreur as Error).message}`);
    process.exit(1);
  }
}

function chaqueHeure(echec: string, action: () => Promise<void>): void {
  const lancer = () =>
    action().catch((err: unknown) => {
      console.error(`[simulateur] ${echec}:`, err);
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
