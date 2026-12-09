// L'urgence, Q2.3.4, sur la page du trajet : elle s'affiche dans le panneau du
// premier de ses déclencheurs devenu effectif, la tranche de distance ou la
// case de la ligne régulière, et y reste quand l'autre le devient. Retiré, il
// la laisse passer sous l'autre, sa réponse gardée (NAV-PANNEAUX-20261116).
// Devenus effectifs au même geste, le premier cliqué l'emporte (arbitrage du
// 23 novembre 2026, point 10).
//
// La série la place sous la tranche, après la série et la finalité. Le CAMSP
// ou le CMPP se coche sur une autre page : seul, l'urgence se pose à son rang
// (arbitrages du 23 novembre 2026, points 5 et 7).

import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Answers } from "../../../../core/socle/questionnaire-engine";
import { declencheurDe } from "../../../socle/questionnaire/panneaux";
import {
  afficherLaPage,
  choisir,
  choisirDans,
  page,
} from "../formulaire-du-modele";
import { SANS_SITUATION } from "./reponses-de-la-permission";
import { BRANCARD } from "./reponses-des-contextes";

const DISTANCE = /^Quelle distance sépare/;
const URGENCE = /^Ce transport est-il urgent/;
const SERIE = /^Pour le même traitement/;
const FINALITE = /^Ce déplacement est-il nécessaire pour recevoir/;
const TERRESTRE = /^Pour ce déplacement, un transport terrestre/;

// Une consultation : au-delà de 150 km, la longue distance ouvre l'accord
// préalable ; en avion ou en bateau de ligne, la ligne l'ouvre.
const { "Q2.3.1": _, "Q2.3.2": __, ...AVANT_LE_TRAJET } = SANS_SITUATION;
const CONSULTATION: Answers = { ...AVANT_LE_TRAJET, "Q2.1": "1_CONSULTATION" };
// Un autre motif ne prouve aucun soin : au-delà de 150 km sans série, la
// finalité se pose.
const AUTRE_MOTIF: Answers = AVANT_LE_TRAJET;

// Un suivi en CAMSP ou en CMPP, coché en Q2.2.1.b : aucun motif de la page
// du trajet.
const CAMSP: Answers = {
  ...BRANCARD,
  "Q2.1": "1_CONSULTATION",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["6_CAMSP"],
};

const plusDe50 = () => screen.getByRole("radio", { name: /^Plus de 50 km/ });
const plusDe150 = () => screen.getByRole("radio", { name: "Plus de 150 km." });
const groupe = (name: RegExp) => screen.getByRole("group", { name });
const panneauDe = (element: Element) =>
  element.closest(".socle-conditional-panel");
const suit = (avant: Element, apres: Element) =>
  avant.compareDocumentPosition(apres) & Node.DOCUMENT_POSITION_FOLLOWING;
const ouiDeLUrgence = () =>
  within(groupe(URGENCE)).getByRole("radio", { name: /^Oui\.$/ });
const ligne = () => screen.getByRole("checkbox", { name: /^Une partie/ });
const urgences = () => screen.queryAllByRole("group", { name: URGENCE });
const declencheurDeLUrgence = () =>
  declencheurDe(screen.getByRole("group", { name: URGENCE }));

describe("l'urgence sous ses déclencheurs, sur la page du trajet", () => {
  it("va sous la distance choisie la première, une seule fois", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);

    await user.click(plusDe150());
    await user.click(ligne());

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(plusDe150());
  });

  // À 50 km ou moins, seule la ligne l'ouvre ; la distance allongée ensuite
  // ne la déplace pas.
  it("va sous la ligne qui l'a ouverte la première", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);

    await choisir(user, /^50 km ou moins/);
    await user.click(ligne());
    await user.click(plusDe150());

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
  });

  // La ligne seule ne l'ouvre pas : la distance la fait apparaître sous les
  // deux à la fois. La ligne, cochée la première, l'emporte.
  it("va sous la ligne cochée avant la distance", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);

    await user.click(ligne());
    expect(urgences()).toHaveLength(0);
    await user.click(plusDe150());

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
  });

  it("passe sous la ligne, répondue, quand la distance ne l'ouvre plus", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(plusDe150());
    await user.click(ligne());

    await choisirDans(user, URGENCE, /^Oui\.$/);
    await choisir(user, /^50 km ou moins/);

    expect(declencheurDeLUrgence()).toBe(ligne());
    expect(ouiDeLUrgence()).toBeChecked();
  });
});

