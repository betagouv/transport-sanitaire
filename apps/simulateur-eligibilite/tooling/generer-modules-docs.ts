// Écrit le `README.md` de chaque module d'après la classe `Module` de son
// `index.ts` (ADR-0043). Les index se chargent par Vite : ceux de l'écran
// réexportent des composants React, que Node seul ne sait pas lire.

import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { ModulesDocs } from "./modules-docs.ts";

const racine = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const vite = await createServer({
  root: racine,
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, ws: false },
  optimizeDeps: { noDiscovery: true },
  // Le DSFR s'importe par dossier (`./fr`), ce que Node refuse : Vite le lit.
  ssr: { noExternal: ["@codegouvfr/react-dsfr"] },
});

try {
  const { modules } = await new ModulesDocs(racine, (fichier) =>
    vite.ssrLoadModule(`/${fichier}`),
  ).inventaire();
  for (const { dossier, readme } of modules) {
    writeFileSync(join(racine, dossier, "README.md"), readme);
    console.log(`✓ ${dossier}/README.md`);
  }
} finally {
  await vite.close();
}
