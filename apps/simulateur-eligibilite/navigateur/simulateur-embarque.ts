import AxeBuilder from "@axe-core/playwright";
import {
  test as base,
  type FrameLocator,
  type Locator,
  type Page,
} from "@playwright/test";
import { TITRE_DE_L_IFRAME } from "./page-hote.ts";

type Embarque = {
  mesuresInterceptees: string[];
  simulateur: FrameLocator;
};

export const test = base.extend<Embarque>({
  mesuresInterceptees: async ({ page }, use) => {
    const appels: string[] = [];
    await page.route(MESURE_D_AUDIENCE_VERS_LA_VRAIE_INSTANCE, (route) => {
      appels.push(route.request().url());
      return route.fulfill({ status: 204, body: "" });
    });
    await use(appels);
  },
  simulateur: async ({ page, mesuresInterceptees: _mesures }, use) => {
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
  await choisirSousLeLibelleDSFR(
    radio(/^Vérifier une éligibilité(?! et prescrire)/),
  );
  await choisirSousLeLibelleDSFR(radio(/^Peut se déplacer seul/));
  await choisirSousLeLibelleDSFR(case_(/^Aucune de ces situations/));
  await suivant(simulateur);
  await choisirSousLeLibelleDSFR(radio(/^Véhicule personnel/));
  await choisirSousLeLibelleDSFR(radio(/^Entrée ou sortie d’hospitalisation/));
  await choisirSousLeLibelleDSFR(
    radio(/^Entrée dans un établissement de santé/),
  );
  await suivant(simulateur);
  await choisirSousLeLibelleDSFR(case_(/^Non, aucune de ces situations/));
  await suivant(simulateur);
  await choisirSousLeLibelleDSFR(case_(/^Non, aucun\./));
  await suivant(simulateur);
  await choisirSousLeLibelleDSFR(radio(/^50 km ou moins/));
  await suivant(simulateur);
  await choisirSousLeLibelleDSFR(radio(/^Son domicile/));
}

export async function jusquAuComplement(simulateur: FrameLocator) {
  await simulateur
    .getByRole("button", { name: "Compléter la prescription" })
    .click();
}

export async function jusquAuSecondResultat(simulateur: FrameLocator) {
  const champ = (nom: RegExp) => simulateur.getByRole("textbox", { name: nom });
  await jusquAuComplement(simulateur);
  await choisirSousLeLibelleDSFR(
    simulateur.getByRole("radio", { name: /^Aller simple/ }),
  );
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
  await choisirSousLeLibelleDSFR(
    simulateur.getByRole("radio", { name: /^Non$/ }),
  );
  await choisirSousLeLibelleDSFR(
    simulateur.getByRole("checkbox", { name: /^Non, aucun autre cas/ }),
  );
  await champ(/^Nom de naissance de la personne transportée/).fill("Le Goff");
  await champ(/^Prénom de la personne transportée/).fill("Anne-Claire");
  await suivant(simulateur);
}

async function adresse(simulateur: FrameLocator, voie: string) {
  const champ = (nom: RegExp) => simulateur.getByRole("textbox", { name: nom });
  await champ(/^Numéro et voie/).fill(voie);
  await champ(/^Code postal/).fill("75001");
  await champ(/^Commune/).fill("Paris");
}

export async function defautsGraves(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations
    .filter(({ impact }) => impact === "serious" || impact === "critical")
    .map(({ id, nodes }) => `${id} : ${nodes[0]?.target.join(" ")}`);
}

const MESURE_D_AUDIENCE_VERS_LA_VRAIE_INSTANCE = /stats\.beta\.gouv\.fr/;

function choisirSousLeLibelleDSFR(reponse: Locator) {
  return reponse.check({ force: true });
}

function suivant(simulateur: FrameLocator) {
  return simulateur.getByRole("button", { name: "Suivant" }).click();
}
