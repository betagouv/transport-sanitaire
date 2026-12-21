import { describe, expect, it } from "vitest";
import { DecisionDiagram } from "../../../core/socle/decision-engine/decision-graph/decision-diagram.service";
import {
  DecisionGraph,
  type FaitValue,
} from "../../../core/socle/decision-engine/decision-graph/decision-graph.vo";
import { PublicodesGraphCompiler } from "../../../core/socle/decision-engine/publicodes-graph-compiler.adapter";

const DONNEES = new PublicodesGraphCompiler({
  fait_pluie: { titre: "Il pleut" },
  fait_vent: { titre: "Il vente" },
  fait_froid: { titre: "Il fait froid" },
  cible_tempete: { "toutes ces conditions": ["fait_pluie", "fait_vent"] },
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
}).compile();
const [PLUIE, VENT, FROID] = ["fait_pluie", "fait_vent", "fait_froid"].map(
  (nom) => DONNEES.faits.indexOf(nom),
) as [number, number, number];
const REPONSES: readonly FaitValue[] = [true, false, undefined];

describe("le graphe restreint", () => {
  it("garde les numéros des nœuds du graphe", () => {
    expect(DecisionDiagram.of(DONNEES).nodes).toEqual(DONNEES.nodes);
  });

  it("vaut ce que vaut le graphe entier, pour chaque fait fixé", () => {
    const diagramme = DecisionDiagram.of(DONNEES);
    const entier = new DecisionGraph(DONNEES);
    for (const pluie of REPONSES) {
      const id = diagramme.restrict(
        DONNEES.rules.cible_sortie as number,
        new Map([[PLUIE, pluie]]),
      );
      const restreint = graphe(diagramme, id);
      for (const vent of REPONSES) {
        for (const froid of REPONSES) {
          const faits = {
            fait_pluie: pluie,
            fait_vent: vent,
            fait_froid: froid,
          };
          expect(restreint.valueOf("racine", faits)).toEqual(
            entier.valueOf("cible_sortie", faits),
          );
        }
      }
    }
  });

  it("ne teste plus les faits fixés, ni ceux dont il ne dépend plus", () => {
    const diagramme = DecisionDiagram.of(DONNEES);
    const sortie = DONNEES.rules.cible_sortie as number;
    expect(diagramme.testedFaits(sortie)).toEqual(
      new Set([PLUIE, VENT, FROID]),
    );
    const sansFroid = diagramme.restrict(sortie, new Map([[FROID, false]]));
    expect(diagramme.testedFaits(sansFroid)).toEqual(new Set());
    const sansPluie = diagramme.restrict(sortie, new Map([[PLUIE, false]]));
    expect(diagramme.testedFaits(sansPluie)).toEqual(new Set([VENT, FROID]));
  });

  it("restreint un fait à valeurs à une de ses valeurs", () => {
    const regles = {
      fait_couple: { titre: "Couple" },
      cible_interne: { valeur: "fait_couple = 'hebergement_soins'" },
      cible_autre: { valeur: "fait_couple = 'autre'" },
      cible_domicile: { valeur: "fait_couple != 'domicile_hebergement'" },
    };
    const donnees = new PublicodesGraphCompiler(regles).compile();
    const diagramme = DecisionDiagram.of(donnees);
    const couple = donnees.faits.indexOf("fait_couple");
    const interne = donnees.rules.cible_interne as number;
    const sansCouple = diagramme.restrict(interne, new Map());
    expect(diagramme.testedFaits(sansCouple)).toEqual(new Set([couple]));
    const soins = diagramme.restrict(
      interne,
      new Map([[couple, "hebergement_soins"]]),
    );
    expect(diagramme.testedFaits(soins)).toEqual(new Set());
    expect(graphe(diagramme, soins).valueOf("racine", {})).toBe(true);
    const autre = diagramme.restrict(interne, new Map([[couple, "autre"]]));
    expect(graphe(diagramme, autre).valueOf("racine", {})).toBe(false);
  });
});

function graphe(diagramme: DecisionDiagram, racine: number): DecisionGraph {
  return new DecisionGraph({
    faits: DONNEES.faits,
    rules: { racine },
    nodes: diagramme.nodes,
  });
}
