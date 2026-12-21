import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import { CerfaDtoService } from "../../../../core/socle/cerfa";
import { Questionnaire } from "../../../../core/socle/questionnaire-engine";
import type { FieldEntry } from "../../../../front/socle/cerfa/cerfa-pdf.types";
import { FillTheFormService } from "../../../../front/socle/cerfa/pdf-lib/fill-the-form.service";
import { markedStates, textsIn } from "../../../socle/cerfa/pdf-aplati";
import { readBack } from "../../../socle/cerfa/test-form";
import { DOCUMENTS } from "../documents-lies";
import { ciblesValant } from "../r2/traces-du-prescripteur";
import {
  donnees,
  EHPAD,
  gabarit,
  genere,
  type Reponses,
} from "./reponses-du-cerfa";

const DOMICILE = {
  street: "3 rue des Lilas",
  postalCode: "69003",
  city: "Lyon",
};

const BASE: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["8_BRANCARDAGE"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.2.1": ["5_HTNM"],
  "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
  "Q3.1.1": 1,
  "Q3.1.2": "1_ALLER",
  "Q3.2.categorie": "1_DOMICILE",
  "Q3.2.adresse": DOMICILE,
  "Q3.3.nom": "Maison des familles",
  "Q3.3.adresse": EHPAD,
  "Q3.4.a": "2_NON",
  "Q3.7": ["7_AUCUN"],
};

const HTNM_PMT: Reponses = BASE;

const HTNM_PMT_RETOUR: Reponses = {
  ...BASE,
  "Q3.1.2": "2_RETOUR",
  "Q3.2.categorie": "3_AUTRE_LIEU",
  "Q3.2.nom": "Maison des familles",
  "Q3.2.adresse": EHPAD,
  "Q3.3.adresse": DOMICILE,
};

const HTNM_DAP: Reponses = {
  ...BASE,
  "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
  "Q2.3.3": "1_OUI",
  "Q2.3.4": "2_NON",
  "Q3.4.distance": "Seul centre équipé pour cette dialyse",
};

const HTNM_DAP_RETOUR: Reponses = {
  ...HTNM_DAP,
  "Q3.1.2": "2_RETOUR",
  "Q3.2.categorie": "3_AUTRE_LIEU",
  "Q3.2.nom": "Maison des familles",
  "Q3.2.adresse": EHPAD,
  "Q3.3.adresse": DOMICILE,
};

const ADRESSE_HTNM =
  "HTNM, Maison des familles, 12 avenue Berthelot, 69007 Lyon";
const ADRESSE_DOMICILE = "3 rue des Lilas, 69003 Lyon";

describe("la PMT S3138g d’un trajet lié à un HTNM", () => {
  it("écrit HTNM à l’arrivée et le domicile au départ, en aller", async () => {
    const pdf = await rempli(HTNM_PMT, "S3138g");
    const natifs = await champsNatifs(HTNM_PMT, "S3138g");

    expect(natifs["arrivée autre lieu"]).toBe(ADRESSE_HTNM);
    expect(natifs["départ autre lieu"]).toBeUndefined();
    expect(
      await textsIn(await gabarit("S3138g"), pdf, "arrivée autre lieu"),
    ).toEqual([ADRESSE_HTNM, ADRESSE_HTNM]);
    expect(
      await markedStates(await gabarit("S3138g"), pdf, "domicile"),
    ).toEqual(["On"]);
    expect(
      await markedStates(await gabarit("S3138g"), pdf, "domicile_2"),
    ).toEqual([]);
  });

  it("écrit HTNM au départ et le domicile à l’arrivée, en retour seul", async () => {
    const pdf = await rempli(HTNM_PMT_RETOUR, "S3138g");
    const natifs = await champsNatifs(HTNM_PMT_RETOUR, "S3138g");

    expect(natifs["départ autre lieu"]).toBe(ADRESSE_HTNM);
    expect(natifs["arrivée autre lieu"]).toBeUndefined();
    expect(
      await textsIn(await gabarit("S3138g"), pdf, "départ autre lieu"),
    ).toEqual([ADRESSE_HTNM, ADRESSE_HTNM]);
    expect(
      await markedStates(await gabarit("S3138g"), pdf, "domicile"),
    ).toEqual([]);
    expect(
      await markedStates(await gabarit("S3138g"), pdf, "domicile_2"),
    ).toEqual(["On"]);
  });
});

describe("la DAP S3139h d’un trajet lié à un HTNM", () => {
  it("écrit HTNM à l’arrivée et le domicile au départ, en aller", async () => {
    const pdf = await rempli(HTNM_DAP, "S3139h");
    const natifs = await champsNatifs(HTNM_DAP, "S3139h");

    expect(natifs["autre lieu 2"]).toBe(ADRESSE_HTNM);
    expect(natifs["autre lieu"]).toBeUndefined();
    expect(await textsIn(await gabarit("S3139h"), pdf, "autre lieu 2")).toEqual(
      [ADRESSE_HTNM, ADRESSE_HTNM, ADRESSE_HTNM],
    );
    expect(await markedStates(await gabarit("S3139h"), pdf, "dép")).toEqual([
      "Oui",
    ]);
    expect(await markedStates(await gabarit("S3139h"), pdf, "arr")).toEqual([]);
  });

  it("écrit HTNM au départ et le domicile à l’arrivée, en retour seul", async () => {
    const pdf = await rempli(HTNM_DAP_RETOUR, "S3139h");
    const natifs = await champsNatifs(HTNM_DAP_RETOUR, "S3139h");

    expect(natifs["autre lieu"]).toBe(ADRESSE_HTNM);
    expect(natifs["autre lieu 2"]).toBeUndefined();
    expect(await textsIn(await gabarit("S3139h"), pdf, "autre lieu")).toEqual([
      ADRESSE_HTNM,
      ADRESSE_HTNM,
      ADRESSE_HTNM,
    ]);
    expect(await markedStates(await gabarit("S3139h"), pdf, "dép")).toEqual([]);
    expect(await markedStates(await gabarit("S3139h"), pdf, "arr")).toEqual([
      "Oui",
    ]);
  });

  it("écrit l’adresse du domicile dans le bénéficiaire", async () => {
    const pdf = await rempli(HTNM_DAP, "S3139h");
    expect(await textsIn(await gabarit("S3139h"), pdf, "ad")).toEqual([
      ADRESSE_DOMICILE,
      ADRESSE_DOMICILE,
      ADRESSE_DOMICILE,
    ]);
  });
});

