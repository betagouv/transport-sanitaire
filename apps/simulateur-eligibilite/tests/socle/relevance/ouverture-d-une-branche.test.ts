import { describe, expect, it } from "vitest";
import { PublicodesGraphCompiler } from "../../../core/socle/decision-engine/publicodes-graph-compiler.adapter";
import { RelevanceGraph } from "../../../core/socle/relevance/relevance-graph.vo";

const DONNEES = new PublicodesGraphCompiler({
  fait_beau: { titre: "Il fait beau" },
  cible_issue: {
    variations: [
      { si: "fait_beau", alors: "'POSITIVE'" },
      { sinon: "'NEGATIVE'" },
    ],
  },
}).compile();

describe("l'ouverture d'une branche", () => {
  const graph = new RelevanceGraph(DONNEES);
  const rang = graph.faits.indexOf("fait_beau");
  const restreint = graph.restrictedTo(new Map([[rang, true]]));

  it("ne s'ouvre que quand la cible vaut l'une de ses valeurs", () => {
    expect(
      restreint.opens({ cible: "cible_issue", values: ["POSITIVE"] }),
    ).toBe(true);
    expect(
      restreint.opens({ cible: "cible_issue", values: ["NEGATIVE"] }),
    ).toBe(false);
  });
});
