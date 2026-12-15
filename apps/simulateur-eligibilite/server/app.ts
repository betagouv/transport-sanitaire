import express, { type Express } from "express";
import { ApiGuard, type WriteLimits } from "./api-guard.middleware.ts";
import type { Container } from "./container.ts";
import { rattachementRoutes } from "./rattachement/rattachement.controller.ts";

export type AppOptions = {
  dossierDist?: string;
  writeLimits?: WriteLimits;
};

export function creerApp(
  {
    referentiel,
    journalController,
    journalReadingController,
    diffusionsReadingController,
  }: Container,
  { dossierDist, writeLimits }: AppOptions = {},
): Express {
  const app = express();
  app.use(express.json({ limit: TAILLE_MAX_D_UNE_ECRITURE }));
  interdireIndexation(app);
  new ApiGuard(writeLimits).mountOn(app);

  app.use("/api", rattachementRoutes(referentiel));
  app.use("/api", journalController.routes());
  if (journalReadingController) {
    app.use("/api", journalReadingController.routes());
  }
  if (diffusionsReadingController) {
    app.use("/api", diffusionsReadingController.routes());
  }
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "route inconnue" });
  });

  if (dossierDist) {
    app.use(express.static(dossierDist));
    app.use((_req, res) => {
      res.sendFile("index.html", { root: dossierDist });
    });
  }

  return app;
}

const TAILLE_MAX_D_UNE_ECRITURE = "32kb";

function interdireIndexation(app: Express) {
  app.use((_req, res, next) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
  });
  app.get("/robots.txt", (_req, res) => {
    res.type("text/plain").send("User-agent: *\nDisallow: /\n");
  });
}
