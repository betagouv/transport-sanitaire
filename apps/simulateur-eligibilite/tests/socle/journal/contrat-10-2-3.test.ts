// @vitest-environment node
//
// Les types et les champs que notre collecte accepte à partir de la version 5
// de ses colonnes : `question_hidden`, `page_validated`, `navigation_clicked`,
// `simulation_resumed`, `lifecycle_version` et `inactivity_ms`. Ils figurent
// déjà dans le schéma 10.2.2 de l'éditeur ; c'est notre collecte qui les ouvre.
// Chacun est reçu sous sa forme valide, et refusé quand un champ requis manque
// ou sort de sa liste. Les règles croisées sont dans `regles-du-contrat.test.ts`.

import { describe, expect, it } from "vitest";
import { parseAnAnalyticsEvent } from "../../../shared/analytics/event.schema.ts";
import { simulationStarted } from "./evenements.ts";

type Event = Record<string, unknown>;

const un = (champs: Event): Event => ({
  ...simulationStarted,
  event_id: "s-1:2",
  sequence: 2,
  screen: undefined,
  ...champs,
});

describe("les types ajoutés au contrat 10.2.3", () => {
  it.each([
    [
      "question_hidden",
      {
        type: "question_hidden",
        question_id: "Q1.1",
        page_id: "P1/intention",
        exposure_id: "s-1:q1",
      },
    ],
    ["page_validated", { type: "page_validated", page_id: "P1/intention" }],
    ["navigation_clicked", { type: "navigation_clicked", screen: "P2" }],
    ["simulation_resumed", { type: "simulation_resumed" }],
  ])("reçoit %s", (_type, champs) => {
    const evenement = un(champs);
    expect(parseAnAnalyticsEvent(evenement)).toEqual(evenement);
  });
});

describe("les champs ajoutés au contrat 10.2.3", () => {
  it("reçoit la version du cycle sur une clôture", () => {
    const evenement = un({
      type: "simulation_closed",
      closure_reason: "new_simulation",
      lifecycle_version: "10.2.3",
    });
    expect(parseAnAnalyticsEvent(evenement)).toEqual(evenement);
  });

  it("refuse une version du cycle hors liste", () => {
    const evenement = un({
      type: "simulation_closed",
      closure_reason: "new_simulation",
      lifecycle_version: "10.2.1",
    });
    expect(parseAnAnalyticsEvent(evenement)).toBeUndefined();
  });

  it("reçoit le délai d'une clôture d'inactivité", () => {
    const evenement = un({
      type: "simulation_closed",
      closure_reason: "inactivity",
      inactivity_ms: 1_800_000,
    });
    expect(parseAnAnalyticsEvent(evenement)).toEqual(evenement);
  });

  it("refuse un délai d'inactivité nul", () => {
    const evenement = un({
      type: "simulation_closed",
      closure_reason: "inactivity",
      inactivity_ms: 0,
    });
    expect(parseAnAnalyticsEvent(evenement)).toBeUndefined();
  });
});