describe("l’inversion du départ en P3", () => {
  it.each(["S3138g", "S3139h"] as const)(
    "%s place HTNM au départ et le domicile à l’arrivée après inversion depuis l’aller",
    async (support) => {
      const source = support === "S3138g" ? HTNM_PMT : HTNM_DAP;
      const inverse = inverser(source, support);

      expect(inverse["Q3.2.nom"]).toBe("Maison des familles");
      expect(inverse["Q3.2.adresse"]).toEqual(EHPAD);
      expect(inverse["Q3.3.nom"]).toBeUndefined();
      expect(inverse["Q3.3.adresse"]).toEqual(DOMICILE);
      const natifs = await champsNatifs(inverse, support);
      const depart = support === "S3138g" ? "départ autre lieu" : "autre lieu";
      const arrivee =
        support === "S3138g" ? "arrivée autre lieu" : "autre lieu 2";
      expect(natifs[depart]).toBe(ADRESSE_HTNM);
      expect(natifs[arrivee]).toBeUndefined();
      expect(
        Object.values(natifs).filter((valeur) => valeur.includes("HTNM, ")),
      ).toEqual([ADRESSE_HTNM]);
    },
  );

  it.each(["S3138g", "S3139h"] as const)(
    "%s place HTNM à l’arrivée et le domicile au départ après inversion depuis le retour seul",
    async (support) => {
      const source = support === "S3138g" ? HTNM_PMT_RETOUR : HTNM_DAP_RETOUR;
      const inverse = inverser(source, support);

      expect(inverse["Q3.2.nom"]).toBeUndefined();
      expect(inverse["Q3.2.adresse"]).toEqual(DOMICILE);
      expect(inverse["Q3.3.nom"]).toBe("Maison des familles");
      expect(inverse["Q3.3.adresse"]).toEqual(EHPAD);
      const natifs = await champsNatifs(inverse, support);
      const arrivee =
        support === "S3138g" ? "arrivée autre lieu" : "autre lieu 2";
      const depart = support === "S3138g" ? "départ autre lieu" : "autre lieu";
      expect(natifs[arrivee]).toBe(ADRESSE_HTNM);
      expect(natifs[depart]).toBeUndefined();
      expect(
        Object.values(natifs).filter((valeur) => valeur.includes("HTNM, ")),
      ).toEqual([ADRESSE_HTNM]);
    },
  );
});

const PAGES = [
  ...Questionnaire.pagesOf(model.questionnaire),
  ...model.complement.pages,
];

function inverser(reponses: Reponses, support: "S3138g" | "S3139h"): Reponses {
  const page = model.complement.pages.find(({ id }) => id === "P3/depart");
  if (!page) throw new Error("P3/depart n’existe pas");
  const cible = support === "S3138g" ? "S3138g" : "S3139h";
  const lu = new Questionnaire(PAGES).readWith(
    reponses,
    ciblesValant({ cible_support_id: cible }),
  );
  const brouillon = Object.fromEntries(
    page.questions.flatMap(({ id }) =>
      reponses[id] === undefined ? [] : [[id, reponses[id]]],
    ),
  );
  const autre =
    reponses["Q3.2.categorie"] === "1_DOMICILE" ? "3_AUTRE_LIEU" : "1_DOMICILE";
  const change = lu.answerOn(page, brouillon, "Q3.2.categorie", autre);
  return lu.commit(page, change) as Reponses;
}

async function rempli(
  reponses: Reponses,
  support: "S3138g" | "S3139h",
): Promise<Uint8Array> {
  const dto = CerfaDtoService.from(
    DOCUMENTS[support].mapping,
    donnees(reponses),
  );
  return genere(DOCUMENTS[support].cerfa, support, dto);
}

async function champsNatifs(
  reponses: Reponses,
  support: "S3138g" | "S3139h",
): Promise<Record<string, string>> {
  const document = DOCUMENTS[support];
  const dto = CerfaDtoService.from(document.mapping, donnees(reponses));
  const bindings = document.cerfa.fields as Readonly<
    Record<string, { readonly field: string; readonly state?: string }>
  >;
  const entries = Object.entries(dto.fields).flatMap(
    ([cle, valeur]): FieldEntry[] => {
      const binding = bindings[cle];
      if (!binding || valeur === undefined || valeur === "" || valeur === false)
        return [];
      if (typeof binding.state === "string")
        return [{ field: binding.field, checked: binding.state }];
      return [{ field: binding.field, text: String(valeur) }];
    },
  );
  const filled = await FillTheFormService.fill(await gabarit(support), entries);
  return readBack(filled.pdf);
}
