import { describe, expect, it } from "vitest";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import { TexteAcceptee } from "../../../../core/models/eligibilite/r2/acceptee/texte.service";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import { lienAld } from "../p1/lien-ald";
import {
  ciblesDe,
  lectureDe,
  type Reponses,
} from "../p2/reponses-de-la-permission";
import { badges, catalogue } from "./acceptee/fiches-du-test";

const BESOINS = ["1_VERIFIER", "2_VERIFIER_ET_PRESCRIRE"] as const;

const FIN_DE_P2: Reponses = {
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};

const brancard = (
  cas: Questions["Q1.3"],
  lien?: Questions["Q1.3.b"],
): Reponses => ({
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["8_BRANCARDAGE"],
  "Q1.3": cas,
  ...lienAld(cas, lien),
  ...FIN_DE_P2,
});

const ALD_SANS_LIEN = brancard(["2_ALD"], "2_SANS_LIEN_DIRECT");

const PROCHE: Reponses = {
  "Q1.1": "2_AVEC_UN_PROCHE",
  "Q1.3": ["2_ALD"],
  "Q1.3.b": "1_LIEN_DIRECT",
  "Q1.4": "1_VEHICULE_PERSONNEL",
  ...FIN_DE_P2,
};

const AMBULANCE = {
  posees: [
    "Q0.1",
    "Q1.1",
    "Q1.2",
    "Q1.3",
    "Q2.2.1",
    "Q2.2.1.b",
    "Q2.3.1",
    "Q2.3.2",
  ],
  mode: "AMBULANCE",
  badges: ["Brancardage ou portage nécessaire"],
  accompagnant: false,
};

const AMBULANCE_ALD = {
  ...AMBULANCE,
  posees: [
    "Q0.1",
    "Q1.1",
    "Q1.2",
    "Q1.3",
    "Q1.3.b",
    "Q2.2.1",
    "Q2.2.1.b",
    "Q2.3.1",
    "Q2.3.2",
  ],
};

const VEHICULE_PERSONNEL = {
  posees: [
    "Q0.1",
    "Q1.1",
    "Q1.3",
    "Q1.3.b",
    "Q1.4",
    "Q2.2.1",
    "Q2.2.1.b",
    "Q2.3.1",
    "Q2.3.2",
  ],
  mode: "VEHICULE_PERSONNEL",
  badges: [],
  accompagnant: true,
};

const PROFILS = [
  ["ald-brancard", brancard(["2_ALD"]), AMBULANCE_ALD],
  ["ald-sans-lien-brancard", ALD_SANS_LIEN, AMBULANCE_ALD],
  ["ald-proche", PROCHE, VEHICULE_PERSONNEL],
  ["mineur-brancard", brancard(["8_MINEUR_SOINS_CONTINUS"]), AMBULANCE],
  [
    "ald-mineur-brancard",
    brancard(["2_ALD", "8_MINEUR_SOINS_CONTINUS"]),
    AMBULANCE_ALD,
  ],
] as const;

const posees = (reponses: Reponses) => {
  const simulation = Simulation.resume(model.core, reponses);
  return simulation
    .pages()
    .flatMap((page) => simulation.questionsOn(page).map(({ id }) => id));
};

const resultat = (reponses: Reponses) => {
  const cibles = ciblesDe(reponses);
  const fiche = TexteAcceptee.fiche(
    catalogue,
    R2.of(lectureDe(reponses)).trace,
    "ISSUE_PMT",
  );
  return {
    issue: cibles.cible_issue_id.value,
    mode: cibles.cible_mode_id.value,
    support: cibles.cible_support_id.value,
    financeur: cibles.cible_financeur.value,
    accompagnant: cibles.cible_personne_accompagnante.value,
    badges: badges(fiche),
  };
};

describe("les parcours ALD et mineur", () => {
  describe.each(BESOINS)(
    "Q0.1 ne pèse pas sur l'éligibilité, quel que soit « %s »",
    (besoin) => {
      it.each(PROFILS)("%s", (_id, profil, attendu) => {
        const reponses: Reponses = { "Q0.1": besoin, ...profil };

        expect(posees(reponses)).toEqual(attendu.posees);
        expect(resultat(reponses)).toEqual({
          issue: "ISSUE_PMT",
          mode: attendu.mode,
          support: "S3138g",
          financeur: "ASSURANCE_MALADIE",
          accompagnant: attendu.accompagnant,
          badges: attendu.badges,
        });
      });
    },
  );

  it("ald-sans-lien-brancard : l'ALD ne qualifie pas, l'ambulance tient au brancard", () => {
    const cibles = ciblesDe({ "Q0.1": "1_VERIFIER", ...ALD_SANS_LIEN });
    expect(cibles.cible_ald_qualifiante.isNon()).toBe(true);
    expect(cibles.cible_mode_ambulance.isOui()).toBe(true);
  });
});

