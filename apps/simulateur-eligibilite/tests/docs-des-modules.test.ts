// La documentation des modules, rendue exécutable (ADR-0043).
//
// Un module se décrit dans son `index.ts`, par une classe `Module`, et son
// `README.md` en est généré. Ce fichier vérifie que la description ne ment
// pas : le README est à jour, et les composants et les dépendances déclarés
// sont ceux du code.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { type Inventaire, ModulesDocs } from "../tooling/modules-docs";
import { racine } from "./inspection-des-sources";

// Les modules qui n'ont pas encore leur classe `Module`. La liste ne fait que
// rétrécir : `core/models`, puis `front/socle`, puis `front/models`.
const EN_ATTENTE = [
  "core/models/eligibilite",
  "core/models/eligibilite/faits",
  "core/models/fake",
  "core/models/fake/faits",
  "front/models/eligibilite",
  "front/models/fake",
  "front/socle",
  "front/socle/analytics",
  "front/socle/app",
  "front/socle/cerfa",
  "front/socle/developer-tools",
  "front/socle/questionnaire",
  "front/socle/rattachement",
  "front/socle/seeds",
  "front/socle/server-api",
  "front/socle/simulateur",
  "front/socle/theme",
  "front/socle/ui",
];

const COMMANDE = "pnpm --filter simulateur-eligibilite generer-modules-docs";

describe("la documentation des modules", () => {
  let inventaire: Inventaire;

  beforeAll(async () => {
    inventaire = await new ModulesDocs(
      racine,
      (fichier) => import(/* @vite-ignore */ join(racine, fichier)),
    ).inventaire();
  });

  it("chaque index déclare son module", () => {
    expect(
      inventaire.sansModule,
      "Un `index.ts` décrit son module par une classe qui étend `Module` " +
        "(`shared/module.vo.ts`) : un titre, une description, ses " +
        "composants. Sans elle, le module n'a pas de README. Un module " +
        "qui vient de recevoir sa classe sort de `EN_ATTENTE`.",
    ).toEqual(EN_ATTENTE);
  });

  it("un module déclare ses composants et ses dépendances, et eux seuls", () => {
    expect(
      inventaire.modules.flatMap(({ dossier, ecarts }) =>
        ecarts.map((ecart) => `${dossier} : ${ecart}`),
      ),
      "Les `components` d'un module sont ses sous-modules (les dossiers " +
        "du dessous qui ont un `index.ts`), par leur classe, et les paquets " +
        "npm que ses propres fichiers importent. Ses `uses` sont les " +
        "modules que ses fichiers importent, chacun avec son pourquoi ; " +
        "`from` nomme la classe d'un fichier du module qui importe un de " +
        "ses sous-modules. Une description qui " +
        "s'écarte du code ment à qui lit le README.",
    ).toEqual([]);
  });

  it("chaque README est à jour", () => {
    const perimes = inventaire.modules
      .filter(({ dossier, readme }) => readme !== surLeDisque(dossier))
      .map(({ dossier }) => `${dossier}/README.md`);
    expect(
      perimes,
      "Le README d'un module est généré d'après son `index.ts`, jamais " +
        `écrit à la main : corrige la classe \`Module\`, puis lance \`${COMMANDE}\`.`,
    ).toEqual([]);
  });
});

function surLeDisque(dossier: string): string | null {
  const fichier = join(racine, dossier, "README.md");
  return existsSync(fichier) ? readFileSync(fichier, "utf-8") : null;
}
