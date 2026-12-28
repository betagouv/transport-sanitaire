import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import pg from "pg";
import { Cabinets } from "./cabinets.mjs";
import { Ign } from "./ign.mjs";
import { Recherche } from "./recherche.mjs";
import { Sante } from "./sante.mjs";

const NOMBRE_DE_PROXYS_DE_SCALINGO = 1;

function demarrer() {
  const url = process.env.DATABASE_URL || process.env.SCALINGO_POSTGRESQL_URL;
  if (!url)
    throw new Error(
      "La base PostgreSQL de l'app adresse doit être configurée.",
    );
  const base = new pg.Pool({ connectionString: url });
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", NOMBRE_DE_PROXYS_DE_SCALINGO);
  app.get("/api/sante", new Sante(base).routes());
  installerRecherche(app);
  app.use("/api", (_req, res) =>
    res.status(404).json({ title: "Route inconnue." }),
  );
  app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
  app.listen(Number(process.env.PORT || 4173), "0.0.0.0");
}

function installerRecherche(app) {
  if (process.env.FF_RECHERCHE_NATIONALE !== "true") {
    const accueil = readFileSync(
      new URL("../dist/etat.html", import.meta.url),
      "utf8",
    );
    app.get(["/", "/index.html"], (_req, res) =>
      res.type("html").send(accueil),
    );
    return;
  }
  const connexion = process.env.ADRESSE_RECHERCHE_URL;
  if (!connexion)
    throw new Error("Une base de recherche isolée doit être configurée.");
  const lecture = new pg.Pool({
    connectionString: connexion,
    statement_timeout: 5000,
    query_timeout: 6000,
  });
  servirRoutes(app, new Recherche(lecture));
}

function servirRoutes(app, recherche) {
  app.use("/api/recherche", express.json({ limit: "2kb" }));
  app.post("/api/recherche/sites", recherche.sites());
  app.post("/api/recherche/services", recherche.services());
  app.post("/api/recherche/implantations", recherche.implantations());
  app.post("/api/recherche/adresses-sociales", recherche.adressesSociales());
  app.post("/api/recherche/services-directs", recherche.servicesDirects());
  app.post("/api/recherche/adresses", new Ign().route());
  app.post(
    "/api/recherche/cabinets",
    new Cabinets(process.env.ADRESSE_INDEX_CABINETS_V14).route(),
  );
  app.use("/api/recherche", (erreur, _req, res, _next) => {
    const statut = erreur.status === 413 ? 413 : 400;
    res
      .set("Cache-Control", "no-store")
      .status(statut)
      .json({ erreur: "Requête invalide." });
  });
}

demarrer();
