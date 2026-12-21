import { describe, expect, it } from "vitest";
import { TextEdits } from "../../../core/socle/simulation";

describe("un texte composé de parties saisies", () => {
  const parts = { naissance: "Le Goff", prenom: "Anne-Claire", usage: "" };

  it("range les parties et accepte le texte composé", () => {
    const edits = TextEdits.none().type(
      "identite",
      parts,
      "Le Goff Anne-Claire",
    );

    expect(edits.accepted).toEqual({ identite: "Le Goff Anne-Claire" });
    expect(edits.drafts).toEqual({});
    expect(edits.partsOf("identite")).toEqual(parts);
    expect(edits.basisOf("identite")).toBe("Le Goff Anne-Claire");
  });

  it("remplace les parties et le texte accepté à la correction", () => {
    const edited = TextEdits.none()
      .type("identite", parts, "Le Goff Anne-Claire")
      .type(
        "identite",
        { ...parts, usage: "Martin" },
        "Le Goff Martin Anne-Claire",
      );

    expect(edited.accepted).toEqual({
      identite: "Le Goff Martin Anne-Claire",
    });
    expect(edited.partsOf("identite")).toEqual({
      ...parts,
      usage: "Martin",
    });
    expect(edited.basisOf("identite")).toBe("Le Goff Martin Anne-Claire");
  });

  it("nomme l'absence de parties d'une entrée qui n'en porte pas", () => {
    const edits = TextEdits.none()
      .draft("motif", "Bilan")
      .accept("motif", "Bilan composé");

    expect(edits.partsOf("motif")).toBeUndefined();
  });
});
