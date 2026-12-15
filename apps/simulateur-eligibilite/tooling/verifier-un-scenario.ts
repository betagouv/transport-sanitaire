import { readFile } from "node:fs/promises";
import { model } from "../core/models/eligibilite/index.ts";
import { Cible } from "../core/socle/decision-engine/index.ts";
import type { SimulationModel } from "../core/socle/model.types.ts";
import {
  ReplayScenario,
  type Simulation,
} from "../core/socle/simulation/index.ts";

async function verifier(chemin?: string) {
  if (!chemin) throw new Error("Usage : pnpm recette <fichier.json>");
  const json = await readFile(chemin, "utf8");
  const replay = new ReplayScenario(model as unknown as SimulationModel);
  const { simulation, screen, warning } = replay.execute(json);
  const details =
    simulation.stage.name === "questionnaire"
      ? { questions: questionsAffichees(simulation) }
      : await resultat(simulation);
  console.log(JSON.stringify({ screen, warning, ...details }, null, 2));
  if (warning) process.exitCode = 1;
}

function questionsAffichees(simulation: Simulation) {
  const { page, answers, restoredDraft } = simulation;
  const draft = Object.fromEntries(
    page.questions.map(({ id }) => [id, restoredDraft[id] ?? answers[id]]),
  );
  return simulation.questionsOn(page, draft).map((question) => ({
    id: question.id,
    label: question.label,
    options: question.offeredValues(),
    required: !question.optional,
    pending: !question.isAnsweredBy(draft[question.id]),
  }));
}

async function resultat(simulation: Simulation) {
  const lecture = model.result.reading.in(simulation.resultContext(new Date()));
  return {
    cibles: Cible.valuesOf(simulation.preconisation.cibles),
    resultat: await model.result.compute?.(lecture),
  };
}

try {
  await verifier(process.argv[2]);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
