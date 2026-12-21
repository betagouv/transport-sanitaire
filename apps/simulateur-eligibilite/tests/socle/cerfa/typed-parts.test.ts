import { describe, expect, it } from "vitest";
import type { TypedText } from "../../../front/socle/cerfa/cerfa.types";
import { TypedParts } from "../../../front/socle/cerfa/typed-parts.vo";

const TYPED: TypedText = {
  title: "Titre",
  hint: "Aide",
  parts: [
    { name: "nom", label: "Nom", missing: "Le nom manque." },
    { name: "prenom", label: "Prénom", missing: "Le prénom manque." },
    { name: "usage", label: "Usage (facultatif)" },
  ],
  writtenAs: ["nom", "usage", "prenom"],
};

describe("les parties d'un texte tapé", () => {
  it("compose le nom, le nom d'usage s'il est renseigné, puis le prénom, avec une seule espace", () => {
    const parts = TypedParts.of(TYPED, {
      nom: "  Le Goff  ",
      prenom: " Anne-Claire ",
      usage: "Martin",
    });

    expect(parts.text()).toBe("Le Goff Martin Anne-Claire");
    expect(parts.blocked).toBe(false);
  });

  it("omet le nom d'usage vide ou fait d'espaces, sans espace doublée", () => {
    const parts = TypedParts.of(TYPED, {
      nom: "Le Goff",
      prenom: "Anne-Claire",
      usage: "   ",
    });

    expect(parts.text()).toBe("Le Goff Anne-Claire");
    expect(parts.blocked).toBe(false);
    expect(parts.errorOf("usage")).toBeUndefined();
  });

  it("compte une partie faite d'espaces comme vide, et porte le message de sa partie obligatoire", () => {
    const parts = TypedParts.of(TYPED, {
      nom: "   ",
      prenom: "Anne-Claire",
      usage: "",
    });

    expect(parts.blocked).toBe(true);
    expect(parts.errorOf("nom")).toBe("Le nom manque.");
    expect(parts.errorOf("prenom")).toBeUndefined();
    expect(parts.text()).toBe("Anne-Claire");
  });

  it("garde casse, accents, apostrophes et espaces internes", () => {
    const parts = TypedParts.of(TYPED, {
      nom: "  L'Abbé de la Tour  ",
      prenom: "Éléonore-Marie",
      usage: "d’Origny",
    });

    expect(parts.text()).toBe("L'Abbé de la Tour d’Origny Éléonore-Marie");
  });
});
