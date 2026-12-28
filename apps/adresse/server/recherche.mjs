const PAGE = 8;
const FAMILLES = ["Sanitaire", "EHPAD", "SAMSAH"];
const MOTS_VIDES = new Set([
  "de",
  "du",
  "des",
  "la",
  "le",
  "les",
  "d",
  "l",
  "a",
  "en",
  "et",
]);

function normaliser(texte) {
  return texte
    .toLowerCase()
    .replaceAll("œ", "oe")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function termes(texte) {
  const mots = normaliser(texte).split(" ").filter(Boolean);
  const utiles = mots.filter((mot) => !MOTS_VIDES.has(mot));
  return (utiles.length ? utiles : mots).map((mot) =>
    mot === "chru" ? "chu" : mot,
  );
}

function expression(mots) {
  return mots
    .map((mot) =>
      mot === "dialyse" ? "(dialyse:* | hemodialyse:*)" : `${mot}:*`,
    )
    .join(" & ");
}

function valide(corps) {
  return (
    corps &&
    typeof corps === "object" &&
    typeof corps.q === "string" &&
    corps.q.length <= 120 &&
    Number.isSafeInteger(corps.offset) &&
    corps.offset >= 0 &&
    corps.offset <= 500000 &&
    corps.offset % PAGE === 0
  );
}

const CLE_SITE = `lower(translate(replace(coalesce(s.nom, ''), 'œ', 'oe'),
  'ÀÂÄÀÁÃÅÇÉÈÊËÍÌÎÏÓÒÔÖÕÚÙÛÜÝŸàâäáãåçéèêëíìîïóòôöõúùûüýÿ',
  'AAAAAAACEEEEIIIIOOOOOUUUUYYaaaaaaceeeeiiiiooooouuuuyy'))`;

const RECHERCHE_SITES = `
WITH matches AS (
  SELECT s.eg, s.nom, s.nom_court, s.famille, s.categorie, s.voie, s.cp, s.ville, s.commune,
         f.publication AS date_source,
         CASE WHEN s.eg = $1 OR ${CLE_SITE} = $1 THEN 0
              WHEN ${CLE_SITE} LIKE $1 || '%' THEN 1 ELSE 2 END AS rang
  FROM adresse_recette.site s
  JOIN adresse_recette.source f ON f.cle = 'finess'
  WHERE s.famille = ANY($3::text[])
    AND (s.eg = $1 OR ($2 <> '' AND to_tsvector('simple', s.cle) @@ to_tsquery('simple', $2)))
    AND (length($1) > 1 OR ${CLE_SITE} LIKE $1 || '%')
), page AS (
  SELECT * FROM matches ORDER BY rang, nom NULLS LAST, ville NULLS LAST, eg OFFSET $4 LIMIT 8
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
       (SELECT count(*)::int FROM matches) AS total,
       coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY rang, nom NULLS LAST, ville NULLS LAST, eg) FROM page), '[]'::jsonb) AS resultats`;

const SERVICES_RATTACHES = `
WITH selection AS (
  SELECT eg, gestionnaire FROM adresse_recette.site WHERE eg = $1 AND famille = 'Sanitaire'
), matches AS (
  SELECT u.eg, u.uid, u.nom, s.nom AS site, s.ville AS ville_site,
         u.voie, u.cp, u.ville, s.voie AS voie_site, s.cp AS cp_site,
         s.commune AS commune_site, u.activites, r.publication AS date_source,
         CASE WHEN u.cle = $2 THEN 0 WHEN u.cle LIKE $2 || '%' THEN 1 ELSE 2 END AS rang
  FROM selection a
  JOIN adresse_recette.site s ON s.famille = 'Sanitaire' AND
    (s.eg = a.eg OR (nullif(a.gestionnaire, '') IS NOT NULL AND s.gestionnaire = a.gestionnaire))
  JOIN adresse_recette.unite u ON u.eg = s.eg
  JOIN adresse_recette.source r ON r.cle = 'ror' || u.region
  WHERE $2 = '' OR to_tsvector('simple', u.cle) @@ to_tsquery('simple', $3)
), page AS (
  SELECT * FROM matches ORDER BY CASE WHEN $2 = '' THEN 0 ELSE rang END, nom NULLS LAST, eg, uid OFFSET $4 LIMIT 8
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
       EXISTS (SELECT 1 FROM selection) AS établissement,
       (SELECT count(*)::int FROM matches) AS total,
       coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY CASE WHEN $2 = '' THEN 0 ELSE rang END, nom NULLS LAST, eg, uid) FROM page), '[]'::jsonb) AS resultats`;

export class Recherche {
  constructor(base) {
    this.base = base;
  }

  sites() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      const corps = req.body;
      if (
        !valide(corps) ||
        !["all", "hospital", "social"].includes(corps.filtre)
      ) {
        return res.status(400).json({ erreur: "Requête invalide." });
      }
      const q = normaliser(corps.q);
      if (
        !q ||
        (corps.filtre !== "all" && q.length < 2) ||
        (/^\d+$/.test(q) && q.length !== 9)
      ) {
        return res.json({ total: 0, resultats: [], recherche: false });
      }
      const familles =
        corps.filtre === "hospital"
          ? ["Sanitaire"]
          : corps.filtre === "social"
            ? ["EHPAD", "SAMSAH"]
            : FAMILLES;
      return this.interroger(res, RECHERCHE_SITES, [
        q,
        expression(termes(q)),
        familles,
        corps.offset,
      ]);
    };
  }

  services() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      const corps = req.body;
      if (
        !valide(corps) ||
        typeof corps.eg !== "string" ||
        !/^\d{9}$/.test(corps.eg)
      ) {
        return res.status(400).json({ erreur: "Requête invalide." });
      }
      const q = normaliser(corps.q);
      return this.interroger(res, SERVICES_RATTACHES, [
        corps.eg,
        q,
        expression(termes(q)),
        corps.offset,
      ]);
    };
  }

  async interroger(res, requete, paramètres) {
    try {
      const { rows } = await this.base.query(requete, paramètres);
      const résultat = rows[0];
      if (!résultat?.lot) {
        return res.status(503).json({ erreur: "Données indisponibles." });
      }
      if (résultat.établissement === false) {
        return res.status(404).json({ erreur: "Établissement inconnu." });
      }
      return res.json({
        lot: résultat.lot,
        total: résultat.total,
        resultats: résultat.resultats,
        recherche: true,
      });
    } catch {
      return res.status(503).json({ erreur: "Données indisponibles." });
    }
  }
}
