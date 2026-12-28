import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";

const decompresser = promisify(gunzip);
const CIVILITES =
  /^(dr|docteur|doctoresse|medecin|medecins|kine|kines|kinesitherapeute|kinesitherapeutes|masseur|cabinet|liberal|liberale|mme|mlle|monsieur|madame|mr)$/;

function normaliser(texte) {
  return texte
    .toLowerCase()
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function index(mot) {
  let n = 0;
  for (const lettre of mot.slice(0, 2))
    n = (31 * n + lettre.charCodeAt(0)) % 96;
  return `p${String(n).padStart(2, "0")}`;
}

function recherche(q, filtre) {
  const cle = normaliser(q);
  const termes = cle.split(" ");
  const court = /^[a-z]{2}$/.test(cle);
  const prefixe = filtre === "cab";
  const mots =
    court && prefixe ? termes : termes.filter((t) => !CIVILITES.test(t));
  const noms = mots.filter((t) => t.length >= 2 && !/^\d/.test(t));
  const profession = termes.some((t) => /^kine/.test(t))
    ? 1
    : !(prefixe && court) &&
        termes.some((t) => /^(dr|medecin|docteur)$/.test(t))
      ? 0
      : null;
  return { court, prefixe, mots, noms, profession };
}

function correspond(ligne, lieux, demande) {
  const [id, nom, prenom, metier, i, mask] = ligne;
  const { court, prefixe, mots, profession } = demande;
  if (profession !== null && metier !== profession) return null;
  const famille = normaliser(nom),
    parts = famille.split(" ");
  if (court && !prefixe && famille !== mots[0]) return null;
  if (
    !mots.some(
      (t) =>
        t.length >= 2 &&
        parts.some((v) =>
          !prefixe && t.length < 3 ? v === t : v.startsWith(t),
        ),
    )
  )
    return null;
  const [voie, ville, x, y, ancien] = lieux[i];
  const cle = normaliser(`${prenom} ${ville} ${ancien}`);
  const champs = [...parts, ...cle.split(" ")];
  if (!mots.every((t) => champs.some((v) => v.startsWith(t)))) return null;
  if (!voie || !ville || !Number.isFinite(x) || !Number.isFinite(y))
    throw new Error();
  const rang =
    mots.includes(famille) || mots.join(" ") === famille
      ? 0
      : mots.some((t) => parts[0].startsWith(t))
        ? 2
        : 3;
  return { id, nom, prenom, metier, voie, ville, point: [x, y], mask, rang };
}

function comparer(a, b) {
  return (
    a.rang - b.rang ||
    a.nom.localeCompare(b.nom, "fr") ||
    a.prenom.localeCompare(b.prenom, "fr") ||
    a.ville.localeCompare(b.ville, "fr") ||
    a.voie.localeCompare(b.voie, "fr") ||
    a.id - b.id
  );
}

export class Cabinets {
  constructor(dossier) {
    this.dossier = dossier;
    this.cache = new Map();
  }

  async lire(cle) {
    if (!this.dossier) throw new Error();
    if (!this.cache.has(cle)) {
      const buffer = await readFile(join(this.dossier, `${cle}.bin`));
      const data = JSON.parse(
        (await decompresser(buffer, { maxOutputLength: 32000000 })).toString(
          "utf8",
        ),
      );
      if (!Array.isArray(data)) throw new Error();
      if (this.cache.size >= 16)
        this.cache.delete(this.cache.keys().next().value);
      this.cache.set(cle, data);
    }
    return this.cache.get(cle);
  }

  async chercher(q, filtre, offset) {
    const demande = recherche(q, filtre);
    const cles = new Set(demande.noms.map(index));
    if (!cles.size) return { resultats: [], total: 0, recherche: false };
    const [lieux, ...lots] = await Promise.all(
      ["lieux", ...cles].map((cle) => this.lire(cle)),
    );
    const choix = new Map();
    for (const lot of lots)
      for (const ligne of lot) {
        if (choix.has(ligne[0])) continue;
        const proposition = correspond(ligne, lieux, demande);
        if (proposition) choix.set(ligne[0], proposition);
      }
    const resultats = [...choix.values()]
      .sort(comparer)
      .slice(offset, offset + 8)
      .map(({ id: _, ...item }) => item);
    return {
      resultats,
      total: choix.size,
      recherche: true,
      lot: "cabinets-v14-20261218",
    };
  }

  route() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      const { q, filtre, offset } = req.body ?? {};
      if (
        typeof q !== "string" ||
        q.length > 120 ||
        !["all", "cab"].includes(filtre) ||
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        offset > 500000 ||
        offset % 8 !== 0
      )
        return res.status(400).json({ erreur: "Requête invalide." });
      try {
        return res.json(await this.chercher(q, filtre, offset));
      } catch {
        return res.status(503).json({ erreur: "Annuaire indisponible." });
      }
    };
  }
}
