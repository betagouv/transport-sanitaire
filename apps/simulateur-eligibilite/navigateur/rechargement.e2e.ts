import { expect, type FrameLocator, type Page } from "@playwright/test";
import { ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE } from "./simulateur.ts";
import {
  jusquAuComplement,
  jusquAuResultat,
  jusquAuSecondResultat,
  seRattacher,
  test,
} from "./simulateur-embarque.ts";

test("la page hôte rechargée en R2 repart du rattachement, puis d'un besoin sans réponse", async ({
  page,
  simulateur,
}) => {
  await seRattacher(simulateur);
  await jusquAuResultat(simulateur);
  await expect(simulateur.getByRole("heading", { level: 1 })).toBeVisible();

  await page.reload();

  await attendreUnParcoursVierge(simulateur);
});

test("le simulateur rechargé en P1, à l'adresse de sa page, repart du rattachement", async ({
  page,
  simulateur,
}) => {
  await seRattacher(simulateur);
  await simulateur
    .getByRole("radio", { name: /^Vérifier une éligibilité(?! et prescrire)/ })
    .check({ force: true });
  await expect(
    simulateur.getByRole("radio", { name: /^Peut se déplacer seul/ }),
  ).toBeVisible();

  await rechargerLeSimulateur(page);

  await attendreUnParcoursVierge(simulateur);
});

test("le simulateur rechargé en P3, à l'adresse de sa page, repart du rattachement", async ({
  page,
  simulateur,
}) => {
  await seRattacher(simulateur);
  await jusquAuResultat(simulateur);
  await jusquAuComplement(simulateur);
  await expect(
    simulateur.getByRole("group", {
      name: "Quel trajet cette prescription doit-elle couvrir ?",
    }),
  ).toBeVisible();

  await rechargerLeSimulateur(page);

  await attendreUnParcoursVierge(simulateur);
});

test("le simulateur rechargé en R3, à l'adresse de sa page, repart du rattachement", async ({
  page,
  simulateur,
}) => {
  await seRattacher(simulateur);
  await jusquAuResultat(simulateur);
  await jusquAuSecondResultat(simulateur);
  await expect(
    simulateur.getByRole("button", { name: /^Télécharger/ }),
  ).toBeVisible();

  await rechargerLeSimulateur(page);

  await attendreUnParcoursVierge(simulateur);
  await expect(
    simulateur.getByRole("button", { name: /^Télécharger/ }),
  ).toHaveCount(0);
});

async function rechargerLeSimulateur(page: Page) {
  const cadre = page
    .frames()
    .find((frame) =>
      frame
        .url()
        .startsWith(ORIGINE_SIMULATEUR_SUR_UN_SITE_DISTINCT_DE_LA_PAGE_HOTE),
    );
  if (!cadre) throw new Error("Le simulateur n'est pas dans la page.");
  await expect.poll(() => cadre.url()).toMatch(/#\/etape\/\d+/);
  await cadre.evaluate(() => window.location.reload());
}

async function attendreUnParcoursVierge(simulateur: FrameLocator) {
  await expect(
    simulateur.getByRole("combobox", { name: /Établissement/ }),
  ).toBeVisible();
  await seRattacher(simulateur);
  const besoin = simulateur.getByRole("group", {
    name: "Quel est votre besoin ?",
  });
  await expect(besoin).toBeVisible();
  for (const choix of await besoin.getByRole("radio").all())
    await expect(choix).not.toBeChecked();
}
