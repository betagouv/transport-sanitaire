import { describe, expect, it } from "vitest";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import { TexteAcceptee } from "../../../../core/models/eligibilite/r2/acceptee/texte.service";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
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
