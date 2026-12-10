import assert from "node:assert/strict";
import { test } from "node:test";
import { reduceLifecycle } from "../server/reference/cycle.mjs";

const debut = Date.parse("2026-01-01T10:00:00Z");
const at = (minutes) => new Date(debut + minutes * 60000).toISOString();

function evenement(id, sequence, type, minutes, extra = {}) {
  return {
    event_id: id,
    simulation_id: "simulation",
    sequence,
    type,
    occurred_at: at(minutes),
    version: "10.2.3",
    ...extra,
  };
}

test("une activité arrivée tard ne rouvre pas une session close : seule occurred_at pilote l'activité", () => {
  const events = [
    evenement("depart", 1, "simulation_started", 0),
    evenement("clic", 2, "navigation_clicked", 10, {
      activity_origin: "user",
    }),
    evenement("fin", 3, "simulation_closed", 40, {
      closure_reason: "inactivity",
    }),
    {
      ...evenement("tardif", 4, "navigation_clicked", 20, {
        activity_origin: "user",
      }),
      received_at: at(100),
    },
  ];
  const { rows } = reduceLifecycle(events, { now: at(120) });
  assert.equal(rows[0].closed.reason, "inactivity");
  assert.deepEqual(rows[0].history, []);
});
