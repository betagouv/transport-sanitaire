import { describe, expect, it } from "vitest";
import { CerfaDtoService } from "../../../../core/socle/cerfa";
import type { FieldEntry } from "../../../../front/socle/cerfa/cerfa-pdf.types";
import { FillTheFormService } from "../../../../front/socle/cerfa/pdf-lib/fill-the-form.service";
import { markedStates, textsIn } from "../../../socle/cerfa/pdf-aplati";
import { readBack } from "../../../socle/cerfa/test-form";
import { DOCUMENTS } from "../documents-lies";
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
