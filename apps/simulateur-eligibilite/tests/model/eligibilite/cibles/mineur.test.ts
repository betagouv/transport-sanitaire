import { describe, expect, it } from "vitest";
import {
  ALD,
  ALD_NON_EXONERANTE,
  type Changements,
  HOSPITALISATION,
  LONGUE_DISTANCE,
  preconiser,
  SERIE,
} from "./faits-de-l-oracle";

const MINEUR: Changements = { fait_mineur_soins_prolonges_reconnus: true };
const SANS_MINEUR: Changements = {
  fait_mineur_soins_prolonges_reconnus: undefined,
  fait_mineur_soins_prolonges_a_verifier: undefined,
};
const VERIFIE: Changements = {
  fait_mineur_soins_prolonges_reconnus: undefined,
  fait_mineur_soins_prolonges_a_verifier: true,
};
const ADULTE: Changements = {
  fait_mineur_soins_prolonges_reconnus: false,
};

const casesDe = (faits: Changements) => {
  const rendu = preconiser(faits);
  return {
    ald: rendu.cible_ald_juridiquement_qualifiante_3_ou_4_degres,
    mineur: rendu.cible_mineur_ald_non_exonerante_reconnue,
  };
};

const issuesDe = (faits: Changements) => {
  const rendu = preconiser(faits);
  return [rendu.cible_issue_id, rendu.cible_support_id];
};

describe("le mineur en soins continus", () => {
  it("donne une PMT sans aucune ALD", () => {
    const rendu = preconiser({ ...ALD, fait_ald_liee: false, ...MINEUR });
    expect(rendu.cible_issue_id).toBe("ISSUE_PMT");
    expect(rendu.cible_mineur_soins_prolonges).toBe(true);
    expect(casesDe({ ...ALD, fait_ald_liee: false, ...MINEUR })).toEqual({
      ald: false,
      mineur: true,
    });
  });

  it("avec une ALD qui n'exonère pas, coche la case du mineur", () => {
    const faits = { ...ALD_NON_EXONERANTE, ...MINEUR };
    expect(preconiser(faits).cible_issue_id).toBe("ISSUE_PMT");
    expect(casesDe(faits)).toEqual({ ald: false, mineur: true });
  });

  it("avec une ALD à 100 %, coche la case de l'ALD seule", () => {
    const faits = { ...ALD, ...MINEUR };
    expect(preconiser(faits).cible_issue_id).toBe("ISSUE_PMT");
    expect(casesDe(faits)).toEqual({ ald: true, mineur: false });
  });

  it("en série, donne une DAP sans motif d'avion ni de bateau", () => {
    const rendu = preconiser({
      ...SERIE,
      fait_ald_liee: true,
      fait_ald_exonerante_3_ou_4: false,
      ...MINEUR,
    });
    expect(rendu.cible_support_id).toBe("S3139h");
    expect(rendu.cible_mineur_ald_non_exonerante_reconnue).toBe(true);
    expect(rendu.cible_dap_motif_avion_bateau).toBe(false);
  });
});

describe("les six cas du lot 8, en faits", () => {
  it.each([
    [
      "ALD non exonérante et série",
      { ...SERIE, ...ALD_NON_EXONERANTE, ...ADULTE },
      "ISSUE_DAP_SANS_URGENCE",
      "S3139h",
    ],
    [
      "ALD non exonérante seule",
      { ...ALD_NON_EXONERANTE, ...ADULTE },
      "ISSUE_NON_ELIGIBLE",
      "AUCUN",
    ],
    [
      "ALD exonérante qualifiante et série",
      { ...SERIE, ...ALD },
      "ISSUE_PMT",
      "S3138g",
    ],
    [
      "ALD exonérante et 180 km",
      { ...LONGUE_DISTANCE, ...ALD },
      "ISSUE_DAP_SANS_URGENCE",
      "S3139h",
    ],
    [
      "mineur reconnu et série, arbitrage réservé",
      { ...SERIE, ...MINEUR },
      "ISSUE_DAP_SANS_URGENCE",
      "S3139h",
    ],
    [
      "50 km exactement",
      { ...SERIE, fait_distance_plus_50: false },
      "ISSUE_NON_ELIGIBLE",
      "AUCUN",
    ],
  ] as const)("%s", (_cas, faits, issue, support) => {
    expect(issuesDe(faits as Changements)).toEqual([issue, support]);
  });
});

