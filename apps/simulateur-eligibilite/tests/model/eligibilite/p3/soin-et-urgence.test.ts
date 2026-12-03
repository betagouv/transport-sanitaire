// Les pages du soin et de l'urgence de P3 (Q3.4.distance, Q3.4.a, Q3.5), posées
// selon les cibles figées au verrou. `CATALOGUE_COMPLET_QUESTIONS.md` Q3.4,
// Q3.4.a et Q3.5, `CONTRAT_CONTEXTES_V1012.json` (`centreReference`). Q3.4 ne
// demande que les précisions qui manquent, et rappelle le soin au-dessus de la
// première (TXT-PARCOURS-COMPLETION-20261116).

import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import {
  type Answers,
  Questionnaire,
} from "../../../../core/socle/questionnaire-engine";

import { EstablishAPreconisation } from "../../../../core/socle/simulation";
import { MATERNITE_ETABLIE } from "../p2/reponses-de-la-branche";

type Reponses = Answers<Questions>;

const pages = model.complement.pages;

const seed = (id: string) => {
  const trouvee = SEEDS.find((candidate) => candidate.id === id);
  if (!trouvee) throw new Error(`seed ${id} absente`);
  return trouvee.answers as Reponses;
};
const cibles = (reponses: Reponses) =>
  new EstablishAPreconisation(model).execute(reponses).cibles;
// Les cibles sont celles du verrou : `figees` les donne, `reponses` les complète.
const posees = (pageId: string, reponses: Reponses, figees = reponses) => {
  const page = pages.find(({ id }) => id === pageId);
  if (!page) throw new Error(`${pageId} n'existe pas`);
  return new Questionnaire(pages)
    .readWith(reponses, cibles(figees))
    .questionsOn(page);
};
const ids = (pageId: string, reponses: Reponses) =>
  posees(pageId, reponses).map(({ id }) => id);

const SEANCE = {
  label: "Séance",
  value: "Ce déplacement concerne une séance de dialyse en centre.",
};
const HEMODIALYSE = { label: "Séance d’hémodialyse", value: "Oui." };

