CREATE TABLE source (
  cle text PRIMARY KEY, publication date NOT NULL, url text NOT NULL,
  sha256 text NOT NULL, bilan jsonb NOT NULL
);
CREATE TABLE site (
  eg text PRIMARY KEY, gestionnaire text, categorie text NOT NULL,
  famille text NOT NULL, nom text, nom_court text, voie text,
  cp text, ville text, commune text, latitude text, longitude text, cle text
);
CREATE TABLE organisme (
  ej text PRIMARY KEY, nom text NOT NULL, nom_long text, cle text NOT NULL, statut text
);
CREATE TEMP TABLE rattachement (
  region text, fichier text, eg text NOT NULL, categorie text
) ON COMMIT DROP;
CREATE TEMP TABLE offre (
  region text, fichier text, eg text, uid text, nom text, voie text,
  cp text, ville text, liens integer, activites integer, cle text
) ON COMMIT DROP;
CREATE TEMP TABLE lieu (
  region text, fichier text, id text, numero text, type_voie text, voie text,
  cp text, ville text
) ON COMMIT DROP;
CREATE TEMP TABLE professionnel (
  region text, fichier text, id text, identite text NOT NULL,
  profession text, nom text, prenom text
) ON COMMIT DROP;
CREATE TEMP TABLE activite (
  identite text NOT NULL, profession text, nom text, prenom text,
  numero text, indice text, type_voie text, voie text, cp text,
  commune text, ville text
) ON COMMIT DROP;