describe("le mineur signalé, que personne ne peut vérifier", () => {
  it("renvoie vers la caisse, motivé", () => {
    const rendu = preconiser({ ...ALD, fait_ald_liee: false, ...VERIFIE });
    expect(rendu.cible_issue_id).toBe("ISSUE_CAISSE");
    expect(rendu.cible_reason_code).toBe(
      "MINEUR_RECONNAISSANCE_NON_VERIFIABLE",
    );
    expect(rendu.cible_support_id).toBe("AUCUN");
  });

  it("n'empêche pas l'ambulance, qui suffit seule", () => {
    expect(
      preconiser({ fait_critere_brancard: true, ...VERIFIE }).cible_issue_id,
    ).toBe("ISSUE_PMT");
  });
});

describe("Q2.2.4, les trois valeurs de la reconnaissance en faits", () => {
  it.each([
    [
      "Q2.2.4 / oui",
      { ...MINEUR, fait_mineur_soins_prolonges_a_verifier: false },
      "ISSUE_PMT",
      "S3138g",
    ],
    [
      "Q2.2.4 / non",
      {
        fait_mineur_soins_prolonges_reconnus: false,
        fait_mineur_soins_prolonges_a_verifier: false,
      },
      "ISSUE_NON_ELIGIBLE",
      "AUCUN",
    ],
    ["Q2.2.4 / inconnu", VERIFIE, "ISSUE_CAISSE", "AUCUN"],
  ] as const)("%s", (_cas, faits, issue, support) => {
    expect(issuesDe(faits)).toEqual([issue, support]);
  });
});

describe("HOSPITALISATION, hémodialyse seule avec les trois valeurs de la reconnaissance", () => {
  it.each([
    [
      "HOSPITALISATION / oui",
      {
        fait_mineur_soins_prolonges_reconnus: true,
        fait_mineur_soins_prolonges_a_verifier: false,
      },
      true,
    ],
    [
      "HOSPITALISATION / non",
      {
        fait_mineur_soins_prolonges_reconnus: false,
        fait_mineur_soins_prolonges_a_verifier: false,
      },
      false,
    ],
    [
      "HOSPITALISATION / à vérifier",
      {
        fait_mineur_soins_prolonges_reconnus: undefined,
        fait_mineur_soins_prolonges_a_verifier: true,
      },
      undefined,
    ],
  ] as const)("%s", (_cas, reconnaissance, mention) => {
    const rendu = preconiser({ ...HOSPITALISATION, ...reconnaissance });

    expect(rendu.cible_issue_id).toBe("ISSUE_PMT");
    expect(rendu.cible_support_id).toBe("S3138g");
    expect(rendu.cible_mineur_ald_non_exonerante_reconnue).toBe(mention);
  });
});

describe("Autre motif suffisant, en faits", () => {
  it.each([
    [
      "Autre motif suffisant / hospitalisation",
      { ...HOSPITALISATION, ...SANS_MINEUR },
      "ISSUE_PMT",
    ],
    [
      "Autre motif suffisant / série",
      { ...SERIE, ...SANS_MINEUR },
      "ISSUE_DAP_SANS_URGENCE",
    ],
    [
      "Autre motif suffisant / exclusion",
      {
        fait_exclusion_transport_prouvee: true,
        ...SANS_MINEUR,
      },
      "ISSUE_NON_ELIGIBLE",
    ],
  ] as const)("%s : la question n'a plus lieu d'être", (_cas, faits, issue) => {
    expect(preconiser(faits).cible_issue_id).toBe(issue);
    expect(
      preconiser(faits).cible_reconnaissance_mineur_inconnue_decisive,
    ).toBe(false);
  });
});

describe("P1 sans déficience, et ancien avis", () => {
  it("P1 sans déficience, mineur et signalement seuls insuffisants", () => {
    const faits: Changements = {
      fait_autonomie_professionnel: false,
      fait_critere_tap: false,
      fait_mineur_soins_prolonges_reconnus: false,
      fait_mineur_soins_prolonges_a_verifier: false,
    };
    expect(issuesDe(faits)).toEqual(["ISSUE_NON_ELIGIBLE", "AUCUN"]);
  });

  it("Ancien avis vérifié et conservé dans son contexte", () => {
    expect(
      issuesDe({ ...MINEUR, fait_mineur_soins_prolonges_a_verifier: false }),
    ).toEqual(["ISSUE_PMT", "S3138g"]);
  });
});

describe("Adulte, la série et l'ALD non exonérante", () => {
  it("met la reconnaissance du mineur à faux pour ne pas passer par la caisse du mineur", () => {
    expect(
      preconiser({ ...ALD_NON_EXONERANTE, ...ADULTE }).cible_issue_id,
    ).toBe("ISSUE_NON_ELIGIBLE");
    expect(
      preconiser({
        ...ALD_NON_EXONERANTE,
        fait_mineur_soins_prolonges_reconnus: undefined,
      }).cible_issue_id,
      "Ancienne trace : la reconnaissance laissée absente renvoie à la caisse du mineur.",
    ).toBe("ISSUE_CAISSE");
  });
});