describe("la page du soin (Q3.4.distance, Q3.4.a)", () => {
  it("pour la PMT, le centre de référence seul", () => {
    expect(ids("P3/soin", seed("issue-pmt"))).toEqual(["Q3.4.a"]);
  });

  it("au-delà de 150 km, la DAP demande aussi la raison du lieu éloigné", () => {
    expect(ids("P3/soin", seed("issue-dap-sans-urgence"))).toEqual([
      "Q3.4.distance",
      "Q3.4.a",
    ]);
  });

  it("un autre motif ne dit aucun soin : la DAP demande d'abord sa nature", () => {
    expect(ids("P3/soin", seed("finalite-longue-distance-oui"))).toEqual([
      "Q3.4.nature",
      "Q3.4.distance",
      "Q3.4.a",
    ]);
  });

  it("un mineur en soins continus, sans séance, ne dit aucun soin non plus : Q2.1 ne s'est pas posée", () => {
    const mineur: Reponses = {
      ...seed("pmt-mineur-soins-continus"),
      "Q1.3": ["6_PARTAGE_INCOMPATIBLE", "8_MINEUR_SOINS_CONTINUS"],
    };

    expect(ids("P3/soin", mineur)).toEqual(["Q3.4.nature", "Q3.4.a"]);
  });

  it("la séance d'un mineur en soins continus est déjà le soin", () => {
    expect(ids("P3/soin", seed("pmt-mineur-soins-continus"))).toEqual([
      "Q3.4.a",
    ]);
  });

  it("l'examen de maternité d'un autre motif est déjà le soin", () => {
    expect(ids("P3/soin", seed("dap-engagement-maternite"))).toEqual([
      "Q3.4.a",
    ]);
  });

  it("la nature du soin reprend le catalogue, se rappelle le motif, et vide, elle bloque", () => {
    const dap = seed("finalite-longue-distance-oui");
    const soin = pages.filter(({ id }) => id === "P3/soin");
    const reponses = (nature: string): Reponses => ({
      ...dap,
      "Q3.4.nature": nature,
      "Q3.4.distance": "Centre expert",
      "Q3.4.a": "2_NON",
    });
    const [nature, justification] = posees("P3/soin", dap);

    expect(nature?.label).toBe(
      "Nature du soin, de l’examen ou motif médical du déplacement",
    );
    expect(nature?.reminder).toEqual([
      { label: "Motif", value: "Autre motif de déplacement." },
    ]);
    expect(justification?.reminder).toBeUndefined();
    expect(
      new Questionnaire(soin).readWith(reponses(""), cibles(dap)).isComplete(),
    ).toBe(false);
    expect(
      new Questionnaire(soin)
        .readWith(reponses("Bilan de cardiologie"), cibles(dap))
        .isComplete(),
    ).toBe(true);
  });

  it("le S3141 n'a pas de rubrique médicale : rien ne s'y pose", () => {
    expect(ids("P3/soin", seed("issue-s3141"))).toEqual([]);
  });

  it("rappelle la séance que P1 a prouvée et son hémodialyse, sans les redemander", () => {
    const [centre] = posees("P3/soin", seed("issue-pmt"));
    expect(centre?.reminder).toEqual([SEANCE, HEMODIALYSE]);
  });

  it("rappelle le soin une fois, au-dessus de la justification du lieu éloigné", () => {
    const [justification, centre] = posees(
      "P3/soin",
      seed("issue-dap-sans-urgence"),
    );
    expect(justification?.reminder).toEqual([SEANCE, HEMODIALYSE]);
    expect(centre?.reminder).toBeUndefined();
  });

  it("rappelle le motif de Q2.1 quand il s'est posé", () => {
    const pmt = seed("issue-pmt");
    const entree: Reponses = {
      ...pmt,
      "Q2.1": "8_HOSPITALISATION",
      "Q2.1.g": "1_ENTREE",
    };
    const [centre] = posees("P3/soin", entree, pmt);
    expect(centre?.reminder).toEqual([
      {
        label: "Motif",
        value:
          "Entrée ou sortie d’hospitalisation, ou admission en Hospitalisation à Domicile (HAD).",
      },
      {
        label: "Précision",
        value: "Entrée dans un établissement de santé",
      },
      SEANCE,
      HEMODIALYSE,
    ]);
  });

  it("rappelle aussi le déplacement des séances de Q2.1", () => {
    const pmt = seed("issue-pmt");
    const precise: Reponses = { ...pmt, "Q2.1.f": "1_OUI" };
    const [centre] = posees("P3/soin", precise, pmt);
    expect(centre?.reminder).toEqual([
      SEANCE,
      HEMODIALYSE,
      {
        label: "Séances et déplacement",
        value: "Oui, il s’agit du même déplacement et du même lieu",
      },
    ]);
  });

  it("un retour simple ne va pas vers le centre de référence : sans précision à demander, la page est sautée", () => {
    const pmt = seed("issue-pmt");
    const retour: Reponses = { ...pmt, "Q3.1.1": 1, "Q3.1.2": "2_RETOUR" };
    const pagesPosees = new Questionnaire(pages)
      .readWith(retour, cibles(pmt))
      .askedPages()
      .map(({ id }) => id);
    expect(pagesPosees).toEqual(
      expect.arrayContaining(["P3/trajet", "P3/arrivee"]),
    );
    expect(pagesPosees).not.toContain("P3/soin");
  });

  it("la justification du lieu éloigné reprend le catalogue, et vide, elle bloque", () => {
    const dap = seed("issue-dap-sans-urgence");
    const soin = pages.filter(({ id }) => id === "P3/soin");
    const reponses = (justification: string): Reponses => ({
      ...dap,
      "Q3.4.distance": justification,
      "Q3.4.a": "2_NON",
    });
    expect(
      posees("P3/soin", dap).find(({ id }) => id === "Q3.4.distance")?.label,
    ).toBe("Justification médicale du lieu de soins éloigné");
    expect(
      new Questionnaire(soin).readWith(reponses(""), cibles(dap)).isComplete(),
    ).toBe(false);
    expect(
      new Questionnaire(soin)
        .readWith(reponses("Centre expert"), cibles(dap))
        .isComplete(),
    ).toBe(true);
  });

  it("sans réponse à Q3.4.a, le document attend, et R2 reste la même", () => {
    const avant = seed("issue-pmt");
    const sansCentre: Reponses = {
      ...avant,
      "Q3.1.1": 1,
      "Q3.1.2": "1_ALLER",
      "Q3.2.categorie": "1_DOMICILE",
      "Q3.2.adresse": { street: "1 rue A", postalCode: "75001", city: "Paris" },
      "Q3.3.nom": "Centre de dialyse",
      "Q3.3.adresse": { street: "2 rue B", postalCode: "75002", city: "Paris" },
    };
    const jusquAuSoin = pages.slice(
      0,
      pages.findIndex(({ id }) => id === "P3/soin") + 1,
    );
    expect(
      new Questionnaire(jusquAuSoin)
        .readWith(sansCentre, cibles(avant))
        .isComplete(),
    ).toBe(false);
    expect(
      new Questionnaire(jusquAuSoin)
        .readWith({ ...sansCentre, "Q3.4.a": "2_NON" }, cibles(avant))
        .isComplete(),
    ).toBe(true);
    expect(cibles({ ...sansCentre, "Q3.4.a": "1_OUI" })).toEqual(cibles(avant));
  });
});

describe("la page de l'urgence (Q3.5)", () => {
  it("se pose quand l'urgence médicale est attestée, sous le libellé du catalogue", () => {
    const [urgence] = posees("P3/urgence", seed("issue-dap-urgence-attestee"));
    expect(urgence).toMatchObject({
      id: "Q3.5",
      label: "Quelle précision faut-il apporter sur l’urgence déjà attestée ?",
    });
  });

  it("l'urgence dite à la branche va à la caisse : aucun document, Q3.5 ne se pose pas", () => {
    const reponses: Reponses = {
      ...MATERNITE_ETABLIE,
      "Q2.3.4": "1_OUI",
    };
    expect(cibles(reponses).cible_support_id.value).toBe("AUCUN");
    expect(ids("P3/urgence", reponses)).toEqual([]);
  });

  it.each(["issue-dap-sans-urgence", "issue-pmt"])(
    "ne se pose pas sans urgence acquise (%s)",
    (id) => {
      expect(ids("P3/urgence", seed(id))).toEqual([]);
    },
  );
});
