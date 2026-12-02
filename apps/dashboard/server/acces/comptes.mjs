// Comptes du dashboard et sessions opaques stockées dans sa base PostgreSQL.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { MotDePasse } from "./mot-de-passe.mjs";

const empreinteFictive = `${"0".repeat(32)}:${"0".repeat(128)}`;
export class Comptes {
  #db;
  constructor(db) {
    this.#db = db;
  }
  async initialiser(email, empreinte) {
    await this.#db.query(`CREATE TABLE IF NOT EXISTS dashboard_comptes (
      id text PRIMARY KEY, email text UNIQUE NOT NULL, empreinte text NOT NULL,
      proprietaire boolean NOT NULL DEFAULT false, revision integer NOT NULL DEFAULT 1);
      CREATE UNIQUE INDEX IF NOT EXISTS dashboard_proprietaire ON dashboard_comptes (proprietaire) WHERE proprietaire;
      CREATE TABLE IF NOT EXISTS dashboard_sessions (
      cle text PRIMARY KEY, compte text NOT NULL REFERENCES dashboard_comptes(id) ON DELETE CASCADE,
      revision integer NOT NULL, fin timestamptz NOT NULL, activite timestamptz NOT NULL);
      CREATE INDEX IF NOT EXISTS dashboard_sessions_fin ON dashboard_sessions(fin);
      CREATE TABLE IF NOT EXISTS dashboard_tentatives (
      cle text PRIMARY KEY, nombre integer NOT NULL, fin timestamptz NOT NULL)`);
    if (email && empreinte && MotDePasse.formatValide(empreinte)) {
      await this.#db.query(
        "INSERT INTO dashboard_comptes(id,email,empreinte,proprietaire) VALUES($1,$2,$3,true) ON CONFLICT DO NOTHING",
        [randomUUID(), adresse(email), empreinte],
      );
    }
  }
  async limite(cle, maximum) {
    const { rows } = await this.#db.query(
      `INSERT INTO dashboard_tentatives(cle,nombre,fin) VALUES($1,1,now()+interval '15 minutes')
    ON CONFLICT(cle) DO UPDATE SET nombre=CASE WHEN dashboard_tentatives.fin<=now() THEN 1 ELSE dashboard_tentatives.nombre+1 END,
    fin=CASE WHEN dashboard_tentatives.fin<=now() THEN excluded.fin ELSE dashboard_tentatives.fin END RETURNING nombre`,
      [digest(cle)],
    );
    return rows[0].nombre <= maximum;
  }
  async connecter(email, secret) {
    const {
      rows: [compte],
    } = await this.#db.query(
      "SELECT id,empreinte,revision FROM dashboard_comptes WHERE email=$1",
      [adresse(email)],
    );
    const valide = await MotDePasse.correspond(
      secret,
      compte?.empreinte ?? empreinteFictive,
    );
    if (!valide || !compte) return null;
    const cle = randomBytes(32).toString("hex");
    await this.#db.query(
      "INSERT INTO dashboard_sessions(cle,compte,revision,fin,activite) VALUES($1,$2,$3,now()+interval '8 hours',now())",
      [digest(cle), compte.id, compte.revision],
    );
    return cle;
  }
  async session(cle) {
    if (!cle || !/^[0-9a-f]{64}$/.test(cle)) return null;
    const { rows } = await this.#db.query(
      `UPDATE dashboard_sessions s SET activite=now() FROM dashboard_comptes c
    WHERE s.cle=$1 AND c.id=s.compte AND c.revision=s.revision AND s.fin>now() AND s.activite>now()-interval '30 minutes'
    RETURNING c.id,c.email,c.proprietaire`,
      [digest(cle)],
    );
    return rows[0] ?? null;
  }
  async fermer(cle) {
    await this.#db.query("DELETE FROM dashboard_sessions WHERE cle=$1", [
      digest(cle),
    ]);
  }
  async nettoyer() {
    await this.#db.query(
      "DELETE FROM dashboard_sessions WHERE fin <= now() OR activite <= now()-interval '30 minutes'",
    );
    await this.#db.query("DELETE FROM dashboard_tentatives WHERE fin <= now()");
  }
  async lister() {
    return (
      await this.#db.query(
        "SELECT id,email,proprietaire FROM dashboard_comptes ORDER BY email",
      )
    ).rows;
  }
  async creer(email, secret) {
    const id = randomUUID();
    const result = await this.#db.query(
      "INSERT INTO dashboard_comptes(id,email,empreinte) VALUES($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id",
      [id, adresse(email), await MotDePasse.empreinte(secret)],
    );
    return result.rows.length === 1;
  }
  async reinitialiser(id, secret) {
    return (
      (
        await this.#db.query(
          "UPDATE dashboard_comptes SET empreinte=$1,revision=revision+1 WHERE id=$2 RETURNING id",
          [await MotDePasse.empreinte(secret), id],
        )
      ).rows.length === 1
    );
  }
  async retirer(id) {
    return (
      (
        await this.#db.query(
          "DELETE FROM dashboard_comptes WHERE id=$1 AND NOT proprietaire RETURNING id",
          [id],
        )
      ).rows.length === 1
    );
  }
}
// ---- implémentation ----
function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}
function adresse(email) {
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  )
    throw new Error("Adresse e-mail invalide.");
  return email.trim().toLowerCase();
}
