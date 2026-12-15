import type { Express, NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";

export type WriteLimits = { rattachement: number; journal: number };

const WRITE_LIMITS: WriteLimits = { rattachement: 60, journal: 600 };

export class ApiGuard {
  readonly #limits: WriteLimits;

  constructor(limits: WriteLimits = WRITE_LIMITS) {
    this.#limits = limits;
  }

  mountOn(app: Express): void {
    app.set("trust proxy", 1);
    app.use("/api", refuseOtherOrigins);
    app.post("/api/rattachement", perMinute(this.#limits.rattachement));
    app.post("/api/journal/v1/events", perMinute(this.#limits.journal));
    app.get("/api/journal/v1/alive", perMinute(APPELS_DE_LA_SONDE_PAR_MINUTE));
    app.get("/api/journal/v1/events", perMinute(PAGES_DE_LECTURE_PAR_MINUTE));
    app.get(
      "/api/journal/v1/diffusions",
      perMinute(LECTURES_DES_DIFFUSIONS_PAR_MINUTE),
    );
  }
}

const APPELS_DE_LA_SONDE_PAR_MINUTE = 10;

const PAGES_DE_LECTURE_PAR_MINUTE = 120;

const LECTURES_DES_DIFFUSIONS_PAR_MINUTE = 10;

function refuseOtherOrigins(req: Request, res: Response, next: NextFunction) {
  const origin = req.get("origin");
  if (req.method !== "POST" || origin === undefined || sameHost(origin, req)) {
    next();
    return;
  }
  res.status(403).json({ error: "origine refusée" });
}

function sameHost(origin: string, req: Request): boolean {
  return URL.canParse(origin) && new URL(origin).host === req.host;
}

function perMinute(limit: number) {
  return rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "trop de requêtes" },
  });
}
