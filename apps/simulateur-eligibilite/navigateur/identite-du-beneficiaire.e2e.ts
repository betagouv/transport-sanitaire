import { readFile } from "node:fs/promises";
import {
  expect,
  type Frame,
  type FrameLocator,
  type Page,
} from "@playwright/test";
import { ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE } from "./simulateur.ts";
import { jusquAuResultat, seRattacher, test } from "./simulateur-embarque.ts";

const IDENTITE = {
  naissance: "Zéphyrine",
  prenom: "Quarante-Deux",
  usage: "Trébuchet",
};
const COMPOSEE = `${IDENTITE.naissance} ${IDENTITE.usage} ${IDENTITE.prenom}`;
const VALEURS = [IDENTITE.naissance, IDENTITE.prenom, IDENTITE.usage, COMPOSEE];

const NAISSANCE = { name: "Nom de naissance de la personne transportée" };
const PRENOM = { name: "Prénom de la personne transportée" };
const USAGE = { name: "Nom d’usage de la personne transportée (facultatif)" };

test("l'identité du bénéficiaire ne quitte pas l'onglet", async ({
  page,
  simulateur,
  mesuresInterceptees,
}) => {
  const requetes = ecouterLesRequetes(page);
  await allerJusquAuDocument(simulateur);
  const nom = await telechargerLeDocument(page, simulateur);
  expect(nom).toMatch(
    /^prescription-medicale-de-transport-\d{4}-\d{2}-\d{2}\.pdf$/,
  );
  await verifierAucuneFuite(page, requetes, mesuresInterceptees);
  await verifierNouvelleSimulation(simulateur);
});

function ecouterLesRequetes(page: Page): string[] {
  const requetes: string[] = [];
  page.on("request", (requete) =>
    requetes.push(
      `${requete.url()} ${requete.postData() ?? ""} ${JSON.stringify(requete.headers())}`,
    ),
  );
  return requetes;
}

async function allerJusquAuDocument(simulateur: FrameLocator) {
  await seRattacher(simulateur);
  await jusquAuResultat(simulateur);
  await jusquALIdentite(simulateur);
  await remplir(simulateur, IDENTITE);
  await suivant(simulateur);
  await attendreLeDocument(simulateur);
}

async function telechargerLeDocument(
  page: Page,
  simulateur: FrameLocator,
): Promise<string> {
  const telechargement = page.waitForEvent("download");
  await simulateur.getByRole("button", { name: /^Télécharger/ }).click();
  const fichier = await telechargement;
  const pdf = await readFile(await fichier.path());
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  return fichier.suggestedFilename();
}

async function verifierAucuneFuite(
  page: Page,
  requetes: readonly string[],
  mesures: readonly string[],
) {
  const traces = [
    ...requetes,
    ...mesures,
    ...(await stockageDeLaPage(page)),
    page.url(),
    ...page.frames().map((cadre) => cadre.url()),
  ].map(decoder);
  for (const valeur of VALEURS) expect(traces.join("\n")).not.toContain(valeur);
}

function decoder(trace: string): string {
  return trace
    .replaceAll("+", " ")
    .replace(/(?:%[0-9A-Fa-f]{2})+/g, (sequence) => {
      try {
        return decodeURIComponent(sequence);
      } catch {
        return sequence;
      }
    });
}

async function verifierNouvelleSimulation(simulateur: FrameLocator) {
  await simulateur
    .getByRole("button", { name: "Faire une nouvelle simulation" })
    .click();
  await jusquAuResultat(simulateur);
  await jusquALIdentite(simulateur);
  for (const champ of [NAISSANCE, PRENOM, USAGE])
    await expect(simulateur.getByRole("textbox", champ)).toHaveValue("");
}

async function jusquALIdentite(simulateur: FrameLocator) {
  await simulateur
    .getByRole("button", { name: "Compléter la prescription" })
    .click();
  const radio = (nom: RegExp) => simulateur.getByRole("radio", { name: nom });
  const case_ = (nom: RegExp) =>
    simulateur.getByRole("checkbox", { name: nom });
  const champ = (nom: RegExp) => simulateur.getByRole("textbox", { name: nom });

  await radio(/^Aller simple/).check({ force: true });
  await simulateur
    .getByRole("spinbutton", { name: /^Combien d’allers simples/ })
    .fill("1");
  await suivant(simulateur);
  await adresse(simulateur, "1 rue A");
  await suivant(simulateur);
  await champ(/^Nom de la structure/).fill("Hôpital de test");
  await champ(/^Service concerné/).fill("Cardiologie");
  await adresse(simulateur, "2 rue B");
  await suivant(simulateur);
  await radio(/^Non$/).check({ force: true });
  await case_(/^Non, aucun autre cas/).check({ force: true });
}

async function adresse(simulateur: FrameLocator, voie: string) {
  const champ = (nom: RegExp) => simulateur.getByRole("textbox", { name: nom });
  await champ(/^Numéro et voie/).fill(voie);
  await champ(/^Code postal/).fill("75001");
  await champ(/^Commune/).fill("Paris");
}

async function remplir(simulateur: FrameLocator, identite: typeof IDENTITE) {
  await simulateur.getByRole("textbox", NAISSANCE).fill(identite.naissance);
  await simulateur.getByRole("textbox", PRENOM).fill(identite.prenom);
  await simulateur.getByRole("textbox", USAGE).fill(identite.usage);
}

function suivant(simulateur: FrameLocator) {
  return simulateur.getByRole("button", { name: "Suivant" }).click();
}

async function attendreLeDocument(simulateur: FrameLocator) {
  await expect(
    simulateur.getByText(/^Le document est prêt à être imprimé\./),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    simulateur.getByRole("button", { name: /^Télécharger/ }),
  ).toBeEnabled({ timeout: 15_000 });
}

async function stockageDeLaPage(page: Page): Promise<string[]> {
  const cadre = cadreSimulateur(page);
  const contenus = [
    await page.evaluate(contenuDuStockage),
    ...(cadre ? [await cadre.evaluate(contenuDuStockage)] : []),
    JSON.stringify(await page.context().cookies()),
  ];
  return contenus;
}

function cadreSimulateur(page: Page): Frame | undefined {
  return page
    .frames()
    .find((cadre) =>
      cadre
        .url()
        .startsWith(ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE),
    );
}

async function contenuDuStockage(): Promise<string> {
  const local = JSON.stringify(Object.entries(localStorage));
  const session = JSON.stringify(Object.entries(sessionStorage));
  const dbs =
    "databases" in indexedDB
      ? JSON.stringify(await indexedDB.databases())
      : "[]";
  return JSON.stringify({ local, session, dbs, cookies: document.cookie });
}
