import { readFile } from "node:fs/promises";
import { expect, type FrameLocator, type Locator } from "@playwright/test";
import {
  defautsGraves,
  jusquAuResultat,
  seRattacher,
  test,
} from "./simulateur-embarque.ts";

const ELIGIBLE =
  "Votre patient est éligible à une prise en charge de son transport";
const ACTION = "Signaler un autre motif pour ce trajet";
const EXAMEN =
  /^Examen obligatoire du 8ᵉ ou du 9ᵉ mois de grossesse en maternité/;

test.beforeEach(async ({ simulateur }) => {
  await seRattacher(simulateur);
  await jusquAuResultat(simulateur);
  await expect(
    simulateur.getByRole("heading", { name: ELIGIBLE }),
  ).toBeVisible();
});

test("le résultat s'affiche avec la fiche du patient, sans défaut grave d'accessibilité", async ({
  page,
  simulateur,
}) => {
  await expect(
    simulateur.getByRole("article", { name: "Fiche explicative patient" }),
  ).toBeVisible();
  expect(await defautsGraves(page)).toEqual([]);
});

test("la fiche du patient se télécharge en PDF", async ({
  page,
  simulateur,
}) => {
  const telechargement = page.waitForEvent("download");
  await simulateur.getByRole("button", { name: "Télécharger" }).click();
  const fichier = await telechargement;

  expect(fichier.suggestedFilename()).toMatch(/^fiche-patient-.*\.pdf$/);
  const contenu = await readFile(await fichier.path());
  expect(contenu.subarray(0, 5).toString()).toBe("%PDF-");
});

test("« Compléter la prescription » ouvre la dernière étape", async ({
  simulateur,
}) => {
  await simulateur
    .getByRole("button", { name: "Compléter la prescription" })
    .click();

  await expect(
    simulateur.getByRole("group", {
      name: "Quel trajet cette prescription doit-elle couvrir ?",
    }),
  ).toBeVisible();
});

test("ouvre l'action au clavier et laisse atteindre la case", async ({
  page,
  simulateur,
}) => {
  await recommencer(simulateur);
  await ouvrirLesSituationsApresChimio(simulateur);
  const action = simulateur.getByRole("button", { name: ACTION });
  const examen = simulateur.getByRole("checkbox", { name: EXAMEN });

  await expect(action).toHaveAttribute("aria-expanded", "false");
  await action.focus();
  await page.keyboard.press("Enter");

  await expect(action).toHaveAttribute("aria-expanded", "true");
  await expect(action).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(examen).toBeFocused();
  await page.keyboard.press("Space");
  await expect(examen).toBeChecked();
});

test("« Effacer le choix » rend le focus au groupe de la tranche", async ({
  simulateur,
}) => {
  await recommencer(simulateur);
  await jusquAuPanneauBariatrique(simulateur);
  const groupe = simulateur.getByRole("group", {
    name: "Précisez la situation clinique du patient :",
  });
  await choisir(
    radio(/^Poids d’au moins 110 kg et strictement inférieur à 240 kg\./)(
      simulateur,
    ),
  );
  await simulateur.getByRole("button", { name: "Effacer le choix" }).click();

  await expect(groupe).toBeFocused();
  await expect(
    simulateur.getByRole("button", { name: "Effacer le choix" }),
  ).toHaveCount(0);
});

