import { describe, expect, it } from "vitest";
import { StrictVerdict } from "../../../front/socle/cerfa/strict-verdict.vo";

const TIENT = { fits: true, maximum: 12 };
const DEBORDE = { fits: false, maximum: 3 };

describe("le verdict d'un texte strict", () => {
  it("valide un texte vide quand aucun message de saisie n'est prévu", () => {
    expect(StrictVerdict.of({ label: "Note" }, "", TIENT).valid).toBe(true);
  });

  it("nomme le champ dans son message quand aucun message de débordement n'est prévu", () => {
    expect(
      StrictVerdict.of({ label: "Note" }, "trop long", DEBORDE).message,
    ).toBe(
      "Raccourcissez le texte présent dans 'Note' pour pouvoir imprimer ou télécharger le document.",
    );
  });
});
