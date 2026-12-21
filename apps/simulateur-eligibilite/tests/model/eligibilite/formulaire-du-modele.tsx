import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ReactNode, useState } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../core/socle/simulation";
import { model } from "../../../front/models/eligibilite";
import {
  AnalyticsProvider,
  type AnalyticsUseCases,
  JourneyProvider,
} from "../../../front/socle/analytics";
import {
  QuestionnaireForm,
  RememberedPlacements,
} from "../../../front/socle/questionnaire";

type User = ReturnType<typeof userEvent.setup>;

const { relevance: _graphe, ...core } = model.core;

const Q11 = /^Concernant son déplacement/;
const Q13 = /^Avant d’établir le mode de transport/;
export const Q21 = /^Quelle situation médicale ou quel événement/;

export function afficherLeQuestionnaire(onComplete: () => void = () => {}) {
  render(
    <Formulaire depart={Simulation.start(core)} onComplete={onComplete} />,
  );
  return userEvent.setup();
}

export function afficherLaPage(
  id: string,
  answers: Answers,
  analytics?: AnalyticsUseCases,
) {
  const simulation = Simulation.resume(core, answers);
  if (simulation.page.id !== id) {
    throw new Error(`Ces réponses ouvrent ${simulation.page.id}, pas ${id}.`);
  }
  return afficherLaSimulation(simulation, analytics);
}

export function afficherLaSimulation(
  simulation: Simulation,
  analytics?: AnalyticsUseCases,
) {
  const formulaire = <Formulaire depart={simulation} onComplete={() => {}} />;
  render(analytics ? avecUnParcours(analytics, formulaire) : formulaire);
  return userEvent.setup();
}

export const page = (question: RegExp) =>
  screen.findByRole("group", { name: question });
export const choisir = (user: User, reponse: RegExp) =>
  user.click(screen.getByRole("radio", { name: reponse }));
export const cocher = (user: User, reponse: RegExp) =>
  user.click(screen.getByRole("checkbox", { name: reponse }));
export const suivant = (user: User) =>
  user.click(screen.getByRole("button", { name: "Suivant" }));

export const choisirDans = (user: User, question: RegExp, reponse: RegExp) =>
  user.click(
    within(screen.getByRole("group", { name: question })).getByRole("radio", {
      name: reponse,
    }),
  );

export async function jusquAQ21(onComplete?: () => void) {
  const user = afficherLeQuestionnaire(onComplete);
  await seulEnVehiculePersonnel(user);
  return user;
}

export async function seulEnVehiculePersonnel(user: User) {
  await choisir(user, /^Vérifier une éligibilité(?! et prescrire)/);
  await page(Q11);
  await choisir(user, /^Peut se déplacer seul/);
  await page(Q13);
  await cocher(user, /^Aucune de ces situations/);
  await suivant(user);
  await page(/^Le patient pouvant réaliser le trajet/);
  await choisir(user, /^Véhicule personnel/);
  await page(Q21);
}

export async function avecUnProfessionnel(
  user: User,
  criteres: readonly RegExp[],
) {
  await choisir(user, /^Vérifier une éligibilité(?! et prescrire)/);
  await page(Q11);
  await choisir(user, /^Nécessite une prise en charge spécifique/);
  await page(/^Quelles aides ou conditions particulières/);
  for (const critere of criteres) await cocher(user, critere);
  await suivant(user);
  await page(Q13);
}

function avecUnParcours(analytics: AnalyticsUseCases, formulaire: ReactNode) {
  const journey = analytics.startASimulation.execute({
    rattachement: null,
    seeded: false,
    modelVersion: "10.2.1",
  });
  return (
    <AnalyticsProvider value={analytics}>
      <JourneyProvider value={{ current: journey }}>
        {formulaire}
      </JourneyProvider>
    </AnalyticsProvider>
  );
}

function Formulaire({
  depart,
  onComplete,
}: {
  depart: Simulation;
  onComplete: () => void;
}) {
  const [simulation, setSimulation] = useState(depart);
  const [placements] = useState(() => new RememberedPlacements());
  return (
    <QuestionnaireForm
      parts={core.questionnaire}
      partCount={3}
      endLabel="Voir le résultat"
      counted={false}
      placements={placements}
      simulation={simulation}
      onChange={(next) => {
        if (next.stage.name === "resultat") onComplete();
        else setSimulation(next);
      }}
      onRestart={() => {}}
    />
  );
}
