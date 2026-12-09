import AxeBuilder from "@axe-core/playwright";
import {
  test as base,
  type FrameLocator,
  type Locator,
  type Page,
} from "@playwright/test";
import { TITRE_DE_L_IFRAME } from "./page-hote.ts";

type Embarque = {
  mesures: string[];
  simulateur: FrameLocator;
};

export const test = base.extend<Embarque>({
  mesures: async ({ page }, use) => {
    const appels: string[] = [];
    await page.route(MESURE_D_AUDIENCE, (route) => {
      appels.push(route.request().url());
      return route.fulfill({ status: 204, body: "" });
    });
    await use(appels);
  },
  simulateur: async ({ page, mesures: _mesures }, use) => {
    await page.goto("/");
    await use(page.frameLocator(`iframe[title="${TITRE_DE_L_IFRAME}"]`));
  },
});

export async function seRattacher(simulateur: FrameLocator) {
  const liste = (nom: RegExp) =>
    simulateur.getByRole("combobox", { name: nom });
  await liste(/Établissement/).selectOption("CHU Grenoble Alpes");
  await liste(/Nom du service/).selectOption("Cardiologie");
}

export async function jusquAuResultat(simulateur: FrameLocator) {
  const radio = (nom: RegExp) => simulateur.getByRole("radio", { name: nom });
  const case_ = (nom: RegExp) =>
    simulateur.getByRole("checkbox", { name: nom });
  await choisir(radio(/^Vérifier une éligibilité(?! et prescrire)/));
  await choisir(radio(/^Peut se déplacer seul/));
  await choisir(case_(/^Aucune de ces situations/));
  await suivant(simulateur);
  await choisir(radio(/^Véhicule personnel/));
  await choisir(radio(/^Entrée ou sortie d’hospitalisation/));
  await choisir(radio(/^Entrée dans un établissement de santé/));
  await suivant(simulateur);
  await choisir(case_(/^Non, aucune de ces situations/));
  await suivant(simulateur);
  await choisir(case_(/^Non, aucun\./));
  await suivant(simulateur);
  await choisir(radio(/^50 km ou moins/));
  await suivant(simulateur);
  await choisir(radio(/^Son domicile/));
}

export async function defautsGraves(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations
    .filter(({ impact }) => impact === "serious" || impact === "critical")
    .map(({ id, nodes }) => `${id} : ${nodes[0]?.target.join(" ")}`);
}

const MESURE_D_AUDIENCE = /stats\.beta\.gouv\.fr/;

function choisir(reponse: Locator) {
  return reponse.check({ force: true });
}

function suivant(simulateur: FrameLocator) {
  return simulateur.getByRole("button", { name: "Suivant" }).click();
}
