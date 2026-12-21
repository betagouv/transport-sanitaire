import { describe, expect, it } from "vitest";
import { Reads } from "../../../core/socle/questionnaire-engine";

describe("ce qu'une valeur lit", () => {
  it("se compose, chaque chose une fois", () => {
    const lu = Reads.union(
      Reads.ofQuestion("boisson"),
      Reads.ofFait("chaude"),
      Reads.ofQuestion("boisson").with(Reads.ofCible("cible_sucre")),
    );
    expect(lu).toEqual({
      questions: ["boisson"],
      wholeQuestions: ["boisson"],
      options: [],
      faits: ["chaude"],
      cibles: ["cible_sucre"],
    });
  });

  it("retient l'option lue, à côté de la question entière", () => {
    const lu = Reads.union(
      Reads.ofPossibleAnswer("boisson", "the"),
      Reads.ofPossibleAnswer("boisson", "the"),
      Reads.ofPossibleAnswer("boisson", "cafe"),
      Reads.ofQuestion("boisson"),
    );
    expect(lu).toEqual({
      questions: ["boisson"],
      wholeQuestions: ["boisson"],
      options: [
        { question: "boisson", possibleAnswer: "the" },
        { question: "boisson", possibleAnswer: "cafe" },
      ],
      faits: [],
      cibles: [],
    });
  });

  it("ne lit rien d'elle-même", () => {
    expect(Reads.union()).toEqual(Reads.none());
    expect(Reads.none()).toEqual({
      questions: [],
      wholeQuestions: [],
      options: [],
      faits: [],
      cibles: [],
    });
  });

  it("garde à part ce qu'une branche lit, jusqu'à l'aplatir", () => {
    const fiche = Reads.ofPossibleAnswer("taille", "grand");
    const lu = Reads.onBranch("cible_issue", ["POSITIVE"], fiche);
    expect(lu.questions).toEqual([]);
    expect(lu.cibles).toEqual(["cible_issue"]);
    expect(lu.branches).toEqual([
      { cible: "cible_issue", values: ["POSITIVE"], reads: fiche },
    ]);
    expect(lu.withoutBranches().branches).toEqual([]);
    expect(lu.flattened()).toEqual({
      questions: ["taille"],
      wholeQuestions: [],
      options: [{ question: "taille", possibleAnswer: "grand" }],
      faits: [],
      cibles: ["cible_issue"],
    });
    expect(lu.flattened().branches).toEqual([]);
  });

  it("ne change pas", () => {
    expect(Object.isFrozen(Reads.ofQuestion("boisson"))).toBe(true);
  });
});
