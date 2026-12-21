import { describe, expect, it } from "vitest";
import { type Cible, Fait } from "../../../core/socle";
import {
  DecisionGraph,
  type FaitValue,
  isTest,
} from "../../../core/socle/decision-engine/decision-graph/decision-graph.vo";
import {
  PublicodesDecisionEngine,
  type Rules,
} from "../../../core/socle/decision-engine/publicodes-decision-engine.adapter";
import { PublicodesGraphCompiler } from "../../../core/socle/decision-engine/publicodes-graph-compiler.adapter";

const FAITS = ["fait_pluie", "fait_vent", "fait_froid"] as const;

const REGLES: Rules = {
  fait_pluie: { titre: "Il pleut" },
  fait_vent: { titre: "Il vente" },
  fait_froid: { titre: "Il fait froid", type: "booléen" },
  cible_parapluie: { valeur: "fait_pluie" },
  cible_abri: { "une de ces conditions": ["fait_pluie", "fait_vent"] },
  cible_tempete: { "toutes ces conditions": ["fait_pluie", "fait_vent"] },
  cible_meme_temps: { valeur: "fait_pluie = fait_vent" },
  cible_autre_temps: { valeur: "fait_pluie != fait_vent" },
  cible_manteau: {
    variations: [{ si: "fait_froid", alors: "'EPAIS'" }, { sinon: "'LEGER'" }],
  },
  cible_meteo_inconnue: { "est non défini": "fait_pluie" },
  cible_sortie: {
    "applicable si": "fait_froid",
    valeur: {
      variations: [
        { si: "cible_tempete", alors: "'RESTER'" },
        { si: "fait_vent", alors: "'COURTE'" },
        { sinon: "'LONGUE'" },
      ],
    },
  },
  cible_terrasse: {
    "non applicable si": "fait_pluie",
    valeur: "fait_froid = non",
  },
};

const REPONSES: readonly FaitValue[] = [true, false, undefined];
const SITUATIONS = FAITS.reduce<Record<string, FaitValue>[]>(
  (situations, fait) =>
    situations.flatMap((s) => REPONSES.map((v) => ({ ...s, [fait]: v }))),
  [{}],
);
const CIBLES = Object.keys(REGLES).filter((nom) => nom.startsWith("cible_"));

const graphe = new DecisionGraph(new PublicodesGraphCompiler(REGLES).compile());
const moteur = new PublicodesDecisionEngine<
  Record<string, Fait>,
  Record<string, Cible>
>(REGLES, CIBLES);
const faitsDe = (situation: Record<string, FaitValue>) =>
  Object.fromEntries(
    FAITS.map((fait) => {
      const value = situation[fait];
      if (value === undefined) return [fait, Fait.inconnu("absent")];
      return [fait, value ? Fait.oui("dit") : Fait.non("dit")];
    }),
  );

describe("le graphe de décision", () => {
  it.each(CIBLES)("%s vaut ce que publicodes calcule", (cible) => {
    for (const situation of SITUATIONS) {
      expect(
        graphe.valueOf(cible, situation),
        JSON.stringify(situation),
      ).toEqual(moteur.cible(faitsDe(situation), cible).value);
    }
  });

  it("ne teste que les faits dont la règle dépend", () => {
    expect(graphe.faitsTestedBy("cible_parapluie")).toEqual(["fait_pluie"]);
    expect(graphe.faitsTestedBy("cible_abri")).toEqual([
      "fait_pluie",
      "fait_vent",
    ]);
    expect(graphe.faitsTestedBy("cible_sortie")).toEqual([
      "fait_pluie",
      "fait_vent",
      "fait_froid",
    ]);
  });

  it("range chaque nœud après ceux vers lesquels il mène", () => {
    const { nodes } = new PublicodesGraphCompiler(REGLES).compile();

    nodes.forEach((node, id) => {
      if (!isTest(node)) return;
      expect(
        node.slice(1).every((target) => target < id),
        `Le nœud ${id} mène à un nœud qui le suit.`,
      ).toBe(true);
    });
  });

  it("deux règles qui disent la même chose partagent leurs nœuds", () => {
    const { rules } = new PublicodesGraphCompiler({
      ...REGLES,
      cible_parapluie_aussi: { valeur: "fait_pluie" },
    }).compile();
    expect(rules.cible_parapluie_aussi).toBe(rules.cible_parapluie);
  });

  it("s'arrête sur un mécanisme qu'il ne traduit pas, en nommant la règle", () => {
    expect(() =>
      new PublicodesGraphCompiler({
        ...REGLES,
        cible_total: { somme: [1, 2] },
      }).compile(),
    ).toThrow(/« cible_total »/);
  });

  it("s'arrête sur un fait qui ne vaut pas oui ou non", () => {
    expect(() =>
      new PublicodesGraphCompiler({
        ...REGLES,
        fait_invites: { titre: "Nombre d'invités", type: "nombre" },
      }).compile(),
    ).toThrow(/« fait_invites » est de type « nombre »/);
  });
});

