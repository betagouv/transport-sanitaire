import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import { CategoriesDuLieu } from "../../../../core/models/eligibilite/questions/p3/lieux/categories-du-lieu.service";
import { Questionnaire } from "../../../../core/socle/questionnaire-engine";
import { ciblesValant } from "../r2/traces-du-prescripteur";
import {
  ADRESSE,
  ALLER,
  ids,
  posee,
  posees,
  type Reponses,
} from "./questions-des-lieux";

const DAP = ciblesValant({ cible_support_id: "S3139h" });
const PMT = ciblesValant({ cible_support_id: "S3138g" });

describe("la nature d'un autre lieu (DOC-LIEUX-TROIS-CATEGORIES-20261105)", () => {
  const autreLieu: Reponses = { ...ALLER, "Q3.2.categorie": "3_AUTRE_LIEU" };

  it("un autre lieu choisi en P3 demande sa nature, avant le nom", () => {
    expect(ids("P3/depart", autreLieu)).toEqual([
      "Q3.2.categorie",
      "Q3.2.precision",
      "Q3.2.adresse",
    ]);
    expect(
      ids("P3/depart", { ...autreLieu, "Q3.2.precision": "Foyer" }),
    ).toEqual(["Q3.2.categorie", "Q3.2.precision", "Q3.2.nom", "Q3.2.adresse"]);
    expect(posee("P3/depart", "Q3.2.precision", autreLieu)).toMatchObject({
      label: "Nature du lieu",
      hint: "Par exemple : hôtel, hébergement chez un proche ou autre lieu.",
    });
  });

  it("l'autre lieu que Q2.13 nomme la demande, car Q2.13 ne la dit pas", () => {
    const entree: Reponses = {
      ...ALLER,
      "Q2.1.g": "1_ENTREE",
      "Q2.13.depart": "7_AUTRE_LIEU",
    };
    expect(ids("P3/depart", entree)).toEqual([
      "Q3.2.precision",
      "Q3.2.adresse",
    ]);
  });

  it("le HTNM déduit du couple ne la redemande pas", () => {
    const htnm: Reponses = {
      ...ALLER,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
      "Q3.2.categorie": "1_DOMICILE",
    };
    expect(ids("P3/arrivee", htnm)).toEqual(["Q3.3.nom", "Q3.3.adresse"]);
  });

  it("sans elle, un autre lieu ne se valide pas", () => {
    const sansNature: Reponses = { ...autreLieu, "Q3.2.adresse": ADRESSE };
    const depart = model.complement.pages.filter(
      ({ id }) => id === "P3/depart",
    );
    const avecLaNature = { ...sansNature, "Q3.2.precision": "Foyer" };
    expect(
      new Questionnaire(depart).readWith(sansNature, PMT).isComplete(),
    ).toBe(false);
    expect(
      new Questionnaire(depart).readWith(avecLaNature, PMT).isComplete(),
    ).toBe(true);
  });

  it("sur une DAP, elle se choisit entre le HTNM et une autre à préciser", () => {
    const sur = (reponses: Reponses) =>
      posees("P3/depart", reponses, DAP).map(({ id }) => id);
    expect(sur(autreLieu)).toEqual([
      "Q3.2.categorie",
      "Q3.2.nature",
      "Q3.2.adresse",
    ]);
    const autre = { ...autreLieu, "Q3.2.nature": "2_AUTRE" } as Reponses;
    expect(sur(autre)).toEqual([
      "Q3.2.categorie",
      "Q3.2.nature",
      "Q3.2.precision",
      "Q3.2.nom",
      "Q3.2.adresse",
    ]);
    const precision = posees("P3/depart", autre, DAP).find(
      ({ id }) => id === "Q3.2.precision",
    );
    expect(precision?.label).toBe("Précisez la nature du lieu");
  });

  it("le HTNM déduit du couple, sur une DAP, impose son nom sans demander sa nature", () => {
    const htnm: Reponses = {
      ...ALLER,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
      "Q3.2.categorie": "1_DOMICILE",
    };
    const questions = posees("P3/arrivee", htnm, DAP);
    expect(questions.map(({ id }) => id)).toEqual(["Q3.3.nom", "Q3.3.adresse"]);
    expect(questions.find(({ id }) => id === "Q3.3.nom")?.optional).toBe(false);
  });

  it("le HTNM choisi sur une DAP rend son nom obligatoire", () => {
    const htnm = { ...autreLieu, "Q3.2.nature": "1_HTNM" } as Reponses;
    const nom = posees("P3/depart", htnm, DAP).find(
      ({ id }) => id === "Q3.2.nom",
    );
    expect(nom?.optional).toBe(false);
    expect(posees("P3/depart", htnm, DAP).map(({ id }) => id)).not.toContain(
      "Q3.2.precision",
    );
  });
});

