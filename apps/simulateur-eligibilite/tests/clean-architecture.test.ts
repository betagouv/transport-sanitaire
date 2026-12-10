import { dirname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import {
  astDe,
  importsDe,
  paquetsDe,
  racine,
  sources,
} from "./inspection-des-sources";
import { estUnImportDuPaquetDeSonModule } from "./modules-d-adaptateur";

const JOURNAL = ["server/journal", "front/socle/analytics"];

const duDomaine = (cible: string) =>
  /\.(entity|vo|usecase|port)(\.ts)?$/.test(cible);

const estUnTypeDuMetier = (fichier: string, cible: string) =>
  /^core\/.*\.types(\.ts)?$/.test(cible) &&
  importsDeTypeDe(fichier).includes(cible);

function importsDeTypeDe(fichier: string): string[] {
  return astDe(fichier)
    .statements.filter(ts.isImportDeclaration)
    .filter((instruction) => instruction.importClause?.isTypeOnly === true)
    .map((instruction) => instruction.moduleSpecifier)
    .filter(ts.isStringLiteral)
    .map((specificateur) =>
      relative(
        racine,
        resolve(dirname(join(racine, fichier)), specificateur.text),
      ),
    );
}

const RACINES = ["core", "front", "server", "shared"];

const SANS_PAQUET_PARTOUT = ["core"];
const SANS_PAQUET_DANS_LE_DOMAINE = ["front", "server", "shared"];

const estUnModuleNodeDuServeur = (
  fichier: string,
  paquet: string | undefined,
) => fichier.startsWith("server/") && paquet?.startsWith("node:");

const dansLeDomaine = (fichier: string) =>
  /\.(entity|vo|service|usecase|port|error|factory|types|constants|fait|question)\.ts$/.test(
    fichier,
  );

const estUneValidation = (fichier: string) => fichier.endsWith(".schema.ts");

const estUnImportDeZodDUneValidation = (
  fichier: string,
  paquet: string | undefined,
) => estUneValidation(fichier) && paquet === "zod";

const estUnImportTypeDeReactQuiDisparaitALaCompilation = (
  fichier: string,
  paquet: string | undefined,
) =>
  fichier.startsWith("front/") &&
  fichier.endsWith(".types.ts") &&
  paquet === "react" &&
  tousLesImportsDeReactDisparaissentALaCompilation(fichier);

function tousLesImportsDeReactDisparaissentALaCompilation(
  fichier: string,
): boolean {
  const importsDeType = astDe(fichier).statements.filter(
    (instruction) =>
      ts.isImportDeclaration(instruction) &&
      ts.isStringLiteral(instruction.moduleSpecifier) &&
      instruction.moduleSpecifier.text === "react" &&
      instruction.importClause?.isTypeOnly === true,
  );
  return importsDeType.length === paquetsDe(fichier).filter(estReact).length;
}

const estReact = (paquet: string | undefined) => paquet === "react";

const estUnAdaptateur = (fichier: string) => /\.adapter(\.ts)?$/.test(fichier);

const ASSEMBLEURS_DE_RACINE = [
  "server/server.ts",
  "server/app.ts",
  "front/main.tsx",
];
const assemble = (fichier: string) =>
  fichier.endsWith("/index.ts") ||
  /(^|\/)container\.ts$/.test(fichier) ||
  ASSEMBLEURS_DE_RACINE.includes(fichier);

const MOTEUR_DU_MODELE =
  "core/socle/decision-engine/publicodes-decision-engine.adapter.ts";
const leModeleChargeLeMoteur = (fichier: string, cible: string) =>
  fichier.startsWith("core/models/") && cible === MOTEUR_DU_MODELE;

describe("le sens des dépendances", () => {
  it("le domaine n'importe pas un adaptateur", () => {
    const fautifs = sources(...RACINES)
      .filter((f) => !estUnAdaptateur(f) && !assemble(f))
      .flatMap((f) =>
        importsDe(f)
          .filter((cible) => estUnAdaptateur(cible))
          .filter((cible) => !leModeleChargeLeMoteur(f, cible))
          .map((cible) => `${f} → ${cible}`),
      );
    expect(
      fautifs,
      "Un adaptateur (`.adapter.ts`) dépend du domaine, jamais l'inverse " +
        "(ARCH-004). Déclare ce que tu attends dans un port (`.port.ts`), et " +
        "reçois l'adaptateur en paramètre.",
    ).toEqual([]);
  });

  it("une bibliothèque externe reste derrière un port, un `.types.ts` du front n'important `react` que par un type effacé à la compilation", () => {
    const fautifs = [
      ...sources(...SANS_PAQUET_PARTOUT).filter((f) => !estUnAdaptateur(f)),
      ...sources(...SANS_PAQUET_DANS_LE_DOMAINE).filter(
        (f) => dansLeDomaine(f) || estUneValidation(f),
      ),
    ].flatMap((f) =>
      paquetsDe(f)
        .filter((paquet) => !estUnImportDuPaquetDeSonModule(f, paquet))
        .filter((paquet) => !estUnModuleNodeDuServeur(f, paquet))
        .filter((paquet) => !estUnImportDeZodDUneValidation(f, paquet))
        .filter(
          (paquet) =>
            !estUnImportTypeDeReactQuiDisparaitALaCompilation(f, paquet),
        )
        .map((paquet) => `${f} → ${paquet}`),
    );
    expect(
      fautifs,
      "Seul un adaptateur (`.adapter.ts`), ou une pièce de son module, importe un " +
        "paquet (ARCH-004), sauf " +
        "`zod` dans un `.schema.ts` et `import type` de `react` dans un " +
        "`.types.ts` de `front/` : le " +
        "domaine tient sans lui, et en changer ne touche qu'un fichier. Passe " +
        "par le port de l'adaptateur, ou écris-en un.",
    ).toEqual([]);
  });
});

describe("le journal des parcours", () => {
  it("seul l'adaptateur PostgreSQL du journal connaît la base", () => {
    const fautifs = sources("server/journal").filter(
      (f) =>
        f !== "server/journal/postgres-journal.adapter.ts" &&
        importsDe(f).some(
          (cible) =>
            cible.startsWith("server/postgres/") ||
            cible.startsWith("server/grist/"),
        ),
    );
    expect(
      fautifs,
      "Le journal des parcours est derrière un port, `server/journal/journal.port.ts` " +
        "(ARCH-004) : PostgreSQL n'est que son adaptateur du moment, après " +
        "Grist. Le reste du journal ne connaît ni la base ni ses types : passe " +
        "par le port, ou ajoute ce qui manque à l'adaptateur.",
    ).toEqual([]);
  });

  it("seul le client PostgreSQL importe le pilote de la base", () => {
    const fautifs = sources("server")
      .filter((f) => f !== "server/postgres/postgres.client.ts")
      .filter((f) => paquetsDe(f).some((paquet) => paquet === "pg"));
    expect(
      fautifs,
      "Le pilote `pg` reste derrière `server/postgres/postgres.client.ts`, " +
        "comme Grist derrière son client : un adaptateur reçoit `Sql`, que " +
        "la base des tests (PGlite) remplit aussi.",
    ).toEqual([]);
  });

  it("le journal et la mesure d'audience ne lisent du métier qu'un type, et une valeur ajoutée au modèle casse leur traduction", () => {
    const fautifs = sources(...JOURNAL)
      .filter(duDomaine)
      .flatMap((f) =>
        importsDe(f)
          .filter((cible) => !duDomaine(cible) && !cible.startsWith("shared/"))
          .filter((cible) => !estUnTypeDuMetier(f, cible))
          .map((cible) => `${f} → ${cible}`),
      );
    expect(
      fautifs,
      "Entités, objets-valeurs, use cases et ports (`.entity.ts`, `.vo.ts`, " +
        "`.usecase.ts`, `.port.ts`) " +
        "forment le domaine du journal et de la mesure d'audience (ARCH-004). " +
        "Ils ne connaissent ni HTTP, ni Grist, ni l'écran : un adaptateur " +
        "(`.adapter.ts`) les relie à l'extérieur. Passe ce qui manque en " +
        "paramètre, ou déclare-le dans un port. Seul un type du métier se " +
        "lit, par un `import type` d'un `.types.ts` de `core/`.",
    ).toEqual([]);
  });
});
