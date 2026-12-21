import { describe, expect, it } from "vitest";
import type { Faits } from "../../../../core/models/eligibilite/faits/noms.constants";
import {
  TEXTE_MEDICAL,
  type TexteMedical,
} from "../../../../core/models/eligibilite/r3/rubriques/texte-medical.rubrique";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { Fait } from "../../../../core/socle";
import {
  ENTREE,
  MATERNITE_ETABLIE,
  MATERNITE_PAR_Q221,
} from "../p2/reponses-de-la-branche";
import type { ValeursDesCibles } from "../r2/traces-du-prescripteur";
import {
  DAP,
  donnees,
  EHPAD,
  EXAMEN_DE_MATERNITE,
  HEBERGEMENT_DE_MATERNITE,
  HTNM_HORS_DISPOSITIF,
  lieuHtnm,
  PMT,
  Q38,
  type Reponses,
} from "./reponses-du-cerfa";

const SEANCE = "Ce déplacement concerne une séance de dialyse en centre";
const MINEUR =
  "Mineur nécessitant des soins prolongés en raison d’un handicap, d’une incapacité ou d’un accident";

const HEBERGEMENT_DISTINCT: Reponses = {
  ...HEBERGEMENT_DE_MATERNITE,
  ...Q38,
  "Q3.8.hebergement.nom": "Maison des familles",
  "Q3.8.hebergement.adresse": {
    street: "1 place Bellecour",
    postalCode: "69002",
    city: "Lyon",
  },
};

describe("le texte médical", () => {
  it("donne le soin, et finit par un point", () => {
    expect(texte(PMT)).toEqual({ elements_medicaux: `${SEANCE}.` });
  });

  it("ne donne rien quand aucun segment n'est établi", () => {
    expect(texte({})).toEqual({ elements_medicaux: undefined });
  });
});

describe("le soin", () => {
  it("reprend le libellé de Q2.1, sans la définition d'un sigle", () => {
    expect(texte(ENTREE).elements_medicaux).toBe(
      "Entrée ou sortie d’hospitalisation, ou admission en HAD.",
    );
  });

  it("d'un autre motif, qui ne dit aucun soin, est la nature saisie en Q3.4, telle quelle (05 § 4)", () => {
    const reponses: Reponses = {
      ...avecLaP3DeLaPmt("finalite-longue-distance-oui"),
      "Q3.3.categorie": "2_STRUCTURE_DE_SOINS",
      "Q3.4.nature": " Bilan à l’IRM (Imagerie par Résonance Magnétique). ",
      "Q3.4.distance": "Centre expert",
    };

    expect(texte(reponses).elements_medicaux).toBe(
      "Bilan à l’IRM (Imagerie par Résonance Magnétique) ; lieu de soins éloigné : Centre expert.",
    );
  });
});

describe("l'autonomie et le mode", () => {
  it("n'écrivent ni les critères de Q1.2, ni le proche de Q1.1", () => {
    const reponses: Reponses = {
      ...PMT,
      "Q1.1": "2_AVEC_UN_PROCHE",
      "Q1.2": ["8_BRANCARDAGE", "1_PAS_AUTONOME", "7_ALLONGE"],
    };

    expect(texte(reponses).elements_medicaux).toBe(`${SEANCE}.`);
  });

  it("n'écrit pas l'équipement bariatrique", () => {
    const cibles = { cible_ambulance_equipement_bariatrique: true };

    expect(texte(PMT, cibles).elements_medicaux).toBe(`${SEANCE}.`);
  });
});

