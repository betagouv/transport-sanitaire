import { describe, expect, it } from "vitest";
import { Cible, Fait } from "../../../core/socle";
import { PublicodesDecisionEngine } from "../../../core/socle/decision-engine/publicodes-decision-engine.adapter";

type Faits = {
  fait_pluie: Fait;
  fait_vent: Fait;
  fait_invites: Fait<number>;
  fait_pret: Fait;
};
type Cibles = {
  cible_parapluie: Cible<boolean>;
  cible_abri: Cible<boolean>;
  cible_table: Cible<"GRANDE" | "PETITE">;
};

const REGLES = {
  fait_pluie: { titre: "Il pleut" },
  fait_vent: { titre: "Il vente" },
  fait_invites: { titre: "Nombre d'invités", type: "nombre" },
  fait_pret: { titre: "Tout est prêt" },
  cible_parapluie: { valeur: "fait_pluie" },
  cible_abri: { "une de ces conditions": ["fait_pluie", "fait_vent"] },
  cible_table: {
    "applicable si": "fait_pret",
    valeur: {
      variations: [
        { si: "fait_invites >= 6", alors: "'GRANDE'" },
        { sinon: "'PETITE'" },
      ],
    },
  },
};

const moteur = new PublicodesDecisionEngine<Faits, Cibles>(REGLES, [
  "cible_parapluie",
  "cible_abri",
  "cible_table",
]);

const etabli = (value: boolean) =>
  value ? Fait.oui("dit par l'hôte") : Fait.non("dit par l'hôte");
const invites = (nombre: number) => Fait.valant(nombre, "dit par l'hôte");
const ABSENT = Fait.inconnu("personne ne l'a dit");
const SOIREE: Faits = {
  fait_pluie: etabli(true),
  fait_vent: etabli(false),
  fait_invites: invites(8),
  fait_pret: etabli(true),
};

describe("le moteur de décision publicodes", () => {
  it("donne chaque cible demandée", () => {
    expect(moteur.cibles(SOIREE)).toEqual({
      cible_parapluie: Cible.of(true),
      cible_abri: Cible.of(true),
      cible_table: Cible.of("GRANDE"),
    });
  });

  it("lit un fait faux comme un « non »", () => {
    expect(
      moteur
        .cibles({ ...SOIREE, fait_pluie: etabli(false) })
        .cible_parapluie.isNon(),
    ).toBe(true);
  });

  it("compare un fait numérique à un seuil", () => {
    expect(
      moteur
        .cibles({ ...SOIREE, fait_invites: invites(2) })
        .cible_table.is("PETITE"),
    ).toBe(true);
  });

  it("donne une cible sans objet quand elle ne s'applique pas", () => {
    expect(
      moteur
        .cibles({ ...SOIREE, fait_pret: etabli(false) })
        .cible_table.isSansObjet(),
    ).toBe(true);
  });

  it("calcule une seule cible sur demande", () => {
    expect(moteur.cible(SOIREE, "cible_table")).toEqual(Cible.of("GRANDE"));
  });

  it("ne mêle pas les cibles de deux situations", () => {
    moteur.cibles(SOIREE);
    expect(
      moteur
        .cible({ ...SOIREE, fait_pluie: etabli(false) }, "cible_parapluie")
        .isNon(),
    ).toBe(true);
  });

  it("revient à une situation déjà vue, pour une cible qu'elle n'avait pas lue", () => {
    const auSec: Faits = { ...SOIREE, fait_pluie: etabli(false) };
    const autreMoteur = new PublicodesDecisionEngine<Faits, Cibles>(REGLES, [
      "cible_parapluie",
      "cible_abri",
    ]);

    expect(autreMoteur.cible(SOIREE, "cible_parapluie").isOui()).toBe(true);
    expect(autreMoteur.cible(auSec, "cible_parapluie").isNon()).toBe(true);
    expect(autreMoteur.cible(SOIREE, "cible_abri").isOui()).toBe(true);
    expect(autreMoteur.cible(auSec, "cible_abri").isNon()).toBe(true);
  });
});

type FaitsDeLettre = {
  fait_lettre: Fait<"a" | "b">;
};
type CiblesDeLettre = {
  cible_lettre: Cible<boolean>;
};

const REGLES_DE_LETTRE = {
  fait_lettre: { titre: "Une lettre" },
  cible_lettre: { valeur: "fait_lettre = 'a'" },
};

const moteurDeLettre = new PublicodesDecisionEngine<
  FaitsDeLettre,
  CiblesDeLettre
>(REGLES_DE_LETTRE, ["cible_lettre"]);

describe("une chaîne passée au moteur", () => {
  it("se cite entre apostrophes : « a » vaut oui, « b » non", () => {
    expect(
      moteurDeLettre
        .cible({ fait_lettre: Fait.valant("a", "dit") }, "cible_lettre")
        .isOui(),
    ).toBe(true);
    expect(
      moteurDeLettre
        .cible({ fait_lettre: Fait.valant("b", "dit") }, "cible_lettre")
        .isNon(),
    ).toBe(true);
  });

  it("reste incalculable pour un fait omis", () => {
    expect(
      moteurDeLettre
        .cible(
          { fait_lettre: Fait.inconnu<"a" | "b">("omis") },
          "cible_lettre",
        )
        .isInconnue(),
    ).toBe(true);
  });
});

describe("un fait absent", () => {
  it("laisse inconnue la cible qui en dépend", () => {
    expect(
      moteur
        .cibles({ ...SOIREE, fait_pluie: ABSENT })
        .cible_parapluie.isInconnue(),
    ).toBe(true);
  });

  it("ne vaut pas « non » : un « non » décide, lui", () => {
    const sansVent = { ...SOIREE, fait_pluie: etabli(false) };
    expect(moteur.cible(sansVent, "cible_abri").isNon()).toBe(true);
    const abri = moteur.cible({ ...sansVent, fait_vent: ABSENT }, "cible_abri");
    expect(abri.isInconnue()).toBe(true);
    expect(abri.isNon()).toBe(false);
  });

  it("n'empêche pas de décider, quand un autre fait suffit", () => {
    expect(
      moteur.cible({ ...SOIREE, fait_vent: ABSENT }, "cible_abri").isOui(),
    ).toBe(true);
  });

  it("ne donne pas une cible sans objet : inconnue n'est pas sans objet", () => {
    const table = moteur.cibles({ ...SOIREE, fait_pret: ABSENT }).cible_table;
    expect(table.isInconnue()).toBe(true);
    expect(table.isSansObjet()).toBe(false);
  });
});
