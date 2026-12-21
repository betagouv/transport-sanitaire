import { describe, expect, it } from "vitest";
import { TRAJET } from "../../../../core/models/eligibilite/r3/rubriques/trajet.rubrique";
import { cellules, type Reponses, TRANSFERT } from "./reponses-du-cerfa";

describe("l'USLD ou l'EHPAD du trajet, à l'extrémité de son côté", () => {
  const USLD = "Unité de Soins de Longue Durée (USLD)";
  const EN_LETTRES =
    "Établissement d’Hébergement pour Personnes Âgées Dépendantes (EHPAD)";
  const AU_DEPART = "Les Cèdres, 149 rue de Sèvres, 75015 Paris";
  const A_L_ARRIVEE = "Les Tilleuls, 12 avenue Berthelot, 69007 Lyon";
  const lieux = (reponses: Reponses) =>
    cellules(TRAJET, reponses, { cible_support_id: "S3138g" });
  const ENTRE_DEUX_STRUCTURES: Reponses = {
    ...TRANSFERT,
    "Q2.6": ["6_USLD"],
    "Q3.2.categorie": "2_STRUCTURE_DE_SOINS",
    "Q3.3.categorie": "2_STRUCTURE_DE_SOINS",
  };
  const ENTRE_DEUX_AUTRES_LIEUX: Reponses = {
    ...TRANSFERT,
    "Q2.6": ["7_EHPAD"],
    "Q3.2.categorie": "3_AUTRE_LIEU",
    "Q3.2.precision": "Foyer",
    "Q3.3.categorie": "3_AUTRE_LIEU",
    "Q3.3.precision": "Gîte",
  };

  it.each([
    ["1_DEPART", `${USLD}, ${AU_DEPART}`, A_L_ARRIVEE],
    ["2_ARRIVEE", AU_DEPART, `${USLD}, ${A_L_ARRIVEE}`],
    ["3_LES_DEUX", `${USLD}, ${AU_DEPART}`, `${USLD}, ${A_L_ARRIVEE}`],
  ] as const)(
    "écrit l'USLD du côté %s, avec l'adresse de son extrémité",
    (cote, depart, arrivee) => {
      expect(
        lieux({ ...ENTRE_DEUX_STRUCTURES, "Q3.lieux.usld.cote": cote }),
      ).toEqual({
        depart_domicile: false,
        depart_structure: depart,
        arrivee_domicile: false,
        arrivee_structure: arrivee,
        aller_retour: false,
      });
    },
  );

  it.each<[string, Reponses]>([
    ["sans côté répondu", {}],
    [
      "malgré un côté répondu avant à l'arrivée",
      { "Q3.lieux.usld.cote": "2_ARRIVEE" },
    ],
  ])(
    "écrit l'USLD au départ quand l'arrivée devient un autre lieu, %s",
    (_cas, cote) => {
      expect(
        lieux({
          ...ENTRE_DEUX_STRUCTURES,
          ...cote,
          "Q3.3.categorie": "3_AUTRE_LIEU",
          "Q3.3.precision": "Gîte",
        }),
      ).toEqual({
        depart_domicile: false,
        depart_structure: `${USLD}, ${AU_DEPART}`,
        arrivee_domicile: false,
        arrivee_autre: `Gîte, ${A_L_ARRIVEE}`,
        aller_retour: false,
      });
    },
  );

  it.each([
    ["1_DEPART", `${EN_LETTRES}, ${AU_DEPART}`, `Gîte, ${A_L_ARRIVEE}`],
    ["2_ARRIVEE", `Foyer, ${AU_DEPART}`, `${EN_LETTRES}, ${A_L_ARRIVEE}`],
    [
      "3_LES_DEUX",
      `${EN_LETTRES}, ${AU_DEPART}`,
      `${EN_LETTRES}, ${A_L_ARRIVEE}`,
    ],
  ] as const)(
    "écrit l'EHPAD du côté %s en toutes lettres, à la place de la nature saisie",
    (cote, depart, arrivee) => {
      expect(
        lieux({ ...ENTRE_DEUX_AUTRES_LIEUX, "Q3.lieux.ehpad.cote": cote }),
      ).toEqual({
        depart_domicile: false,
        depart_autre: depart,
        arrivee_domicile: false,
        arrivee_autre: arrivee,
        aller_retour: false,
      });
    },
  );

  it("écrit l'EHPAD au départ quand l'arrivée devient une structure de soins", () => {
    expect(
      lieux({
        ...ENTRE_DEUX_AUTRES_LIEUX,
        "Q3.3.categorie": "2_STRUCTURE_DE_SOINS",
      }),
    ).toEqual({
      depart_domicile: false,
      depart_autre: `${EN_LETTRES}, ${AU_DEPART}`,
      arrivee_domicile: false,
      arrivee_structure: A_L_ARRIVEE,
      aller_retour: false,
    });
  });

  it("sans USLD ni EHPAD établie, écrit les structures sous leur seul nom", () => {
    expect(
      lieux({
        ...TRANSFERT,
        "Q3.2.categorie": "2_STRUCTURE_DE_SOINS",
        "Q3.3.categorie": "2_STRUCTURE_DE_SOINS",
      }),
    ).toEqual({
      depart_domicile: false,
      depart_structure: AU_DEPART,
      arrivee_domicile: false,
      arrivee_structure: A_L_ARRIVEE,
      aller_retour: false,
    });
  });
});
