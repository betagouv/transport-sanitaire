// @vitest-environment node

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

describe("les types acceptés par la collecte", () => {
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

describe("les champs acceptés par la collecte", () => {
  it("reçoit la version du cycle sur une clôture", () => {
    const evenement = un({
      type: "simulation_closed",
      closure_reason: "new_simulation",
      lifecycle_version: "10.2.3",
    });
    expect(parseAnAnalyticsEvent(evenement)).toEqual(evenement);
  });

  it("reçoit une version de modèle en préversion semver", () => {
    const evenement = un({
      model_version: "10.2.4-rc.1",
    });
    expect(parseAnAnalyticsEvent(evenement)).toEqual(evenement);
  });

  it("refuse une version de modèle en préversion mal formée", () => {
    const evenement = un({
      model_version: "10.2.4-",
    });
    expect(parseAnAnalyticsEvent(evenement)).toBeUndefined();
  });

  it("refuse une version de l'app en préversion", () => {
    const evenement = un({
      app_version: "0.8.0-rc.1",
    });
    expect(parseAnAnalyticsEvent(evenement)).toBeUndefined();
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
