import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SEEDS } from "../../../core/models/eligibilite/seeds-catalogue";
import { journalDeTest } from "../../socle/analytics/envoi/journal-de-test";
import {
  afficherLaPage,
  choisir,
  choisirDans,
  cocher,
  page,
  suivant,
} from "./formulaire-du-modele";
import { type Reponses, SANS_SITUATION } from "./p2/reponses-de-la-permission";
import { BRANCARD, CONSULTATION } from "./p2/reponses-des-contextes";

const SITUATIONS = /^L’une de ces situations/;
const SOINS = /^L’un de ces soins/;
const INDICATION = /^Ce retour nécessite-t-il/;
const DISTANCE = /^Quelle distance sépare/;
const URGENCE = /^Ce transport est-il urgent/;

describe("le journal des questions du modèle", () => {
  it("les deux pages des contextes portent le nom que leur donne l'éditeur", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = afficherLaPage("P2/contextes-situations", BRANCARD, analytics);
    await page(SITUATIONS);
    await cocher(user, /^Non, aucune de ces situations/);
    await suivant(user);
    await page(SOINS);

    expect(expositions(envoyes)).toEqual([
      ["Q2.2.1", "P2/contextes-situations"],
      ["Q2.2.1.b", "P2/contextes-soins"],
    ]);
  });

  it("la précision que révèle une case est exposée dans le même affichage", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = afficherLaPage(
      "P2/contextes-situations",
      CONSULTATION,
      analytics,
    );
    await page(SITUATIONS);
    await cocher(user, /^Retour vers un établissement pénitentiaire/);
    await page(INDICATION);

    const [situations, indication] = envoyes.filter(
      ({ type }) => type === "question_exposed",
    );
    expect(indication?.question_id).toBe("Q2.2.1.indication");
    expect(affichageDe(indication)).toBe(affichageDe(situations));
  });

  it("déplier l'action « Signaler un autre motif » n'émet ni page ni événement", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = afficherLaPage(
      "P2/contextes-situations",
      {
        "Q0.1": "1_VERIFIER",
        "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
        "Q1.2": ["1_PAS_AUTONOME"],
        "Q1.3": ["3_CHIMIOTHERAPIE"],
      },
      analytics,
    );
    await page(SITUATIONS);
    const avant = envoyes.length;

    await user.click(
      screen.getByRole("button", {
        name: "Signaler un autre motif pour ce trajet",
      }),
    );

    expect(
      await screen.findByRole("checkbox", {
        name: /^Examen obligatoire du 8ᵉ ou du 9ᵉ mois/,
      }),
    ).toBeInTheDocument();
    expect(envoyes).toHaveLength(avant);
    expect(expositions(envoyes).filter(([id]) => id === "Q2.2.1")).toHaveLength(
      1,
    );
  });

  it("une extrémité déduite en P3 n'est pas une interaction", async () => {
    const seed = SEEDS.find(({ id }) => id === "finalite-longue-distance-oui");
    if (!seed) throw new Error("seed absente");
    const { analytics, envoyes } = journalDeTest();
    const user = afficherLaPage(
      "P3/depart",
      {
        ...seed.answers,
        "Q2.2.1": ["5_HTNM"],
        "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
        "Q3.1.1": 1,
        "Q3.1.2": "1_ALLER",
      } as Reponses,
      analytics,
    );
    const depart = await screen.findByRole("combobox", {
      name: "Quel est le lieu de départ ?",
    });
    await user.selectOptions(depart, "1_DOMICILE");
    await user.type(
      screen.getByRole("textbox", { name: /^Numéro et voie/ }),
      "1 rue de la Paix",
    );
    await user.type(
      screen.getByRole("textbox", { name: /^Code postal/ }),
      "75002",
    );
    await user.type(screen.getByRole("textbox", { name: /^Commune/ }), "Paris");
    await suivant(user);
    await screen.findByRole("group", {
      name: /^Adresse du lieu d’arrivée/,
    });

    expect(
      envoyes
        .filter(({ type }) => type === "question_interacted")
        .map(({ question_id }) => question_id),
    ).not.toContain("Q3.3.categorie");
    expect(expositions(envoyes)).toEqual(
      expect.arrayContaining([
        ["Q3.3.nom", "P3/arrivee"],
        ["Q3.3.adresse", "P3/arrivee"],
      ]),
    );
    expect(expositions(envoyes).map(([id]) => id)).not.toContain(
      "Q3.3.categorie",
    );
  });

  it("l'urgence qui passe d'un panneau à l'autre n'est exposée qu'une fois", async () => {
    const { "Q2.3.1": _, "Q2.3.2": __, ...avantLeTrajet } = SANS_SITUATION;
    const { analytics, envoyes } = journalDeTest();
    const user = afficherLaPage(
      "P2/trajet",
      { ...avantLeTrajet, "Q2.1": "1_CONSULTATION" },
      analytics,
    );
    await page(DISTANCE);
    await choisir(user, /^Plus de 150 km/);
    await cocher(user, /^Une partie/);
    await choisirDans(user, URGENCE, /^Oui\.$/);

    await choisir(user, /^50 km ou moins/);
    await page(URGENCE);

    expect(
      expositions(envoyes).filter(([question]) => question === "Q2.3.4"),
    ).toHaveLength(1);
    expect(envoyes.some(({ question_id }) => question_id === "Q2.12")).toBe(
      false,
    );
  });

  it("une question sautée n'est pas exposée et l'urgence garde son identifiant propre", async () => {
    const { "Q2.3.1": _, "Q2.3.2": __, ...avantLeTrajet } = SANS_SITUATION;
    const { analytics, envoyes } = journalDeTest();
    const user = afficherLaPage(
      "P2/trajet",
      { ...avantLeTrajet, "Q2.1": "1_CONSULTATION" },
      analytics,
    );
    await page(DISTANCE);
    await choisir(user, /^50 km ou moins/);
    await cocher(user, /^Une partie/);
    await page(URGENCE);

    const questions = envoyes
      .filter(({ type }) => type === "question_exposed")
      .map(({ question_id }) => question_id);

    expect(questions).not.toContain("Q2.3.3");
    expect(questions).not.toContain("Q2.12");
    expect(questions.filter((id) => id === "Q2.3.4")).toHaveLength(1);
  });
});

const affichageDe = (exposition?: { exposure_id?: string }) =>
  exposition?.exposure_id?.replace(/:[^:]+$/, "");

const expositions = (
  envoyes: { type: string; question_id?: string; page_id?: string }[],
) =>
  envoyes
    .filter(({ type }) => type === "question_exposed")
    .map(({ question_id, page_id }) => [question_id, page_id]);