describe("le nom d'un autre lieu attend sa nature (02 § Affichage progressif du nom du lieu)", () => {
  const depart: Reponses = { ...ALLER, "Q3.2.categorie": "3_AUTRE_LIEU" };
  const arrivee: Reponses = { ...ALLER, "Q3.3.categorie": "3_AUTRE_LIEU" };

  it("sans nature, ni le départ ni l'arrivée ne demandent le nom", () => {
    expect(ids("P3/depart", depart)).not.toContain("Q3.2.nom");
    expect(ids("P3/arrivee", arrivee)).not.toContain("Q3.3.nom");
    expect(
      posees("P3/arrivee", arrivee, DAP).map(({ id }) => id),
    ).not.toContain("Q3.3.nom");
  });

  it("la nature saisie le révèle, facultatif", () => {
    const saisie: Reponses = { ...arrivee, "Q3.3.precision": "Foyer" };
    expect(posee("P3/arrivee", "Q3.3.nom", saisie)).toMatchObject({
      label: "Nom du lieu",
      optional: true,
    });
  });

  it("sur une DAP, « Autre nature à préciser » le révèle avant la précision, facultatif", () => {
    const autre = { ...arrivee, "Q3.3.nature": "2_AUTRE" } as Reponses;
    const nom = posees("P3/arrivee", autre, DAP).find(
      ({ id }) => id === "Q3.3.nom",
    );
    expect(nom).toMatchObject({ label: "Nom du lieu", optional: true });
  });

  it("la nature retirée efface le nom saisi : il ne revient pas", () => {
    const pages = model.complement.pages;
    const page = pages.find(({ id }) => id === "P3/depart");
    if (!page) throw new Error("P3/depart n'existe pas");
    const saisi: Reponses = {
      "Q3.2.categorie": "3_AUTRE_LIEU",
      "Q3.2.precision": "Foyer",
      "Q3.2.nom": "Foyer des Lilas",
      "Q3.2.adresse": ADRESSE,
    };
    const lu = new Questionnaire(pages).readWith(ALLER, PMT);

    const sansNature = lu.answerOn(page, saisi, "Q3.2.precision", undefined);

    expect(sansNature).not.toHaveProperty(["Q3.2.nom"]);
    expect(sansNature).toMatchObject({ "Q3.2.adresse": ADRESSE });
  });
});

describe("la catégorie de chaque nature (CONTRAT_LIEUX_CERFA)", () => {
  it.each([
    ["1_DOMICILE", "1_DOMICILE"],
    ["2_ETABLISSEMENT_DE_SANTE", "2_STRUCTURE_DE_SOINS"],
    ["3_EHPAD", "3_AUTRE_LIEU"],
    ["4_USLD", "2_STRUCTURE_DE_SOINS"],
    ["5_HEBERGEMENT_NON_MEDICALISE", "3_AUTRE_LIEU"],
    ["6_ETABLISSEMENT_PENITENTIAIRE", "3_AUTRE_LIEU"],
    ["7_CABINET", "2_STRUCTURE_DE_SOINS"],
    ["8_AUTRE_LIEU", "3_AUTRE_LIEU"],
  ] as const)("%s se reporte en %s", (nature, categorie) => {
    expect(CategoriesDuLieu.categorieDe(nature)).toBe(categorie);
  });
});
