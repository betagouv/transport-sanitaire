import { describe, expect, it } from "vitest";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import {
  TEXTE_MEDICAL,
  type TexteMedical,
} from "../../../../core/models/eligibilite/r3/rubriques/texte-medical.rubrique";
import { Fait } from "../../../../core/socle";
import type { ValeursDesCibles } from "../r2/traces-du-prescripteur";
import { donnees, PMT, type Reponses } from "./reponses-du-cerfa";

const SEANCE = "Ce déplacement concerne une séance de dialyse en centre";
const MINEUR =
  "Mineur nécessitant des soins prolongés en raison d’un handicap, d’une incapacité ou d’un accident";

describe("la mention bariatrique du texte médical", () => {
  it.each([
    ["niveau_1", "transport bariatrique de niveau 1"],
    ["niveau_2", "transport bariatrique de niveau 2"],
  ] as const)(
    "écrit la mention %s, une seule fois, en dernier",
    (niveau, mention) => {
      const cibles = { cible_ambulance_equipement_bariatrique: true };
      const faits = {
        fait_niveau_bariatrique_declare: Fait.valant<"niveau_1" | "niveau_2">(
          niveau,
          "test",
        ),
      };

      expect(texte(PMT, cibles, faits).elements_medicaux).toBe(
        `${SEANCE} ; ${mention}.`,
      );
      expect(
        texte(
          PMT,
          {
            cible_ambulance_equipement_bariatrique: true,
            cible_mineur_ald_non_exonerante_reconnue: true,
          },
          faits,
        ).elements_medicaux,
      ).toBe(`${SEANCE} ; ${MINEUR} ; ${mention}.`);
    },
  );

  it("n'écrit pas la mention sans niveau ou hors ambulance", () => {
    const cibles = { cible_ambulance_equipement_bariatrique: true };
    const faits = {
      fait_niveau_bariatrique_declare: Fait.valant<"niveau_1" | "niveau_2">(
        "niveau_1",
        "test",
      ),
    };

    expect(texte(PMT, cibles).elements_medicaux).toBe(`${SEANCE}.`);
    expect(
      texte(PMT, { cible_ambulance_equipement_bariatrique: false }, faits)
        .elements_medicaux,
    ).toBe(`${SEANCE}.`);
  });
});

function texte(
  reponses: Reponses,
  cibles: ValeursDesCibles = {},
  faits: Partial<Faits> = {},
): TexteMedical {
  const context = donnees(reponses, cibles, undefined, faits);
  return {
    elements_medicaux: TEXTE_MEDICAL.elements_medicaux.in(context),
  };
}
