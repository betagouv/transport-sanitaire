import { describe, expect, it } from "vitest";
import { Cible, Fait } from "../../../core/socle";
import { PublicodesDecisionEngine } from "../../../core/socle/decision-engine/publicodes-decision-engine.adapter";

type Faits = {
  fait_pluie: Fait;
  fait_vent: Fait;
  fait_invites: Fait<number>;
  fait_pret: Fait;
  fait_boisson: Fait<string>;
  fait_source: Fait<string>;
};
type Cibles = {
  cible_parapluie: Cible<boolean>;
  cible_abri: Cible<boolean>;
  cible_table: Cible<"GRANDE" | "PETITE">;
  cible_boisson: Cible<"THE" | "AUTRE">;
  cible_source: Cible<"EAU" | "AUTRE">;
};

const REGLES = {
  fait_pluie: { titre: "Il pleut" },
  fait_vent: { titre: "Il vente" },
  fait_invites: { titre: "Nombre d'invités", type: "nombre" },
  fait_pret: { titre: "Tout est prêt" },
  fait_boisson: { titre: "Boisson choisie" },
  fait_source: { titre: "Source" },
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
  cible_boisson: {
    valeur: {
      variations: [
        { si: "fait_boisson = 'the'", alors: "'THE'" },
        { sinon: "'AUTRE'" },
      ],
    },
  },
  cible_source: {
    valeur: {
      variations: [
        { si: "fait_source = 'l'eau'", alors: "'EAU'" },
        { sinon: "'AUTRE'" },
      ],
    },
  },
};

const moteur = new PublicodesDecisionEngine<Faits, Cibles>(REGLES, [
  "cible_parapluie",
  "cible_abri",
  "cible_table",
  "cible_boisson",
  "cible_source",
]);

const etabli = (value: boolean) =>
  value ? Fait.oui("dit par l'hôte") : Fait.non("dit par l'hôte");
const invites = (nombre: number) => Fait.valant(nombre, "dit par l'hôte");
const boisson = (nom: string) => Fait.valant(nom, "dit par l'hôte");
const ABSENT = Fait.inconnu("personne ne l'a dit");
const SOIREE: Faits = {
  fait_pluie: etabli(true),
  fait_vent: etabli(false),
  fait_invites: invites(8),
  fait_pret: etabli(true),
  fait_boisson: boisson("the"),
  fait_source: boisson("l'eau"),
};

describe("le moteur de décision publicodes", () => {
  it("donne chaque cible demandée", () => {
    expect(moteur.cibles(SOIREE)).toEqual({
      cible_parapluie: Cible.of(true),
      cible_abri: Cible.of(true),
      cible_table: Cible.of("GRANDE"),
      cible_boisson: Cible.of("THE"),
      cible_source: Cible.of("EAU"),
    });
  });

  it("relit une chaîne qui contient une apostrophe", () => {
    expect(
      moteur.cible({ ...SOIREE, fait_source: boisson("l'eau") }, "cible_source")
        .value,
    ).toBe("EAU");
  });

  it("compare un fait à une chaîne", () => {
    expect(
      moteur.cible(
        { ...SOIREE, fait_boisson: boisson("cafe") },
        "cible_boisson",
      ).value,
    ).toBe("AUTRE");
  });

  it("laisse inconnue une cible comparée à un fait qui vaut une chaîne absent", () => {
    expect(
      moteur
        .cible(
          {
            ...SOIREE,
            fait_boisson: Fait.inconnu<string>("personne ne l'a dit"),
          },
          "cible_boisson",
        )
        .isInconnue(),
    ).toBe(true);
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