const ADULTE: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.1": "1_CONSULTATION",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};
const SERIE_ADULTE: Reponses = {
  ...ADULTE,
  "Q2.3.1": "2_PLUS_DE_CINQUANTE_KM",
  "Q2.3.3": "1_OUI",
  "Q2.3.4": "2_NON",
};
const ALD_QUALIFIANTE: Reponses = {
  ...SERIE_ADULTE,
  "Q1.3": ["2_ALD"],
  "Q1.3.b": "1_LIEN_DIRECT",
};

const seed = (id: string): Reponses => {
  const trouvee = SEEDS.find((candidate) => candidate.id === id);
  if (!trouvee) throw new Error(`Seed inconnue : ${id}`);
  return trouvee.answers as Reponses;
};

const cible = (reponses: Reponses) => ciblesDe(reponses);

const ficheDu = (
  reponses: Reponses,
  issue: "ISSUE_PMT" | "ISSUE_DAP_SANS_URGENCE",
) => TexteAcceptee.fiche(catalogue, R2.of(lectureDe(reponses)).trace, issue);

describe("la série et l'ALD chez l'adulte", () => {
  it("ALD non exonérante, série de 60 km : DAP S3139h, sans Q2.2.4", () => {
    const reponses = SERIE_ADULTE;
    const cibles = cible(reponses);

    expect(cibles.cible_issue_id.value).toBe("ISSUE_DAP_SANS_URGENCE");
    expect(cibles.cible_support_id.value).toBe("S3139h");
    expect(cibles.cible_mode_id.value).toBe("TAP");
    expect(posees(reponses)).not.toContain("Q2.2.4");
  });

  it("ALD non exonérante seule, sans série : aucun motif", () => {
    const cibles = cible(ADULTE);

    expect(cibles.cible_issue_id.value).toBe("ISSUE_NON_ELIGIBLE");
    expect(cibles.cible_support_id.value).toBe("AUCUN");
    expect(posees(ADULTE)).not.toContain("Q2.2.4");
  });

  it("ALD exonérante qualifiante, lien direct, déficience, série : PMT S3138g", () => {
    const cibles = cible(ALD_QUALIFIANTE);

    expect(cibles.cible_issue_id.value).toBe("ISSUE_PMT");
    expect(cibles.cible_support_id.value).toBe("S3138g");
    expect(posees(ALD_QUALIFIANTE)).not.toContain("Q2.2.4");
  });

  it("même ALD qualifiante à 180 km : DAP de distance", () => {
    const reponses: Reponses = {
      ...ALD_QUALIFIANTE,
      "Q2.3.1": "3_PLUS_DE_CENT_CINQUANTE_KM",
      "Q2.3.3": "2_NON",
      "Q2.3.1.finalite": "1_OUI",
      "Q2.3.4": "2_NON",
    };
    const cibles = cible(reponses);

    expect(cibles.cible_issue_id.value).toBe("ISSUE_DAP_SANS_URGENCE");
    expect(cibles.cible_support_id.value).toBe("S3139h");
    expect(posees(reponses)).not.toContain("Q2.2.4");
  });
});

describe("l'hémodialyse et la reconnaissance du mineur", () => {
  it("le seed complet ne pose pas Q2.2.4, garde les deux critères TAP et aucune mention", () => {
    const reponses = seed("pmt-mineur-soins-continus");
    const simulation = Simulation.resume(model.core, reponses);

    expect(posees(reponses)).not.toContain("Q2.2.4");
    expect(simulation.validated.toJSON()["Q1.2"]?.answer).toEqual([
      "1_PAS_AUTONOME",
      "5_RISQUE_DE_MALAISE",
    ]);
    expect(badges(ficheDu(reponses, "ISSUE_PMT"))).toEqual(
      expect.arrayContaining([
        "Aide professionnelle pour se déplacer",
        "Risque de malaise ou de complications pendant le trajet",
      ]),
    );
    expect(
      cible(reponses).cible_mineur_ald_non_exonerante_reconnue.value,
    ).not.toBe(true);
  });

  it("mineur reconnu en série : Q2.2.4 n'est pas posée, la DAP de série reste", () => {
    const reponses: Reponses = {
      ...SERIE_ADULTE,
      "Q1.3": ["8_MINEUR_SOINS_CONTINUS"],
      "Q2.2.4": "1_OUI",
    };
    const cibles = cible(reponses);

    expect(posees(reponses)).not.toContain("Q2.2.4");
    expect(cibles.cible_issue_id.value).toBe("ISSUE_DAP_SANS_URGENCE");
    expect(cibles.cible_support_id.value).toBe("S3139h");
  });
});
