import { describe, expect, it } from "vitest";
import { TexteOrientee } from "../../../../../core/models/eligibilite/r2/orientee/texte.service";
import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import { trace } from "../traces-du-prescripteur";

const catalogue = await R2.catalogue();

describe("le trajet HTNM interne à l’établissement", () => {
  it("dit le titre et l’introduction du scénario htnm-etablissement, sans pourquoi", () => {
    const texte = TexteOrientee.page(
      catalogue,
      "ISSUE_ETABLISSEMENT",
      trace({ cible_reason_code: "HTNM_ETABLISSEMENT" }),
    );
    expect(texte).toEqual({
      motifs: [{ id: "htnm-etablissement" }],
      titre: "Ce transport relève de la prise en charge de l’établissement",
      introduction:
        "L’établissement de santé organise et finance ce trajet entre l’hébergement temporaire non médicalisé et le lieu des soins. Aucun formulaire Assurance Maladie n’est à compléter.",
      questions: [],
      actions: [],
    });
  });

  it("garde l’introduction quand l’issue masque d’ordinaire son introduction", () => {
    const texte = TexteOrientee.page(
      catalogue,
      "ISSUE_ETABLISSEMENT",
      trace({ cible_reason_code: "HTNM_ETABLISSEMENT" }),
    );
    const reduit = TexteOrientee.reduitAuxSectionsMontrees(
      texte,
      catalogue.issues.ISSUE_ETABLISSEMENT,
    );
    expect(reduit.introduction).toBe(texte.introduction);
  });
});
