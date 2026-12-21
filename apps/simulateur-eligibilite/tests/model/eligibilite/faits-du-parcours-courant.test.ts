import { describe, expect, it } from "vitest";
import type { Faits } from "../../../core/models/eligibilite/faits/noms.constants";
import type { Questions } from "../../../core/models/eligibilite/questions/reponses.types";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../core/socle/simulation";
import { model } from "../../../front/models/eligibilite";

type Reponses = Answers<Questions>;

const EN_AMBULANCE: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["8_BRANCARDAGE"],
};

const SEUL_EN_ALD: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "1_SEUL",
  "Q1.3": ["2_ALD"],
  "Q1.3.b": "1_LIEN_DIRECT",
  "Q1.4": "1_VEHICULE_PERSONNEL",
};

const SORTIE_D_HOSPITALISATION: Reponses = {
  "Q2.1": "8_HOSPITALISATION",
  "Q2.1.g": "2_SORTIE",
};

const fait = (simulation: Simulation, nom: keyof Faits) =>
  (simulation.preconisation.faits as Faits)[nom].value;

const posees = (simulation: Simulation, brouillon: Reponses) =>
  simulation.questionsOn(simulation.page, brouillon).map(({ id }) => id);

const ouverte = (reponses: Reponses) => Simulation.resume(model.core, reponses);

const jusquAuTrajet = () =>
  ouverte(SEUL_EN_ALD)
    .validate(SORTIE_D_HOSPITALISATION)
    .validate({ "Q2.2.1": ["0_AUCUNE"] })
    .validate({ "Q2.2.1.b": ["1_ATMP"] });

describe("l'ALD exonérante, établie par Q1.3", () => {
  const surQ13 = () => ouverte(EN_AMBULANCE);

  it("la page validée l'établit", () => {
    const validee = surQ13().validate({
      "Q1.3": ["2_ALD"],
      "Q1.3.b": "1_LIEN_DIRECT",
    });
    expect(fait(validee, "fait_ald_exonerante_3_ou_4")).toBe(true);
  });

  it("un brouillon ouvre son panneau sans l'établir", () => {
    const simulation = surQ13();
    expect(posees(simulation, { "Q1.3": ["2_ALD"] })).toContain("Q1.3.b");
    expect(fait(simulation, "fait_ald_exonerante_3_ou_4")).toBeUndefined();
  });

  it("reste après un trajet corrigé : elle décrit le patient", () => {
    const corrigee = revue(jusquAuTrajet(), "Q2.1").validate({
      "Q2.1": "1_CONSULTATION",
    });
    expect(fait(corrigee, "fait_ald_exonerante_3_ou_4")).toBe(true);
  });

  it("suit Q1.3 corrigée", () => {
    const corrigee = revue(jusquAuTrajet(), "Q1.3").validate({
      "Q1.3": ["7_AUCUNE"],
    });
    expect(fait(corrigee, "fait_ald_exonerante_3_ou_4")).toBeUndefined();
  });
});

describe("le critère de l'oxygène, établi par Q1.2", () => {
  const surQ12 = () =>
    ouverte({ "Q0.1": "1_VERIFIER", "Q1.1": "3_AVEC_UN_PROFESSIONNEL" });

  it("la page validée l'établit", () => {
    const validee = surQ12().validate({ "Q1.2": ["10_OXYGENE"] });
    expect(fait(validee, "fait_critere_oxygene")).toBe(true);
  });

  it("un brouillon ne l'établit pas", () => {
    const simulation = surQ12();
    expect(posees(simulation, { "Q1.2": ["10_OXYGENE"] })).toEqual(["Q1.2"]);
    expect(fait(simulation, "fait_critere_oxygene")).toBeUndefined();
  });

  it("suit Q1.2 corrigée", () => {
    const validee = surQ12().validate({ "Q1.2": ["10_OXYGENE"] });
    const corrigee = revue(validee, "Q1.2").validate({
      "Q1.2": ["8_BRANCARDAGE"],
    });
    expect(fait(corrigee, "fait_critere_oxygene")).toBe(false);
  });
});

describe("l'accident du travail, établi par Q2.2.1.b", () => {
  const surQ221b = () =>
    ouverte({ ...SEUL_EN_ALD, ...SORTIE_D_HOSPITALISATION }).validate({
      "Q2.2.1": ["0_AUCUNE"],
    });

  it("la page validée l'établit", () => {
    expect(fait(jusquAuTrajet(), "fait_atmp_lie")).toBe(true);
  });

  it("un brouillon ne l'établit pas", () => {
    const simulation = surQ221b();
    expect(posees(simulation, { "Q2.2.1.b": ["1_ATMP"] })).toEqual([
      "Q2.2.1.b",
    ]);
    expect(fait(simulation, "fait_atmp_lie")).toBeUndefined();
  });

  it("disparaît avec la réponse quand les situations dont elle dépend changent", () => {
    const corrigee = revue(jusquAuTrajet(), "Q2.2.1").validate({
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "3_AUTRE",
    });
    expect(corrigee.answers).not.toHaveProperty("Q2.2.1.b");
    expect(fait(corrigee, "fait_atmp_lie")).toBeUndefined();
  });
});

describe("le séjour, établi par la prestation", () => {
  const surQ21 = () => ouverte(SEUL_EN_ALD);

  it("la page validée l'établit", () => {
    const validee = surQ21().validate(SORTIE_D_HOSPITALISATION);
    expect(fait(validee, "fait_hospitalisation")).toBe(true);
  });

  it("un brouillon ouvre son panneau sans l'établir", () => {
    const simulation = surQ21();
    expect(posees(simulation, { "Q2.1": "8_HOSPITALISATION" })).toContain(
      "Q2.1.g",
    );
    expect(fait(simulation, "fait_hospitalisation")).toBeUndefined();
  });

  it("se recalcule des réponses courantes quand le motif est corrigé", () => {
    const corrigee = revue(jusquAuTrajet(), "Q2.1").validate({
      "Q2.1": "1_CONSULTATION",
    });
    expect(corrigee.answers).not.toHaveProperty("Q2.1.g");
    expect(fait(corrigee, "fait_hospitalisation")).toBe(false);
  });
});

function revue(simulation: Simulation, question: keyof Questions) {
  const revisitee = simulation.revisit(question, {});
  if (!revisitee) throw new Error(`${question} ne se revoit pas d'ici.`);
  return revisitee;
}
