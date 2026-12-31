CREATE TABLE organisation AS SELECT DISTINCT * FROM rattachement;
CREATE INDEX ON organisation(eg);
CREATE TABLE unite AS SELECT DISTINCT * FROM offre;
ALTER TABLE unite ADD PRIMARY KEY(eg,uid);
CREATE INDEX ON site(gestionnaire);
CREATE INDEX ON site USING gin(to_tsvector('simple',cle));
CREATE INDEX ON unite USING gin(to_tsvector('simple',cle));
CREATE VIEW perimetre AS
  SELECT s.*, EXISTS (SELECT 1 FROM organisation o WHERE o.eg=s.eg) AS rapproche
  FROM site s WHERE famille IN ('Sanitaire','SAMSAH','EHPAD') AND (
    left(commune,2) BETWEEN '01' AND '95' OR left(commune,2) IN ('2A','2B')
    OR left(commune,3) IN ('971','972','973','974','976')
  );
CREATE TABLE multisite AS
  SELECT o.ej, o.nom, o.nom_long, o.cle, count(*)::int AS sites
  FROM organisme o JOIN perimetre p ON p.gestionnaire = o.ej
  WHERE o.statut IN ('10','11','12','13','14','15')
  GROUP BY o.ej HAVING count(*) > 1 AND bool_or(p.famille = 'Sanitaire');
ALTER TABLE multisite ADD PRIMARY KEY(ej);
CREATE INDEX ON multisite USING gin(to_tsvector('simple',cle));
ANALYZE multisite;
CREATE TABLE cabinet_candidat AS
  WITH candidats AS (
    SELECT 'rpps' AS source, NULL::text AS fichier, a.* FROM activite a
    UNION ALL
    SELECT 'ror'||p.region, p.fichier, p.identite, p.profession, p.nom, p.prenom,
      l.numero, NULL::text, l.type_voie, l.voie, l.cp, NULL::text, l.ville
    FROM professionnel p JOIN lieu l USING(region,fichier,id)
  )
  SELECT DISTINCT dense_rank() OVER (ORDER BY identite) AS personne,
    profession, nom, prenom, numero, indice, type_voie, voie, cp, commune,
    ville, source, fichier FROM candidats;
ALTER TABLE cabinet_candidat ADD FOREIGN KEY(source) REFERENCES source(cle);
CREATE INDEX ON cabinet_candidat(personne,profession);
CREATE INDEX ON cabinet_candidat USING gin(to_tsvector('simple',nom));
ANALYZE site;
ANALYZE unite;
ANALYZE cabinet_candidat;
