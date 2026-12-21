import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { afficherLaPage, cocher, page, suivant } from "../formulaire-du-modele";

const Q221 = /^L’une de ces situations s’applique-t-elle à ce déplacement/;
const ACTION = "Signaler un autre motif pour ce trajet";
const EXAMEN =
  /^Examen obligatoire du 8ᵉ ou du 9ᵉ mois de grossesse en maternité/;
const HOSPITALISE = /^Hospitalisation en cours/;
const NON = /^Non, aucune de ces situations/;
const Q221B = /^L’un de ces soins ou rendez-vous/;

const CHIMIO = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["3_CHIMIOTHERAPIE"],
} as const;
const SANS_SEANCE = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "1_SEUL",
  "Q1.3": ["7_AUCUNE"],
  "Q1.4": "1_VEHICULE_PERSONNEL",
  "Q2.1": "1_CONSULTATION",
} as const;

const boutonAction = () => screen.getByRole("button", { name: ACTION });
const caseExamen = () => screen.getByRole("checkbox", { name: EXAMEN });
const boutonSuivant = () => screen.getByRole("button", { name: "Suivant" });
const precedent = (avant: Element, apres: Element) =>
  Boolean(
    avant.compareDocumentPosition(apres) & Node.DOCUMENT_POSITION_FOLLOWING,
  );

describe("la page des situations après une séance, à l'écran", () => {
  it("montre les choix, « Non », l'action repliée, puis « Suivant »", async () => {
    afficherLaPage("P2/contextes-situations", CHIMIO);
    await page(Q221);

    expect(screen.queryByRole("checkbox", { name: EXAMEN })).toBeNull();
    expect(boutonAction()).toHaveAttribute("aria-expanded", "false");
    expect(
      precedent(
        screen.getByRole("checkbox", { name: HOSPITALISE }),
        boutonAction(),
      ),
    ).toBe(true);
    expect(
      precedent(screen.getByRole("checkbox", { name: NON }), boutonAction()),
    ).toBe(true);
    expect(precedent(boutonAction(), boutonSuivant())).toBe(true);
  });

  it("ouvre l'action sans cocher 14, et laisse les autres sélections", async () => {
    const user = afficherLaPage("P2/contextes-situations", CHIMIO);
    await page(Q221);
    await cocher(user, HOSPITALISE);

    await user.click(boutonAction());

    expect(boutonAction()).toHaveAttribute("aria-expanded", "true");
    expect(caseExamen()).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: HOSPITALISE })).toBeChecked();
    expect(precedent(boutonAction(), caseExamen())).toBe(true);
  });

  it("« Non, aucune » reste exclusif avec la case révélée", async () => {
    const user = afficherLaPage("P2/contextes-situations", CHIMIO);
    await page(Q221);
    await user.click(boutonAction());

    await cocher(user, EXAMEN);
    expect(caseExamen()).toBeChecked();
    await cocher(user, NON);
    expect(caseExamen()).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: NON })).toBeChecked();
    await cocher(user, EXAMEN);
    expect(caseExamen()).toBeChecked();
    expect(screen.getByRole("checkbox", { name: NON })).not.toBeChecked();
  });

  it("se déplie au clavier et laisse atteindre la case", async () => {
    const user = afficherLaPage("P2/contextes-situations", CHIMIO);
    await page(Q221);
    boutonAction().focus();

    await user.keyboard("{Enter}");

    expect(boutonAction()).toHaveFocus();
    expect(boutonAction()).toHaveAttribute("aria-expanded", "true");
    await user.tab();
    expect(caseExamen()).toHaveFocus();
    await user.keyboard(" ");
    expect(caseExamen()).toBeChecked();
  });

  it("refermée avant validation, retire 14 et garde les autres réponses", async () => {
    const user = afficherLaPage("P2/contextes-situations", CHIMIO);
    await page(Q221);
    await cocher(user, HOSPITALISE);
    await user.click(boutonAction());
    await cocher(user, EXAMEN);

    await user.click(boutonAction());

    expect(screen.queryByRole("checkbox", { name: EXAMEN })).toBeNull();
    expect(screen.getByRole("checkbox", { name: HOSPITALISE })).toBeChecked();
    await user.click(boutonAction());
    expect(caseExamen()).not.toBeChecked();
  });

  it("après validation, « Précédent » rouvre l'action et la sélection", async () => {
    const user = afficherLaPage("P2/contextes-situations", CHIMIO);
    await page(Q221);
    await user.click(boutonAction());
    await cocher(user, EXAMEN);

    await suivant(user);
    await page(Q221B);
    await user.click(screen.getByRole("button", { name: "Précédent" }));

    expect(await page(Q221)).toBeInTheDocument();
    expect(boutonAction()).toHaveAttribute("aria-expanded", "true");
    expect(caseExamen()).toBeChecked();
  });

  it("sans séance, n'affiche aucune action", async () => {
    afficherLaPage("P2/contextes-situations", SANS_SEANCE);
    await page(Q221);

    expect(screen.queryByRole("button", { name: ACTION })).toBeNull();
  });
});
