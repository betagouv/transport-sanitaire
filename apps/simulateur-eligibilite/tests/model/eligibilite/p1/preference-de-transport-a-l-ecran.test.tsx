// Les sous-titres des choix de Q1.4 (module 02, textes validés pour la
// v10.2.4) : sous chaque titre, gris comme en P0, une phrase par ligne,
// rattachés au choix pour les lecteurs d'écran, dans les deux parcours.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { afficherLaPage, page } from "../formulaire-du-modele";

const Q14 = /^Le patient pouvant réaliser le trajet/;

describe("les choix de transport de Q1.4", () => {
  it.each([
    ["1_SEUL", "Véhicule personnel", VEHICULE_PERSONNEL],
    ["1_SEUL", "Transports en commun terrestres", TRANSPORTS_EN_COMMUN],
    ["2_AVEC_UN_PROCHE", "Véhicule personnel", VEHICULE_PERSONNEL],
    [
      "2_AVEC_UN_PROCHE",
      "Transports en commun terrestres",
      TRANSPORTS_EN_COMMUN,
    ],
  ] as const)(
    "%s, %s : son sous-titre, une phrase par ligne",
    async (parcours, titre, phrases) => {
      afficherLaPage("P1/4", {
        "Q0.1": "1_VERIFIER",
        "Q1.1": parcours,
        "Q1.3": ["7_AUCUNE"],
      });
      await page(Q14);

      const sousTitre = sousTitreDe(titre);
      expect(sousTitre).toHaveClass("fr-hint-text");
      expect(lignesDe(sousTitre)).toEqual(phrases);
      expect(
        screen.getByRole("radio", { name: new RegExp(`^${titre}`) }),
      ).toBeInTheDocument();
    },
  );
});

// ---- implémentation ----

const VEHICULE_PERSONNEL = [
  "Véhicule du patient ou celui d'un proche",
  "Prise en charge sur la base de 0,30€/km + parking et péage",
  "Remboursement en moins d'une semaine",
];

const TRANSPORTS_EN_COMMUN = [
  "Prise en charge des tickets de transport en commun et du train en 2e classe",
  "Remboursement en moins d'une semaine",
];

const sousTitreDe = (titre: string) => {
  const label = screen.getByText(titre, { exact: false, selector: "label" });
  const sousTitre = label.querySelector(".fr-hint-text");
  if (!(sousTitre instanceof HTMLElement))
    throw new Error(`${titre} : pas de sous-titre`);
  return sousTitre;
};

const lignesDe = (element: HTMLElement) => element.innerHTML.split("<br>");
