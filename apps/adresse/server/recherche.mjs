const PAGE = 8;
const FINESS = /^(?:[0-9]{2}|2[AB])[0-9]{7}$/i;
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
      mot.length >= 2 && "dialyse".startsWith(mot)
        ? `(${mot}:* | hemo${mot}:*)`
        : `${mot}:*`,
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
WITH candidats AS (
  SELECT s.eg, s.nom, s.nom_court, s.famille, s.categorie, s.voie, s.cp, s.ville, s.commune,
         m.ej, m.nom AS etablissement, m.sites, m.cle AS alias,
         CASE WHEN s.eg = $1 OR ${CLE_SITE} = $1 THEN 0
              WHEN ${CLE_SITE} LIKE $1 || '%' THEN 2 ELSE 3 END AS rang
  FROM adresse_recette.perimetre s
  LEFT JOIN adresse_recette.multisite m ON s.gestionnaire = m.ej AND s.famille = 'Sanitaire'
    AND (s.eg = $1 OR m.ej = $1 OR to_tsvector('simple', m.cle) @@ to_tsquery('simple', $2))
  WHERE s.famille = ANY($3::text[])
    AND (s.eg = $1 OR m.ej = $1 OR ($1 !~ '^([0-9]{2}|2[AB])[0-9]{7}$' AND to_tsvector('simple', s.cle) @@ to_tsquery('simple', $2)))
    AND (length($1) > 1 OR ${CLE_SITE} LIKE $1 || '%' OR m.cle LIKE $5 || '%')
), matches AS (
  SELECT eg, ej, nom, nom_court, famille, categorie, voie, cp, ville, commune, rang,
         etablissement, coalesce(sites,1) AS sites
  FROM candidats WHERE ej IS NULL OR eg = $1
  UNION ALL
  SELECT NULL, ej, etablissement, NULL, 'Sanitaire', NULL, NULL, NULL, NULL, NULL,
         CASE WHEN ej = $1 OR lower(etablissement) = $5 THEN 0
              WHEN alias LIKE $5 || '%' THEN 1 ELSE min(rang) END,
         etablissement, sites
  FROM candidats WHERE ej IS NOT NULL AND eg <> $1
  GROUP BY ej, etablissement, sites, alias
), page AS (
  SELECT m.*, f.publication AS date_source FROM matches m
  JOIN adresse_recette.source f ON f.cle = 'finess'
  ORDER BY rang, nom NULLS LAST, ville NULLS LAST, eg, ej OFFSET $4 LIMIT 8
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
       (SELECT count(*)::int FROM matches) AS total,
       coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY rang, nom NULLS LAST, ville NULLS LAST, eg, ej) FROM page), '[]'::jsonb) AS resultats`;

const TITRE_SERVICE = `array_to_string(ARRAY(
  SELECT mot FROM unnest(string_to_array(u.cle, ' ')) AS t(mot)
  WHERE mot <> ALL(string_to_array(lower(coalesce(u.ville, s.ville, '')), ' '))
  AND mot NOT IN ('chu','chru','service','unite')
), ' ')`;

const COLONNES_SERVICE = `u.eg, u.uid, u.nom, s.nom AS site, s.ville AS ville_site,
  u.voie, u.cp, u.ville, s.voie AS voie_site, s.cp AS cp_site,
  s.commune AS commune_site, u.activites, r.publication AS date_source,
  (SELECT publication FROM adresse_recette.source WHERE cle = 'finess') AS date_site`;

const SERVICES_RATTACHES = `
WITH selection AS (
  SELECT s.eg FROM adresse_recette.perimetre s
  WHERE $5 = 'eg' AND s.eg = $1 AND s.famille = 'Sanitaire'
  UNION ALL
  SELECT s.eg FROM adresse_recette.perimetre s
  JOIN adresse_recette.multisite m ON s.gestionnaire = m.ej
  WHERE $5 = 'ej' AND m.ej = $1
), matches AS (
  SELECT ${COLONNES_SERVICE},
         CASE WHEN u.cle = $2 THEN 0 WHEN u.cle LIKE $2 || '%' THEN 1 ELSE 2 END AS rang
  FROM selection a
  JOIN adresse_recette.perimetre s ON s.eg = a.eg
  JOIN adresse_recette.unite u ON u.eg = s.eg
  JOIN adresse_recette.source r ON r.cle = 'ror' || u.region
  WHERE u.activites > 0 AND ($2 = '' OR
    (to_tsvector('simple', u.cle) @@ to_tsquery('simple', $3)
    AND to_tsvector('simple', ${TITRE_SERVICE}) @@ to_tsquery('simple', $3)))
    AND (length($2) <> 1 OR u.cle LIKE $2 || '%')
), page AS (
  SELECT * FROM matches ORDER BY CASE WHEN $2 = '' THEN 0 ELSE rang END, nom NULLS LAST, eg, uid OFFSET $4 LIMIT 8
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
       EXISTS (SELECT 1 FROM selection) AS établissement,
       (SELECT count(*)::int FROM matches) AS total,
       coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY CASE WHEN $2 = '' THEN 0 ELSE rang END, nom NULLS LAST, eg, uid) FROM page), '[]'::jsonb) AS resultats`;

const SERVICES_DIRECTS = `
WITH matches AS (
  SELECT ${COLONNES_SERVICE},
    CASE WHEN u.cle = $1 THEN 0 WHEN u.cle LIKE $1 || '%' THEN 1 ELSE 2 END AS rang
  FROM adresse_recette.unite u
  JOIN adresse_recette.perimetre s ON u.eg = s.eg
  JOIN adresse_recette.source r ON r.cle = 'ror' || u.region
  WHERE u.activites > 0
    AND to_tsvector('simple', u.cle) @@ to_tsquery('simple', $2)
    AND to_tsvector('simple', ${TITRE_SERVICE}) @@ to_tsquery('simple', $2)
    AND to_tsvector('simple', concat_ws(' ',u.cle,s.cle,u.cp,u.ville)) @@ to_tsquery('simple', $3)
), page AS (
  SELECT * FROM matches ORDER BY rang, nom NULLS LAST, eg, uid OFFSET $4 LIMIT 8
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
       (SELECT count(*)::int FROM matches) AS total,
       coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY rang, nom NULLS LAST, eg, uid) FROM page), '[]'::jsonb) AS resultats`;

const IMPLANTATIONS = `
WITH membres AS (
  SELECT s.eg, s.nom, s.nom_court, s.voie, s.cp, s.ville, s.commune, f.publication AS date_source
  FROM adresse_recette.perimetre s
  JOIN adresse_recette.multisite m ON m.ej = s.gestionnaire
  JOIN adresse_recette.source f ON f.cle = 'finess'
  WHERE m.ej = $1 AND ($2 = '' OR to_tsvector('simple', s.cle) @@ to_tsquery('simple', $2))
  AND EXISTS (SELECT 1 FROM adresse_recette.unite u WHERE u.eg = s.eg AND u.activites > 0)
), page AS (
  SELECT * FROM membres ORDER BY nom, eg OFFSET $3 LIMIT 8
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
  (SELECT count(*)::int FROM membres) AS total,
  coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY nom, eg) FROM page), '[]'::jsonb) AS resultats`;

const ADRESSES_SOCIALES = `
WITH propositions AS (
  SELECT DISTINCT u.voie, u.cp, u.ville, r.publication AS date_source
  FROM adresse_recette.perimetre s
  JOIN adresse_recette.unite u ON u.eg = s.eg
  JOIN adresse_recette.source r ON r.cle = 'ror' || u.region
  WHERE s.eg = $1 AND s.famille = 'SAMSAH' AND u.activites > 0
  LIMIT 2
)
SELECT (SELECT nom FROM adresse_recette.courant) AS lot,
  (SELECT count(*)::int FROM propositions) AS total,
  coalesce((SELECT jsonb_agg(to_jsonb(p)) FROM propositions p),'[]'::jsonb) AS resultats`;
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
      const q = FINESS.test(corps.q.trim())
        ? corps.q.trim().toUpperCase()
        : normaliser(corps.q);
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
        termes(q).join(" "),
      ]);
    };
  }

  services() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      const corps = req.body;
      if (
        !valide(corps) ||
        "eg" in corps === "ej" in corps ||
        typeof (corps.eg ?? corps.ej) !== "string" ||
        !FINESS.test(corps.eg ?? corps.ej)
      ) {
        return res.status(400).json({ erreur: "Requête invalide." });
      }
      const q = normaliser(corps.q);
      return this.interroger(res, SERVICES_RATTACHES, [
        (corps.eg ?? corps.ej).toUpperCase(),
        q,
        expression(termes(q)),
        corps.offset,
        "eg" in corps ? "eg" : "ej",
      ]);
    };
  }

  implantations() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      const corps = req.body;
      if (
        !valide(corps) ||
        typeof corps.ej !== "string" ||
        !FINESS.test(corps.ej)
      )
        return res.status(400).json({ erreur: "Requête invalide." });
      return this.interroger(res, IMPLANTATIONS, [
        corps.ej.toUpperCase(),
        expression(termes(corps.q)),
        corps.offset,
      ]);
    };
  }

  adressesSociales() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      const eg = req.body?.eg;
      if (typeof eg !== "string" || !FINESS.test(eg))
        return res.status(400).json({ erreur: "Requête invalide." });
      return this.interroger(res, ADRESSES_SOCIALES, [eg.toUpperCase()]);
    };
  }

  servicesDirects() {
    return async (req, res) => {
      res.set("Cache-Control", "no-store");
      if (!valide(req.body)) {
        return res.status(400).json({ erreur: "Requête invalide." });
      }
      const q = normaliser(req.body.q);
      if (q.replaceAll(" ", "").length < 2 || !/[a-z]/.test(q)) {
        return res.json({ total: 0, resultats: [], recherche: false });
      }
      const mots = termes(q);
      return this.interroger(res, SERVICES_DIRECTS, [
        q,
        mots.map((mot) => expression([mot])).join(" | "),
        expression(mots),
        req.body.offset,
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
