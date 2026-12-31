import { setInterval } from "node:timers";
import { fileURLToPath } from "node:url";
import express from "express";
import pg from "pg";
import { accesRoutes } from "./acces/acces.routes.mjs";
import { Comptes } from "./acces/comptes.mjs";
import { Collecte } from "./journal/collecte.mjs";
import { LecteurDesDiffusions } from "./journal/diffusions.mjs";
import { ReferentielLibelles } from "./journal/dimensions.mjs";
import { JournalClient } from "./journal/journal-client.mjs";
import { restitutionRoutes } from "./journal/restitution.routes.mjs";
import { suivreRestitution } from "./journal/suivi-de-restitution.mjs";

const NOMBRE_DE_PROXYS_DE_SCALINGO = 1;

async function demarrer() {
  const url = process.env.DATABASE_URL || process.env.SCALINGO_POSTGRESQL_URL;
  if (!url)
    throw new Error("La base PostgreSQL du dashboard doit être configurée.");
  const comptes = new Comptes(connexionPostgresAvecLesModesLibpq(url));
  await comptes.initialiser(
    process.env.DASHBOARD_OWNER_EMAIL,
    process.env.DASHBOARD_OWNER_PASSWORD_HASH,
  );
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", NOMBRE_DE_PROXYS_DE_SCALINGO);
  monterRoutes(app, comptes);
  app.use(erreur);
  nettoyerRegulierement(comptes);
  app.listen(Number(process.env.PORT || 4173), "0.0.0.0");
}
function monterRoutes(app, comptes) {
  app.use(["/api/v1/auth", "/api/v1/admin"], express.json({ limit: "8kb" }));
  const origin = new URL(
    process.env.DASHBOARD_ORIGIN ||
      "https://data.transportsanitaire.beta.gouv.fr",
  ).origin;
  app.post("/api/v1/analytics/query", suivreRestitution);
  app.use("/api/v1", accesRoutes(comptes, origin));
  monterCorpsDesGrandesSelectionsApresLaSession(app);
  app.use("/api/v1/analytics", express.json({ limit: "8kb" }));
  monterJournal(app);
  app.use("/api", (_req, res) =>
    res.status(404).json({ title: "Route inconnue." }),
  );
  app.get("/connexion", (_req, res) => res.redirect("/"));
  app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
}
function monterCorpsDesGrandesSelectionsApresLaSession(app) {
  app.use("/api/v1/analytics/snapshots", express.json({ limit: "1mb" }));
}
function connexionPostgresAvecLesModesLibpq(url) {
  const connexion = new URL(url);
  if (
    connexion.searchParams.has("sslmode") &&
    !connexion.searchParams.has("uselibpqcompat")
  ) {
    connexion.searchParams.set("uselibpqcompat", "true");
  }
  const pool = new pg.Pool({ connectionString: connexion.toString() });
  pool.on("error", (erreur) =>
    console.error(
      "Connexion PostgreSQL inactive perdue.",
      erreur.code ?? erreur.name,
    ),
  );
  return pool;
}
function nettoyerRegulierement(comptes) {
  setInterval(
    () =>
      comptes
        .nettoyer()
        .catch(() => console.error("Nettoyage des sessions différé.")),
    900000,
  ).unref();
}
function monterJournal(app) {
  if (process.env.JOURNAL_READ_TOKEN) {
    const collecte = new Collecte(
      new JournalClient(process.env.JOURNAL_READ_TOKEN),
      process.env.DASHBOARD_JOURNAL_ENVIRONMENT,
    );
    const synchroniser = () =>
      collecte
        .actualiser()
        .catch(() => console.error("Lecture du journal différée."));
    synchroniser();
    setInterval(synchroniser, 60000).unref();
    app.use(
      "/api/v1/analytics",
      restitutionRoutes(
        collecte,
        new ReferentielLibelles(),
        new LecteurDesDiffusions(process.env.JOURNAL_READ_TOKEN),
      ),
    );
  } else
    app.use("/api/v1/analytics", (_req, res) =>
      res.status(503).json({ title: "Journal à configurer." }),
    );
}

function erreur(err, _req, res, _next) {
  const client = [
    "Adresse e-mail invalide.",
    "Choisissez un mot de passe de 12 à 128 caractères.",
  ].includes(err.message);
  if (client) return res.status(422).json({ title: err.message });
  if (err.status === 400 || err.status === 413)
    return res.status(err.status).json({ title: "Requête invalide." });
  res.status(503).json({ title: "Service momentanément indisponible." });
}
demarrer().catch((err) => {
  console.error("Démarrage du dashboard impossible.", err.code ?? err.name);
  process.exitCode = 1;
});
