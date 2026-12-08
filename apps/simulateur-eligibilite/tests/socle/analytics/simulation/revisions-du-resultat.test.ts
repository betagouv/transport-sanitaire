// Ce que le parcours d'une simulation garde des révisions de son premier
// résultat : l'ouverture de r1, sa chute quand les réponses changent, et la
// révision que porte l'entrée dans le complément.

import { describe, expect, it } from "vitest";
import type { OpenedPage } from "../../../../front/socle/analytics/questionnaire/page-view.entity";
import { Journey } from "../../../../front/socle/analytics/simulation/journey.entity";
import { PROVENANCE } from "../envoi/journal-de-test";

// Une page de P2 qui n'est ni la première ni la dernière de la phase.
const pageDeP2 = (id: string, questions: string[]): OpenedPage => ({
  id,
  part: "P2",
  first: false,
  last: false,
  questions,
});

const types = (envoyes: { type: string }[]) => envoyes.map(({ type }) => type);

// Le dernier R2 d'un parcours : ce qu'il affiche, et ses codes.
const unR2 = {
  canComplete: true,
  codes: {
    issue: "ISSUE_PMT",
    mode: null,
    transportComposition: "unknown",
    reasonCodes: [],
    support: "S3138g",
  },
} as const;

// La dernière page de P2 validée, ses réponses changées ou non.
function valider(journey: Journey, changed: boolean) {
  journey.openAPage(pageDeP2("P2/prestation", ["Q2.1"]));
  return journey.validate({
    questions: ["Q2.1"],
    nextPart: null,
    changed,
  });
}

describe("les révisions du premier résultat", () => {
  it("un R2 affiché ouvre la révision r1, avec ses codes connus seulement", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });

    const [affiche] = journey.displayResult(unR2);

    expect(affiche).toMatchObject({
      type: "result_displayed",
      screen: "R2",
      revision: "r1",
      can_complete: true,
      issue: "ISSUE_PMT",
      support: "S3138g",
      reason_codes: [],
      transport_composition: "unknown",
    });
    expect(affiche).not.toHaveProperty("mode");
  });

  it("un R2 part avec la composition du transport et son mode terrestre", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    const mixte = {
      ...unR2,
      codes: { ...unR2.codes, transportComposition: "mixed", mode: "TAP" },
    } as const;

    const [affiche] = journey.displayResult(mixte);

    expect(affiche).toMatchObject({
      transport_composition: "mixed",
      mode: "TAP",
    });
  });

  it("un R2 réaffiché sans modification garde sa révision, et ne repart pas", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.displayResult(unR2);

    const revalidation = valider(journey, false);

    expect(types(revalidation)).not.toContain("result_invalidated");
    expect(journey.displayResult(unR2)).toEqual([]);
  });

  it("une modification de P2 fait tomber la révision, et le R2 suivant ouvre r2", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.displayResult(unR2);

    const modification = valider(journey, true);
    const [suivant] = journey.displayResult(unR2);

    expect(modification).toContainEqual(
      expect.objectContaining({
        type: "result_invalidated",
        screen: "P2",
        revision: "r1",
      }),
    );
    expect(suivant?.revision).toBe("r2");
  });

  it("sans R2 affiché, une modification ne fait rien tomber", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });

    expect(types(valider(journey, true))).not.toContain("result_invalidated");
  });

  it("l'entrée en P3 porte la révision courante", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.displayResult(unR2);

    const [entree] = journey.openAPage({
      id: "P3/lieux",
      part: "P3",
      first: true,
      last: false,
      questions: ["Q3.1"],
    });

    expect(entree).toMatchObject({
      type: "phase_entered",
      screen: "P3",
      revision: "r1",
    });
  });

  it("une page de P3 qui change les réponses ne touche pas au R2", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.displayResult(unR2);
    journey.openAPage({
      id: "P3/lieux",
      part: "P3",
      first: true,
      last: true,
      questions: ["Q3.1"],
    });

    const validation = journey.validate({
      questions: ["Q3.1"],
      nextPart: null,
      changed: true,
    });

    expect(types(validation)).not.toContain("result_invalidated");
  });
});
