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