test("tient sur une largeur mobile, avec action", async ({
  page,
  simulateur,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await recommencer(simulateur);
  await ouvrirLesSituationsApresChimio(simulateur);

  await simulateur.getByRole("button", { name: ACTION }).click();

  await expect(
    simulateur.getByRole("checkbox", { name: EXAMEN }),
  ).toBeVisible();
  expect(await defautsGraves(page)).toEqual([]);
});

test("sans séance, n'affiche aucune action sur mobile", async ({
  page,
  simulateur,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await recommencer(simulateur);
  await ouvrirLesSituationsSansSeance(simulateur);

  await expect(
    simulateur.getByRole("group", {
      name: /^L’une de ces situations s’applique-t-elle/,
    }),
  ).toBeVisible();
  await expect(simulateur.getByRole("button", { name: ACTION })).toHaveCount(0);
});

test("parcours mineur : Q2.2.4 en dernier, réponse 3 jusqu'au résultat caisse", async ({
  simulateur,
}) => {
  await recommencer(simulateur);
  await jusquALaReconnaissanceDuMineur(simulateur);
  await choisir(radio(/^La demande est en cours/)(simulateur));

  await expect(
    simulateur.getByRole("heading", {
      name: "Prise en charge à vérifier auprès de la caisse",
    }),
  ).toBeVisible();
  await expect(
    simulateur.getByText(/notification adressée à la famille/),
  ).toBeVisible();
  await expect(
    simulateur.getByRole("button", { name: /Compléter/ }),
  ).toHaveCount(0);
});

async function jusquALaReconnaissanceDuMineur(simulateur: FrameLocator) {
  await choisir(
    radio(/^Vérifier une éligibilité(?! et prescrire)/)(simulateur),
  );
  await choisir(radio(/^Nécessite une prise en charge spécifique/)(simulateur));
  await choisir(
    case_(/^Ne peut pas se déplacer de manière autonome/)(simulateur),
  );
  await suivant(simulateur);
  await choisir(
    case_(/^Le patient a moins de 18 ans et ce déplacement est lié/)(
      simulateur,
    ),
  );
  await suivant(simulateur);
  await choisir(radio(/^Consultation médicale/)(simulateur));
  await choisir(case_(/^Non, aucune de ces situations/)(simulateur));
  await suivant(simulateur);
  await choisir(case_(/^Non, aucun\./)(simulateur));
  await suivant(simulateur);
  await choisir(radio(/^50 km ou moins/)(simulateur));
  await suivant(simulateur);
}

const radio = (nom: RegExp) => (simulateur: FrameLocator) =>
  simulateur.getByRole("radio", { name: nom });
const case_ = (nom: RegExp) => (simulateur: FrameLocator) =>
  simulateur.getByRole("checkbox", { name: nom });
const choisir = (reponse: Locator) => reponse.check({ force: true });
const suivant = (simulateur: FrameLocator) =>
  simulateur.getByRole("button", { name: "Suivant" }).click();

function recommencer(simulateur: FrameLocator) {
  return simulateur
    .getByRole("button", { name: "Faire une nouvelle simulation" })
    .click();
}

async function ouvrirLesSituationsApresChimio(simulateur: FrameLocator) {
  await choisir(
    radio(/^Vérifier une éligibilité(?! et prescrire)/)(simulateur),
  );
  await choisir(radio(/^Nécessite une prise en charge spécifique/)(simulateur));
  await choisir(case_(/^Nécessite un brancardage/)(simulateur));
  await suivant(simulateur);
  await choisir(
    case_(/^Ce déplacement concerne une séance de chimiothérapie/)(simulateur),
  );
  await suivant(simulateur);
  await situationsVisibles(simulateur);
}

async function jusquAuPanneauBariatrique(simulateur: FrameLocator) {
  await choisir(
    radio(/^Vérifier une éligibilité(?! et prescrire)/)(simulateur),
  );
  await choisir(radio(/^Nécessite une prise en charge spécifique/)(simulateur));
  await choisir(case_(/^Nécessite un brancardage/)(simulateur));
  await suivant(simulateur);
  await choisir(case_(/^Le patient pèse au moins 110 kg/)(simulateur));
}

async function ouvrirLesSituationsSansSeance(simulateur: FrameLocator) {
  await choisir(
    radio(/^Vérifier une éligibilité(?! et prescrire)/)(simulateur),
  );
  await choisir(radio(/^Peut se déplacer seul/)(simulateur));
  await choisir(case_(/^Aucune de ces situations/)(simulateur));
  await suivant(simulateur);
  await choisir(radio(/^Véhicule personnel/)(simulateur));
  await choisir(radio(/^Consultation médicale/)(simulateur));
  await situationsVisibles(simulateur);
}

function situationsVisibles(simulateur: FrameLocator) {
  return expect(
    simulateur.getByRole("group", {
      name: /^L’une de ces situations s’applique-t-elle/,
    }),
  ).toBeVisible();
}
