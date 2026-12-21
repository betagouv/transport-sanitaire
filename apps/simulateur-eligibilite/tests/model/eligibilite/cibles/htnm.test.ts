import { describe, expect, it } from "vitest";
import {
  BRANCARD,
  LONGUE_DISTANCE,
  preconiser,
  SERIE,
  URGENCE,
} from "./faits-de-l-oracle";

describe("les cas HTNM de la recette d’intégration", () => {
  const base = { fait_htnm_hors_maternite: true } as const;

  it("un ancien signal sans couple laisse la décision en attente", () => {
    const rendu = preconiser(base);
    expect(rendu.cible_issue_id).toBeNull();
    expect(rendu.cible_htnm_couple_a_preciser).toBe(true);
  });

  it("un couple domicile ↔ HTNM suit le droit commun : PMT sans DAP", () => {
    const rendu = preconiser({
      ...BRANCARD,
      ...base,
      fait_htnm_couple_lieux: "domicile_hebergement",
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_PMT");
    expect(rendu.cible_support_id).toBe("S3138g");
  });

  it("un couple domicile ↔ HTNM avec motif de DAP donne la DAP", () => {
    const rendu = preconiser({
      ...SERIE,
      ...base,
      fait_htnm_couple_lieux: "domicile_hebergement",
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_DAP_SANS_URGENCE");
    expect(rendu.cible_support_id).toBe("S3139h");
  });

  it("un couple domicile ↔ HTNM avec urgence attestée donne la DAP urgente", () => {
    const rendu = preconiser({
      ...SERIE,
      ...base,
      ...URGENCE,
      fait_htnm_couple_lieux: "domicile_hebergement",
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_DAP_URGENCE_ATTESTEE");
    expect(rendu.cible_support_id).toBe("S3139h");
  });

  it("sans motif ouvrant droit, le seul hébergement ne donne aucune prescription", () => {
    const rendu = preconiser({
      ...base,
      fait_htnm_couple_lieux: "domicile_hebergement",
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_NON_ELIGIBLE");
    expect(rendu.cible_support_id).toBe("AUCUN");
  });

  it("un couple HTNM ↔ soins relève de l’établissement, sans DAP même à distance", () => {
    for (const faits of [
      { ...base, fait_htnm_couple_lieux: "hebergement_soins" },
      {
        ...LONGUE_DISTANCE,
        ...base,
        fait_htnm_couple_lieux: "hebergement_soins",
      },
    ]) {
      const rendu = preconiser(faits);
      expect(rendu.cible_issue_id).toBe("ISSUE_ETABLISSEMENT");
      expect(rendu.cible_support_id).toBe("AUCUN");
      expect(rendu.cible_financeur).toBe("ETABLISSEMENT");
      expect(rendu.cible_reason_code).toBe("HTNM_ETABLISSEMENT");
    }
  });

  it("un autre trajet reprend le droit commun", () => {
    const rendu = preconiser({
      ...BRANCARD,
      ...base,
      fait_htnm_couple_lieux: "autre",
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_PMT");
  });

  it("un autre trajet garde son motif de caisse réel", () => {
    const rendu = preconiser({
      ...BRANCARD,
      ...base,
      fait_htnm_couple_lieux: "autre",
      fait_motif_pension: true,
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_CAISSE");
    expect(rendu.cible_reason_code).toBe(
      "PENSION_MILITAIRE_ACCORD_CIRCUIT_A_QUALIFIER",
    );
  });

  it("une exclusion indépendante tranche sans demander le couple", () => {
    const rendu = preconiser({
      ...base,
      fait_exclusion_transport_prouvee: true,
    });
    expect(rendu.cible_issue_id).toBe("ISSUE_NON_ELIGIBLE");
    expect(rendu.cible_htnm_couple_a_preciser).toBe(false);
  });
});