const REGLES_VALEURS: Rules = {
  fait_couple: { titre: "Couple de lieux" },
  cible_interne: { valeur: "fait_couple = 'hebergement_soins'" },
  cible_autre: { valeur: "fait_couple != 'domicile_hebergement'" },
  cible_valeur_autre: { valeur: "fait_couple = 'autre'" },
  cible_present: {
    "applicable si": { "est non défini": "fait_couple" },
    valeur: "'ABSENT'",
  },
};

const VALEURS: readonly (string | undefined)[] = [
  "autre",
  "domicile_hebergement",
  "hebergement_soins",
  undefined,
];

const grapheValeurs = new DecisionGraph(
  new PublicodesGraphCompiler(REGLES_VALEURS).compile(),
);
const moteurValeurs = new PublicodesDecisionEngine<
  Record<string, Fait<string>>,
  Record<string, Cible>
>(REGLES_VALEURS, [
  "cible_interne",
  "cible_autre",
  "cible_valeur_autre",
  "cible_present",
]);

describe("un fait à valeurs", () => {
  it("donne son domaine trié", () => {
    expect(
      new PublicodesGraphCompiler(REGLES_VALEURS).compile().domaines,
    ).toEqual({
      fait_couple: ["autre", "domicile_hebergement", "hebergement_soins"],
    });
  });

  it("a une branche par valeur, puis « rien »", () => {
    const { nodes, faits } = new PublicodesGraphCompiler(
      REGLES_VALEURS,
    ).compile();
    const fait = faits.indexOf("fait_couple");
    const test = nodes.find(
      (node): node is readonly [number, ...number[]] =>
        isTest(node) && node[0] === fait,
    );
    expect(test?.slice(1)).toHaveLength(4);
  });

  it.each(VALEURS.map((v) => [String(v), v] as const))(
    "vaut ce que publicodes calcule pour la valeur %s",
    (_nom, valeur) => {
      const faits = {
        fait_couple:
          valeur === undefined
            ? Fait.inconnu<string>("absent")
            : Fait.valant(valeur, "dit"),
      };
      for (const cible of [
        "cible_interne",
        "cible_autre",
        "cible_valeur_autre",
        "cible_present",
      ]) {
        expect(grapheValeurs.valueOf(cible, { fait_couple: valeur })).toEqual(
          moteurValeurs.cible(faits, cible).value,
        );
      }
    },
  );

  it("reste inconnu quand sa valeur manque", () => {
    expect(
      grapheValeurs.valueOf("cible_interne", { fait_couple: undefined }),
    ).toBeUndefined();
    expect(
      grapheValeurs.valueOf("cible_present", { fait_couple: undefined }),
    ).toBe("ABSENT");
  });

  it("s'arrête si le même fait est aussi lu comme un booléen", () => {
    expect(() =>
      new PublicodesGraphCompiler({
        ...REGLES_VALEURS,
        cible_booleenne: { valeur: "fait_couple" },
      }).compile(),
    ).toThrow(/« fait_couple ».*booléen/);
  });
});
