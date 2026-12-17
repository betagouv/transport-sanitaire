import { fileURLToPath } from "node:url";
import express from "express";
import pg from "pg";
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
  app.use("/api", (_req, res) =>
    res.status(404).json({ title: "Route inconnue." }),
  );
  app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
  app.listen(Number(process.env.PORT || 4173), "0.0.0.0");
}

demarrer();
