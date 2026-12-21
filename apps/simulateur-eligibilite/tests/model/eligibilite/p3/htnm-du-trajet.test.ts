import { describe, expect, it } from "vitest";
import { SituationsDesLieux } from "../../../../core/models/eligibilite/questions/p2/lieux/situations-des-lieux.service";
import { Q2_2_1 } from "../../../../core/models/eligibilite/questions/p2/questions/q2-2-1.question";
import {
  ALLER,
  ids,
  posee,
  RETOUR,
  type Reponses,
  reponsesPossiblesDe,
} from "./questions-des-lieux";

describe("le couple de lieux d’un HTNM hors Engagement maternité", () => {
  const COUPLE = {
    "Q2.2.1": ["5_HTNM"],
    "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
  } as const;
  const BASE: Reponses = { ...ALLER, ...COUPLE };

  it("Q3.2 ne propose que les deux lieux du couple, avec leurs libellés", () => {
    const question = posee("P3/depart", "Q3.2.categorie", BASE);
    expect(reponsesPossiblesDe("P3/depart", "Q3.2.categorie", BASE)).toEqual([
      "1_DOMICILE",
      "3_AUTRE_LIEU",
    ]);
    expect(
      question.kind === "single choice"
        ? question.possibleAnswers.map(({ value, label }) => [value, label])
        : [],
    ).toEqual([
      ["1_DOMICILE", "Domicile du patient"],
      ["3_AUTRE_LIEU", "Hébergement temporaire non médicalisé (HTNM)"],
    ]);
  });

  it("le départ du domicile déduit l’hébergement à l’arrivée, sans nature", () => {
    const reponses: Reponses = { ...BASE, "Q3.2.categorie": "1_DOMICILE" };
    expect(ids("P3/arrivee", reponses)).toEqual(["Q3.3.nom", "Q3.3.adresse"]);
  });

  it("le départ de l’hébergement déduit le domicile à l’arrivée", () => {
    const reponses: Reponses = { ...BASE, "Q3.2.categorie": "3_AUTRE_LIEU" };
    expect(ids("P3/arrivee", reponses)).toEqual(["Q3.3.adresse"]);
  });

  it("« Retour seul » ne place pas l’hébergement", () => {
    const retour: Reponses = { ...RETOUR, ...COUPLE };
    expect(reponsesPossiblesDe("P3/depart", "Q3.2.categorie", retour)).toEqual([
      "1_DOMICILE",
      "3_AUTRE_LIEU",
    ]);
  });

  it("« Un autre trajet » ne place rien", () => {
    const autre: Reponses = {
      ...ALLER,
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "3_AUTRE",
    };
    expect(reponsesPossiblesDe("P3/depart", "Q3.2.categorie", autre)).toEqual([
      "1_DOMICILE",
      "2_STRUCTURE_DE_SOINS",
      "3_AUTRE_LIEU",
    ]);
  });

  it("une arrivée au domicile déjà établie fixe le départ à l’hébergement", () => {
    const had: Reponses = {
      ...ALLER,
      "Q2.1": "8_HOSPITALISATION",
      "Q2.1.g": "3_ADMISSION_HAD",
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
    };
    expect(ids("P3/depart", had)).toEqual(["Q3.2.nom", "Q3.2.adresse"]);
    expect(ids("P3/arrivee", had)).toEqual(["Q3.3.adresse"]);
  });

  it("la logique des lieux ne lit que les options 1 et 10 de Q2.2.1", () => {
    expect(
      SituationsDesLieux.lectureDesSituations(Q2_2_1).reads.options,
    ).toEqual([
      { question: "Q2.2.1", possibleAnswer: "1_HOSPITALISATION" },
      { question: "Q2.2.1", possibleAnswer: "10_RETOUR_PENITENTIAIRE" },
    ]);
  });
});