describe("l'urgence retirée puis réactivée, sur la page du trajet", () => {
  it("passe sous la distance, répondue, quand on décoche la ligne qui la porte", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(ligne());
    await user.click(plusDe150());
    await choisirDans(user, URGENCE, /^Oui\.$/);

    await user.click(ligne());

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(plusDe150());
    expect(ouiDeLUrgence()).toBeChecked();
  });

  it("part avec le dernier déclencheur, et revient sans réponse", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(ligne());
    await user.click(plusDe150());
    await choisirDans(user, URGENCE, /^Oui\.$/);
    await user.click(ligne());

    await choisir(user, /^50 km ou moins/);
    expect(urgences()).toHaveLength(0);

    await user.click(ligne());
    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
    expect(
      within(groupe(URGENCE)).queryAllByRole("radio", { checked: true }),
    ).toHaveLength(0);
  });

  it("se lit et se parcourt au clavier juste après son déclencheur", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(ligne());
    await user.click(plusDe150());
    await choisirDans(user, TERRESTRE, /^Non$/);

    const panneau = panneauDe(groupe(URGENCE));
    expect(panneau?.previousElementSibling?.contains(ligne())).toBe(true);
    expect(suit(groupe(TERRESTRE), groupe(URGENCE))).toBeTruthy();

    within(groupe(TERRESTRE)).getByRole("radio", { name: /^Non$/ }).focus();
    await user.tab();
    expect(groupe(URGENCE).contains(document.activeElement)).toBe(true);
  });
});

describe("l'urgence au clavier, après un retrait puis une réactivation", () => {
  it("suit la série sous la distance, puis la question terrestre sous la ligne", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(ligne());
    await user.click(plusDe150());
    await choisirDans(user, SERIE, /^Non\.$/);

    await user.click(ligne());
    expect(declencheurDeLUrgence()).toBe(plusDe150());
    expect(suit(groupe(SERIE), groupe(URGENCE))).toBeTruthy();
    within(groupe(SERIE))
      .getByRole("radio", { name: /^Non\.$/ })
      .focus();
    await user.tab();
    expect(groupe(URGENCE).contains(document.activeElement)).toBe(true);

    await choisir(user, /^50 km ou moins/);
    await user.click(ligne());
    await choisirDans(user, TERRESTRE, /^Non$/);
    expect(declencheurDeLUrgence()).toBe(ligne());
    expect(suit(groupe(TERRESTRE), groupe(URGENCE))).toBeTruthy();
    within(groupe(TERRESTRE)).getByRole("radio", { name: /^Non$/ }).focus();
    await user.tab();
    expect(groupe(URGENCE).contains(document.activeElement)).toBe(true);
  });
});

describe("l'urgence que porte la série", () => {
  it("va sous la tranche après la série « Oui », et part avec « Non »", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(plusDe50());
    expect(urgences()).toHaveLength(0);

    await choisirDans(user, SERIE, /^Oui\.$/);
    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(plusDe50());
    expect(suit(groupe(SERIE), groupe(URGENCE))).toBeTruthy();

    await choisirDans(user, SERIE, /^Non\.$/);
    expect(urgences()).toHaveLength(0);
  });

  it("se range après la série et la finalité, au-delà de 150 km", async () => {
    const user = afficherLaPage("P2/trajet", AUTRE_MOTIF);
    await page(DISTANCE);
    await user.click(plusDe150());
    await choisirDans(user, SERIE, /^Non\.$/);
    await choisirDans(user, FINALITE, /^Oui\.$/);

    const [serie, finalite, urgence] = [
      groupe(SERIE),
      groupe(FINALITE),
      groupe(URGENCE),
    ];
    const panneau = panneauDe(serie);
    expect(panneau).not.toBeNull();
    expect(declencheurDe(serie)).toBe(plusDe150());
    expect(panneauDe(finalite)).toBe(panneau);
    expect(panneauDe(urgence)).toBe(panneau);
    expect(suit(serie, finalite)).toBeTruthy();
    expect(suit(finalite, urgence)).toBeTruthy();
  });

  it("reste sous la ligne cochée avant la série", async () => {
    const user = afficherLaPage("P2/trajet", CONSULTATION);
    await page(DISTANCE);
    await user.click(plusDe50());
    await user.click(ligne());

    await choisirDans(user, SERIE, /^Oui\.$/);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
  });
});

describe("l'urgence du CAMSP ou du CMPP, coché sur une autre page", () => {
  it("seul motif, se pose à son rang, une seule fois", async () => {
    const user = afficherLaPage("P2/trajet", CAMSP);
    await page(DISTANCE);

    await choisir(user, /^50 km ou moins/);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBeUndefined();
  });

  it("passe sous la tranche quand la série la porte aussi, sa réponse gardée", async () => {
    const user = afficherLaPage("P2/trajet", CAMSP);
    await page(DISTANCE);
    await choisir(user, /^50 km ou moins/);
    await choisirDans(user, URGENCE, /^Oui\.$/);

    await user.click(plusDe50());
    await choisirDans(user, SERIE, /^Oui\.$/);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(plusDe50());
    expect(ouiDeLUrgence()).toBeChecked();
    expect(groupe(DISTANCE)).toBeInTheDocument();
  });
});
