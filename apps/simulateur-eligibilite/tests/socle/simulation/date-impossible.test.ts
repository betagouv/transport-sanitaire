import { describe, expect, it } from "vitest";
import { page, QuestionFactory } from "../../../core/socle";
import type { SimulationModel } from "../../../core/socle/model.types";
import type {
  Answers,
  Page,
  QuestionnairePart,
} from "../../../core/socle/questionnaire-engine";
import { PageRefusal, Simulation } from "../../../core/socle/simulation";

type Questions = { jour: string; rendezVous: string };

const question = new QuestionFactory<Questions>();

const AGENDA = page(
  "agenda",
  question.date("jour", "Quel jour ?"),
  question.datetime("rendezVous", "À quelle heure ?"),
);

const core: SimulationModel = {
  preconisation: { faits: () => ({}), cibles: () => ({}), reads: new Map() },
  questionnaire: [
    { id: "partie", title: "Partie", pages: [AGENDA] as Page[] },
  ] as QuestionnairePart<never, undefined>[],
  complement: { id: "complement", title: "Complément", pages: [] },
  seeds: async () => [],
};

describe("une date impossible", () => {
  it("est une erreur de la saisie, avec ou sans heure", () => {
    expect(problemes({ jour: "2026-02-31" }, "jour")).toEqual([INVALIDE]);
    expect(problemes({ jour: "2026-02-29" }, "jour")).toEqual([INVALIDE]);
    expect(problemes({ rendezVous: "2026-02-30T08:30" }, "rendezVous")).toEqual(
      [INVALIDE],
    );
    expect(problemes({ rendezVous: "2026-02-28T24:00" }, "rendezVous")).toEqual(
      [INVALIDE],
    );
  });

  it("laisse passer une date du calendrier", () => {
    expect(problemes({ jour: "2028-02-29" }, "jour")).toEqual([]);
    expect(problemes({ rendezVous: "2026-02-28T08:30" }, "rendezVous")).toEqual(
      [],
    );
  });

  it("garde une année à deux chiffres, que le navigateur donne en cours de saisie", () => {
    expect(problemes({ jour: "0020-01-01" }, "jour")).toEqual([]);
    expect(problemes({ jour: "0000-02-29" }, "jour")).toEqual([]);
  });

  it("refuse la page, même par un appel direct au moteur", () => {
    const surLAgenda = Simulation.start(core);

    expect(() =>
      surLAgenda.validate({
        jour: "2026-02-31",
        rendezVous: "2026-02-28T08:30",
      }),
    ).toThrow(PageRefusal);
  });
});

const INVALIDE = { kind: "invalid date" };

function problemes(brouillon: Answers, id: keyof Questions) {
  const simulation = Simulation.start(core);
  const posee = simulation
    .questionsOn(simulation.page, brouillon)
    .find((candidate) => candidate.id === id);
  if (!posee) throw new Error(`${id} n'est pas posée.`);
  return posee.formatProblemsWith(brouillon[id]);
}
