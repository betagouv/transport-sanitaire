import { describe, expect, it } from "vitest";
import type { OpenedPage } from "../../../../front/socle/analytics/questionnaire/page-view.entity";
import { Journey } from "../../../../front/socle/analytics/simulation/journey.entity";
import { PROVENANCE } from "../envoi/journal-de-test";

const RATTACHE = {
  ...PROVENANCE,
  establishment_id: "7",
  service_id: "42",
};

const pageDeP2 = (id: string, questions: string[]): OpenedPage => ({
  id,
  part: "P2",
  first: false,
  last: false,
  questions,
});

const types = (envoyes: { type: string }[]) => envoyes.map(({ type }) => type);

describe("le parcours d'une simulation", () => {
  it("numérote son début, puis son intention", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });

    const debut = journey.start();
    const intention = journey.selectIntent("eligibilite_seule");

    expect([debut?.sequence, intention?.sequence]).toEqual([1, 2]);
    expect(intention).toMatchObject({
      type: "intent_selected",
      intent: "eligibilite_seule",
      simulation_id: journey.simulationId,
    });
  });

  it("écrit son rattachement sur chaque événement", () => {
    const journey = new Journey({ seeded: false, provenance: RATTACHE });

    const debut = journey.start();
    const ouverture = journey.openAPage(pageDeP2("P2/prestation", ["Q2.1"]));

    for (const evenement of [debut, ...ouverture]) {
      expect(evenement).toMatchObject({
        establishment_id: "7",
        service_id: "42",
      });
    }
  });

  it("garde la première intention, pas un second choix", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.selectIntent("eligibilite_seule");

    expect(journey.selectIntent("eligibilite_et_prescription")).toBeNull();
  });

  it("ouvert sur une seed, ne garde rien", () => {
    const journey = new Journey({ seeded: true, provenance: PROVENANCE });

    expect([
      journey.start(),
      journey.selectIntent("eligibilite_seule"),
      journey.close("new_simulation"),
    ]).toEqual([null, null, null]);
  });

  it("un retour depuis une page du questionnaire dit son écran et sa page", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAPage(pageDeP2("P2/prestation", ["Q2.1"]));

    const retour = journey.navigate();

    expect(retour).toMatchObject({
      type: "navigation_clicked",
      screen: "P2",
      page_id: "P2/prestation",
      activity_origin: "user",
    });
  });

  it("un retour depuis un résultat dit son écran, sans page de questionnaire", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAResultScreen("R3");

    const retour = journey.navigate();

    expect(retour).toMatchObject({
      type: "navigation_clicked",
      screen: "R3",
      activity_origin: "user",
    });
  });

  it("une page validée qui reste dans sa phase ne la termine pas", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAPage(pageDeP2("P2/prestation", ["Q2.1"]));

    const validation = journey.validate({
      questions: ["Q2.1"],
      nextPart: "P2",
      changed: true,
    });

    expect(types(validation)).toEqual(["question_validated", "page_validated"]);
    expect(validation[1]).toMatchObject({
      type: "page_validated",
      screen: "P2",
      page_id: "P2/prestation",
    });
  });

  it("l'ordre d'une validation : les questions, la page, puis la fin de la phase", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAPage({ ...pageDeP2("P2/branche", ["Q2.13"]), last: true });

    const validation = journey.validate({
      questions: ["Q2.13"],
      nextPart: null,
      changed: false,
    });

    expect(types(validation)).toEqual([
      "question_validated",
      "page_validated",
      "phase_completed",
    ]);
  });

  it("valide P0 aussi, avant qu'aucune phase ne s'ouvre", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAPage({
      id: "P0",
      part: "P0",
      first: true,
      last: true,
      questions: ["Q0.1"],
    });

    const validation = journey.validate({
      questions: ["Q0.1"],
      nextPart: "P1",
      changed: true,
    });

    expect(validation).toContainEqual(
      expect.objectContaining({
        type: "page_validated",
        screen: "P0",
        page_id: "P0",
      }),
    );
  });

  it("une question masquée part sous son exposition, et revient sous le même id", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAPage(pageDeP2("P2/prestation", ["Q2.1", "Q2.2"]));

    const [masquee] = journey.showQuestions(["Q2.1"]);
    const [revenue] = journey.showQuestions(["Q2.1", "Q2.2"]);

    expect(masquee).toMatchObject({
      type: "question_hidden",
      question_id: "Q2.2",
      page_id: "P2/prestation",
    });
    expect(revenue).toMatchObject({
      type: "question_exposed",
      question_id: "Q2.2",
      exposure_id: masquee?.exposure_id,
    });
  });

  it("une question jamais exposée apparaît, une question qui reste ne repart pas", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    journey.openAPage(pageDeP2("P2/prestation", ["Q2.1"]));

    const apparue = journey.showQuestions(["Q2.1", "Q2.2"]);
    const inchangee = journey.showQuestions(["Q2.1", "Q2.2"]);

    expect(types(apparue)).toEqual(["question_exposed"]);
    expect(inchangee).toEqual([]);
  });

  it("une page de P0 n'entre dans aucune phase, et n'en affiche aucune limite", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });

    const ouverture = journey.openAPage({
      id: "P0",
      part: "P0",
      first: true,
      last: true,
      questions: ["Q0.1"],
    });

    expect(ouverture).toEqual([
      expect.objectContaining({ type: "question_exposed", screen: "P0" }),
    ]);
  });

  it("la dernière page d'une phase affichée part comme sa limite, avant ses questions", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });

    const ouverture = journey.openAPage({
      ...pageDeP2("P2/branche", ["Q2.13.depart"]),
      last: true,
    });

    expect(types(ouverture)).toEqual([
      "phase_entered",
      "phase_boundary_displayed",
      "question_exposed",
    ]);
    expect(ouverture[1]).toMatchObject({
      screen: "P2",
      boundary: "last",
      page_id: "P2/branche",
    });
  });

  it("une page à la fois première et dernière affiche les deux limites", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });

    const ouverture = journey.openAPage({
      ...pageDeP2("P2/seule", ["Q2.1"]),
      first: true,
      last: true,
    });

    expect(
      ouverture
        .filter(({ type }) => type === "phase_boundary_displayed")
        .map(({ boundary }) => boundary),
    ).toEqual(["first", "last"]);
  });

  it("une autre page devenue la dernière affiche à son tour la limite", () => {
    const journey = new Journey({ seeded: false, provenance: PROVENANCE });
    const derniere = (id: string) => ({ ...pageDeP2(id, ["Q"]), last: true });
    journey.openAPage(derniere("P2/branche"));

    const rouverte = journey.openAPage(derniere("P2/branche"));
    const suivante = journey.openAPage(derniere("P2/suite"));

    expect(types(rouverte)).toEqual(["question_exposed"]);
    expect(suivante[0]).toMatchObject({
      type: "phase_boundary_displayed",
      page_id: "P2/suite",
    });
  });
});
