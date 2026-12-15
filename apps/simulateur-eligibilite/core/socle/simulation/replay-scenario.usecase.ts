import type { SimulationModel } from "../model.types.ts";
import {
  type AddressData,
  type Answer,
  type Answers,
  type Question,
  Questionnaire,
} from "../questionnaire-engine/index.ts";
import { Simulation } from "./simulation.entity.ts";

type Scenario = {
  readonly answers: Answers;
  readonly draft: Answers;
  readonly target: string;
};

export type ScenarioReplay = {
  readonly simulation: Simulation;
  readonly screen: string;
  readonly warning?: string;
};

export class ReplayScenario {
  readonly #model: SimulationModel;

  constructor(model: SimulationModel) {
    this.#model = model;
  }

  execute(json: string): ScenarioReplay {
    const scenario = readScenario(json);
    checkAnswers(this.#model, scenario);
    const resumed = Simulation.resume(this.#model, scenario.answers);
    const page = resumed.openQuestionnairePage(scenario.target, scenario.draft);
    const simulation =
      scenario.target === "résultat" ? resumed : (page ?? resumed);
    const screen =
      simulation.stage.name === "questionnaire"
        ? simulation.page.id
        : "résultat";
    const problems = answerProblems(resumed);
    if (screen !== scenario.target)
      problems.unshift(
        `Écran demandé : « ${scenario.target} ». Écran ouvert : « ${screen} ».`,
      );
    return {
      simulation,
      screen,
      ...(problems.length > 0 && { warning: problems.join(" ") }),
    };
  }
}

function readScenario(json: string): Scenario {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error("Le fichier ne contient pas de JSON valide.");
  }
  if (!isRecord(data)) throw new Error("Le scénario doit être un objet JSON.");
  const { currentPage, title, screen = currentPage ?? title } = data;
  if (title === "cerfa" && data.screen === undefined)
    throw new Error(
      "Seuls le questionnaire avant verrouillage et le premier résultat peuvent être rejoués.",
    );
  if (
    typeof screen !== "string" ||
    screen.trim() === "" ||
    screen === "chemin parcouru"
  )
    throw new Error(
      "Indiquez « résultat » ou un identifiant de page dans « screen ».",
    );
  return {
    answers: readAnswers(data.answers, "answers"),
    draft: readAnswers(data.draft === undefined ? {} : data.draft, "draft"),
    target: screen === "resultat" ? "résultat" : screen,
  };
}

function readAnswers(data: unknown, field: string): Answers {
  if (!isRecord(data))
    throw new Error(`« ${field} » doit être un objet de réponses.`);
  return Object.fromEntries(
    Object.entries(data).map(([id, value]) => {
      if (!isAnswer(value))
        throw new Error(`Réponse invalide dans « ${field} » : ${id}.`);
      return [id, value];
    }),
  );
}

function checkAnswers(model: SimulationModel, scenario: Scenario) {
  const questions = Questionnaire.pagesOf(model.questionnaire).flatMap(
    ({ questions }) => questions,
  );
  const kinds = new Map(questions.map(({ id, kind }) => [id, kind] as const));
  for (const [id, answer] of [
    ...Object.entries(scenario.answers),
    ...Object.entries(scenario.draft),
  ]) {
    const kind = kinds.get(id);
    if (!kind)
      throw new Error(
        `Question « ${id} » inconnue du questionnaire ou réservée au complément.`,
      );
    if (!matchesKind(answer, kind))
      throw new Error(
        `La réponse à « ${id} » ne correspond pas au type attendu : ${kind}.`,
      );
  }
}

function matchesKind(answer: Answer | undefined, kind: Question["kind"]) {
  switch (kind) {
    case "checkbox":
      return typeof answer === "boolean";
    case "number":
      return typeof answer === "number";
    case "address":
      return isAddress(answer);
    case "multiple choice":
      return Array.isArray(answer);
    default:
      return typeof answer === "string";
  }
}

function answerProblems(simulation: Simulation): string[] {
  return simulation.pages().flatMap((page) =>
    simulation.questionsOn(page).flatMap((question) => {
      const answer = simulation.answers[question.id];
      if (answer === undefined) return [];
      const kept = question.kept(answer);
      return JSON.stringify(kept) !== JSON.stringify(answer) ||
        question.formatProblemsWith(kept).length > 0
        ? [`Vérifiez la réponse à « ${question.id} » (${question.label}).`]
        : [];
    }),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAnswer(value: unknown): value is Answer {
  return (
    typeof value === "string" ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value)) ||
    (Array.isArray(value) && value.every((item) => typeof item === "string")) ||
    isAddress(value)
  );
}

function isAddress(value: unknown): value is AddressData {
  return (
    isRecord(value) &&
    typeof value.street === "string" &&
    typeof value.city === "string" &&
    Object.values(value).every((item) => typeof item === "string")
  );
}
