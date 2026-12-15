import express, { type Request, type Response, type Router } from "express";
import type { JetonDeLecture } from "../journal/jeton-de-lecture.vo.ts";
import type {
  DiffusionLue,
  LireLesDiffusions,
} from "./lire-les-diffusions.usecase.ts";

export class DiffusionsReadingController {
  readonly #lireLesDiffusions: LireLesDiffusions;
  readonly #jeton: JetonDeLecture;

  constructor(lireLesDiffusions: LireLesDiffusions, jeton: JetonDeLecture) {
    this.#lireLesDiffusions = lireLesDiffusions;
    this.#jeton = jeton;
  }

  routes(): Router {
    const router = express.Router();
    router.get("/journal/v1/diffusions", (req, res) => this.#read(req, res));
    return router;
  }

  #read(req: Request, res: Response): void {
    if (!this.#jeton.autorise(req.get("authorization"))) {
      res.status(401).json({ error: "jeton manquant ou invalide" });
      return;
    }
    this.#lireLesDiffusions.execute().then(
      (diffusions) => res.json({ diffusions: diffusions.map(diffusionOf) }),
      (err: unknown) => {
        console.error("[simulateur] diffusions illisibles:", err);
        res.status(503).json({ error: "référentiel indisponible" });
      },
    );
  }
}

function diffusionOf({ etablissement, jour }: DiffusionLue) {
  return { establishment_id: etablissement, date: jour.enIso };
}
