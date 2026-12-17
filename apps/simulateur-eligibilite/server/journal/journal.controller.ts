import express, { type Request, type Response, type Router } from "express";
import {
  explainARefusal,
  parseAnAnalyticsEvent,
} from "../../shared/analytics/event.schema.ts";
import type { CheckAlive } from "./check-alive.usecase.ts";
import type { CollectAnEvent, Collected } from "./collect-an-event.usecase.ts";

type JournalNonConfigure = undefined;

export class JournalController {
  readonly #collectAnEvent: CollectAnEvent;
  readonly #checkAlive: CheckAlive | JournalNonConfigure;

  constructor(
    collectAnEvent: CollectAnEvent,
    checkAlive: CheckAlive | JournalNonConfigure,
  ) {
    this.#collectAnEvent = collectAnEvent;
    this.#checkAlive = checkAlive;
  }

  routes(): Router {
    const router = express.Router();
    router.post("/journal/v1/events", (req, res) => this.#collect(req, res));
    router.get("/journal/v1/alive", (_req, res) => this.#alive(res));
    return router;
  }

  #alive(res: Response): void {
    if (!this.#checkAlive) {
      res.status(404).json({ alive: false, error: "journal non configuré" });
      return;
    }
    this.#checkAlive.execute(new Date()).then(
      (alive) => res.status(alive ? 200 : 503).json({ alive }),
      (err: unknown) => {
        console.error("[simulateur] journal indisponible:", err);
        res.status(503).json({ alive: false });
      },
    );
  }

  #collect(req: Request, res: Response): void {
    const event = parseAnAnalyticsEvent(req.body);
    if (!event) {
      const reason = explainARefusal(req.body);
      console.warn(`[simulateur] journal : envoi refusé, ${reason}`);
      res.status(400).json({ error: "événement hors contrat" });
      return;
    }
    this.#collectAnEvent.execute(event).then(
      (collected) => respond(res, collected),
      (err: unknown) => {
        console.error("[simulateur] journal indisponible:", err);
        res.status(503).json({ error: "journal indisponible" });
      },
    );
  }
}

function respond(res: Response, collected: Collected) {
  if (collected === "quarantined") {
    console.warn("[simulateur] journal : rattachement hors du référentiel");
    res.status(422).json({ error: "rattachement hors du référentiel" });
    return;
  }
  if (collected === "collision") {
    console.warn("[simulateur] journal : même identité, autre contenu");
    res.status(409).json({ error: "identifiant déjà pris" });
    return;
  }
  res.status(204).end();
}