describe("les compléments", () => {
  it("suivent l'ordre de COMPLETION_DOCUMENTS, la mention du mineur telle quelle", () => {
    const cibles: ValeursDesCibles = {
      cible_situation_at_mp: true,
      cible_dap_motif_camsp_cmpp: true,
      cible_mineur_ald_non_exonerante_reconnue: true,
      cible_issue_id: "ISSUE_DAP_ETRANGER_A_EXAMINER",
    };

    expect(texte(PMT, cibles).elements_medicaux).toBe(
      [
        SEANCE,
        "soins dans le cadre d’un parcours CAMSP ou CMPP",
        `${MINEUR}.`,
      ].join(" ; "),
    );
  });

  it("commencent par une majuscule quand ils ouvrent le texte", () => {
    const cibles = { cible_dap_motif_camsp_cmpp: true };

    expect(texte({}, cibles).elements_medicaux).toBe(
      "Soins dans le cadre d’un parcours CAMSP ou CMPP.",
    );
  });

  it("d'une demande d'examen à l'étranger en AT/MP, gardent le soin et la justification", () => {
    const cibles: ValeursDesCibles = {
      cible_situation_at_mp: true,
      cible_issue_id: "ISSUE_DAP_ETRANGER_A_EXAMINER",
    };
    const reponses = { ...dap(), "Q3.4.distance": "Test fictif." };

    expect(texte(reponses, cibles).elements_medicaux).toBe(
      `${SEANCE} ; lieu de soins éloigné : Test fictif.`,
    );
  });

  it("justifient la distance par la saisie du prescripteur, telle quelle", () => {
    const reponses = {
      ...dap(),
      "Q3.4.distance":
        "Seul le CHU (centre hospitalier universitaire) de Lyon. ",
    };

    expect(texte(reponses).elements_medicaux).toMatch(
      / ; lieu de soins éloigné : Seul le CHU \(centre hospitalier universitaire\) de Lyon(?: ; [^;]*)?\.$/,
    );
  });

  it("n'impriment pas la distance sans sa justification", () => {
    expect(texte(dap()).elements_medicaux).not.toMatch(/éloigné|\[/);
  });

  it("disent l'examen de l'Engagement maternité coché en Q2.2.1", () => {
    expect(texte(MATERNITE_ETABLIE).elements_medicaux).toBe(
      "Engagement maternité : examen prénatal obligatoire du 8e ou 9e mois.",
    );
  });

  it("disent l'hébergement de l'Engagement maternité, sans sens quand il n'est ni le départ ni l'arrivée", () => {
    const reponses: Reponses = {
      ...MATERNITE_PAR_Q221,
      "Q2.14.eloignement": ["1_PLUS_DE_QUARANTE_CINQ_MINUTES"],
      "Q2.14.motif": ["2_HEBERGEMENT_ENGAGEMENT"],
    };

    expect(texte(reponses).elements_medicaux).toMatch(
      / ; engagement maternité : trajet lié à un HTNM\.$/,
    );
  });

  it.each([
    ["la PMT", PMT],
    ["la DAP", DAP],
  ] as const)("trois séances, une fois chacune sur %s", (_, rep) => {
    const lu =
      texte({
        ...rep,
        "Q1.3": ["3_CHIMIOTHERAPIE", "4_RADIOTHERAPIE", "5_DIALYSE"],
        "Q1.3.a": "1_OUI",
        "Q2.1.f": "1_OUI",
      }).elements_medicaux ?? "";
    const lues =
      lu.match(
        /séance de (chimiothérapie|radiothérapie|dialyse en centre)/gi,
      ) ?? [];
    expect(new Set(lues.map((s) => s.toLowerCase())).size).toBe(3);
    expect(lues).toHaveLength(3);
  });

  it("reportent la maternité et son niveau après le motif (Q3.8)", () => {
    expect(texte({ ...EXAMEN_DE_MATERNITE, ...Q38 }).elements_medicaux).toMatch(
      /^Engagement maternité : examen prénatal obligatoire du 8e ou 9e mois ; maternité : Maternité du Parc — 12 avenue Berthelot, 69007 Lyon ; niveau de maternité requis : type IIA\.$/,
    );
  });

  it("reportent l'hébergement du dispositif qui n'est pas un lieu du trajet", () => {
    expect(texte(HEBERGEMENT_DISTINCT).elements_medicaux).toMatch(
      / ; niveau de maternité requis : type IIA ; hébergement temporaire non médicalisé : Maison des familles — 1 place Bellecour, 69002 Lyon\.$/,
    );
  });

  it("gardent deux noms à la même adresse (TS1018-04)", () => {
    const reponses: Reponses = {
      ...HEBERGEMENT_DISTINCT,
      "Q3.8.hebergement.adresse": EHPAD,
    };

    expect(texte(reponses).elements_medicaux).toMatch(
      /maternité : Maternité du Parc — 12 avenue Berthelot, 69007 Lyon ; .*hébergement temporaire non médicalisé : Maison des familles — 12 avenue Berthelot, 69007 Lyon\.$/,
    );
  });

  it("gardent l'hébergement de Q3.8 quand l'adresse de l'arrivée change", () => {
    const reponses: Reponses = {
      ...HEBERGEMENT_DISTINCT,
      "Q3.3.adresse": EHPAD,
    };

    expect(texte(reponses).elements_medicaux).toMatch(
      /hébergement temporaire non médicalisé : Maison des familles — 1 place Bellecour, 69002 Lyon\.$/,
    );
  });

  it("taisent l'hébergement de Q3.8 quand l'arrivée devient un hébergement non médicalisé", () => {
    const reponses: Reponses = {
      ...HEBERGEMENT_DISTINCT,
      "Q3.3.categorie": "3_AUTRE_LIEU",
      "Q3.3.nature": "1_HTNM",
      "Q3.3.nom": "Maison des familles",
    };

    expect(texte(reponses).elements_medicaux).not.toMatch(/Bellecour/);
  });

  it("taisent la maternité hors Engagement maternité, même avec une réponse restée", () => {
    expect(texte({ ...PMT, ...Q38 }).elements_medicaux).not.toMatch(
      /maternité/,
    );
  });

  it("disent l'HTNM hors Engagement maternité", () => {
    const faits = { fait_htnm_hors_maternite: Fait.oui("test") };

    expect(texte({}, {}, faits).elements_medicaux).toBe(
      "Trajet lié à un HTNM.",
    );
  });

  it.each([
    [lieuHtnm("Q3.3"), {}, "engagement maternité : trajet vers un HTNM"],
    [lieuHtnm("Q3.2"), {}, "engagement maternité : trajet depuis un HTNM"],
    [{ ...HTNM_HORS_DISPOSITIF, "Q3.1.2": "1_ALLER" }, UNE_PMT, "vers un HTNM"],
    [
      { ...HTNM_HORS_DISPOSITIF, "Q3.1.2": "2_RETOUR" },
      UNE_PMT,
      "depuis un HTNM",
    ],
  ] as const)("disent le sens du trajet (%#)", (reponses, cibles, attendu) => {
    const { elements_medicaux } = texte(reponses as Reponses, cibles);

    expect(elements_medicaux).toMatch(new RegExp(` ; ${attendu}\\.$`));
  });
});

describe("le texte médical de chaque seed qui ouvre la PMT ou la DAP", () => {
  const seeds = SEEDS.filter(({ expected }) =>
    ["S3138g", "S3139h"].includes(String(expected.cible_support_id)),
  ).map(({ id }) => id);

  it.each(seeds)("%s : ni crochet, ni accolade, ni nom de règle", (id) => {
    const { elements_medicaux } = texte(avecLaP3DeLaPmt(id));

    expect(`${elements_medicaux}`).not.toMatch(
      /[[\]{}]|cible_|fait_|ISSUE_|null|NaN/,
    );
  });
});

const UNE_PMT: ValeursDesCibles = { cible_support_id: "S3138g" };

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

function dap(): Reponses {
  return avecLaP3DeLaPmt("issue-dap-sans-urgence");
}

function avecLaP3DeLaPmt(id: string): Reponses {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  const complement = Object.entries(PMT).filter(([question]) =>
    question.startsWith("Q3."),
  );
  return {
    ...(seed?.answers as Reponses),
    ...Object.fromEntries(complement),
  };
}
