# Adresse

Socle de l'expérimentation sur le référentiel des adresses. Un front Vite, un
serveur Express et une base PostgreSQL, déployés sur leur propre app Scalingo.
La préparation des lots nationaux se teste séparément de l’application Web.

## Commandes

| Commande | Ce qu'elle fait |
|---|---|
| `pnpm --filter adresse dev` | démarre Vite pour travailler sur l'interface |
| `pnpm --filter adresse build` | construit l'interface dans `dist/` |
| `pnpm --filter adresse start` | sert l'interface et l'API sur `PORT` |
| `pnpm --filter adresse test` | vérifie la route de santé |
| `pnpm --filter adresse verifier` | lance Biome, le contrôle des types, les tests et le build |

## Configuration

Le Procfile et les scripts racine sélectionnent cette app avec
`DEPLOY_APP=adresse`.

| Variable serveur | Usage |
|---|---|
| `DATABASE_URL` ou `SCALINGO_POSTGRESQL_URL` | Connexion à la base PostgreSQL de l'app |
| `PORT` | Port d'écoute, posé par Scalingo |

## Après déploiement

- La page d'accueil s'affiche.
- `GET /api/sante` répond 200 quand la base répond, 503 sinon.

## Préparer un lot national en base de recette

Le traitement autonome de `import/` lit les [implantations FINESS+](https://www.data.gouv.fr/datasets/finess-structures-1), les [offres des 18 régions ROR](https://www.data.gouv.fr/datasets/offres-de-sante-sanitaire-medico-social-et-de-ville-en-france-metropolitaine-et-drom-1) et les [activités en libre accès du RPPS](https://www.data.gouv.fr/datasets/annuaire-sante-extractions-des-donnees-en-libre-acces-des-professionnels-intervenant-dans-le-systeme-de-sante-rpps).
Il prépare les données de travail du moteur. La recherche serveur de recette est désactivée par défaut.

Utiliser une base de recette isolée avec droit de création de schémas.
Fournir sa connexion par la variable secrète `ADRESSE_RECETTE_URL`.
Cette commande ignore la variable du serveur Web. Ne jamais déposer les
exports, une sauvegarde ou des identifiants dans le dépôt. Conserver les
lots uniquement le temps de la recette, dans une base à accès restreint.

Exécuter ces commandes depuis `apps/adresse` avec Python 3.12 et PostgreSQL 16.

```sh
python3 -m venv import/.venv
import/.venv/bin/python -m pip install -r import/requirements.txt
import/.venv/bin/python import/test_lots.py
import/.venv/bin/python import/lots.py preparer essai_01
```

Pour tester la bascule avec deux jeux fictifs, renseigner `ADRESSE_TEST_URL`
avec une base de test vide et exécuter `import/.venv/bin/python import/test_bascule.py`.
Le test annule sa transaction à la fin.

La commande `preparer` vérifie la liste, la taille et l’empreinte des fichiers avant
extraction. Elle conserve les métadonnées et les volumes par source, puis
crée le schéma `adresse_lot_essai_01` dans une transaction. Le dossier
temporaire disparaît à la fin. Un chargement interrompu laisse les vues de
recette inchangées. Chaque nouvel essai demande un nom de lot distinct.

Comparer les volumes, les dates de publication et les dates des fichiers
XML avec le chargement précédent. Contrôler les unités sans rattachement
et les forts écarts de volume avant de changer de lot.

```sql
SELECT nom, volumes FROM adresse_recette.lots ORDER BY cree DESC;
SELECT cle, publication, bilan FROM adresse_lot_essai_01.source ORDER BY cle;
SELECT famille, count(*), count(*) FILTER (WHERE rapproche)
FROM adresse_lot_essai_01.perimetre GROUP BY famille;
```

`import/.venv/bin/python import/lots.py choisir essai_01` bascule les vues
de `adresse_recette` dans une seule transaction. Lire le lot choisi avec
`SELECT nom FROM adresse_recette.courant`. Pour revenir au précédent,
relancer `choisir` avec son nom. Tester la restauration de la base séparément.

- `site` contient les implantations ouvertes. `perimetre` isole les catégories
  sanitaires de l’étude, les EHPAD et les SAMSAH de métropole et des DROM.
  Le rapprochement porte sur le FINESS géographique.
- `unite` conserve le site et l’identifiant de l’unité ROR. Les liens
  ambigus ou absents sont comptés séparément dans le bilan régional.
- `cabinet_candidat` recense les lieux à contrôler pour les médecins et
  kinésithérapeutes libéraux. La clé de personne est propre au lot.
  Les identifiants professionnels utilisés pour le rapprochement restent
  dans les fichiers temporaires et les tables temporaires. Le traitement
  ne reprend ni téléphone ni courriel dans les tables de recherche.
- Les adresses candidates peuvent être incomplètes ou correspondre au
  même lieu. Reste à vérifier les adresses avec l’IGN, à regrouper par
  personne, profession et point vérifié, puis à contrôler les règles de
  [réutilisation de l’Annuaire Santé](https://ansforge.github.io/annuaire-sante-fhir-documentation/pages/cgu.html)
  avant de servir des recherches nominatives.

## Recherche nationale : premier raccordement serveur de recette

Le moteur expérimental reste désactivé par défaut. Pour le tester, activer
`FF_RECHERCHE_NATIONALE=true` et fournir `ADRESSE_RECHERCHE_URL` pointant
vers la base isolée (compte en lecture seule sur les vues `adresse_recette`).
Ne jamais utiliser la base du simulateur. La réponse ne contient pas les
identifiants de connexion et n'est pas mise en cache.

- `POST /api/recherche/sites` : `{ "q": "CHU Dijon", "filtre": "hospital", "offset": 0 }`
  (`all`, `hospital`, `social` ; ce dernier couvre EHPAD et SAMSAH à ce stade).
- `POST /api/recherche/services` : `{ "q": "", "eg": "210987558", "offset": 0 }`.
  `eg` cible le FINESS géographique et `ej` le périmètre d’un établissement
  hospitalier public multisite. Un seul identifiant par appel. Pour le CHU
  Dijon Bourgogne, envoyer `{ "q": "", "ej": "210780581", "offset": 0 }`.
- `POST /api/recherche/services-directs` : `{ "q": "Dialyse Dijon", "offset": 0 }`.
  Deux lettres sont nécessaires sans établissement. Une commune seule ne
  suffit pas à identifier un service.
- `POST /api/recherche/adresses` prend uniquement `q`. Le serveur interroge
  le géocodeur IGN. La commune permet d’affiner la saisie. Seule une
  proposition au numéro avec des coordonnées peut être retenue.
- `POST /api/recherche/cabinets` utilise en recette le lot privé déjà vérifié
  de la V14, stocké hors du dépôt et de la racine web, chemin serveur
  `ADRESSE_INDEX_CABINETS_V14`. Sans ce lot, la route signale une
  indisponibilité. Ne jamais servir les candidats du nouvel import tels quels.

### Rattachement des services en recette

La recherche présente une seule entrée pour le nom d'un établissement
hospitalier public multisite trouvé dans FINESS+ (statuts 10 à 15 de la
nomenclature TRE-R72). Elle réunit les sites ouverts de son périmètre via
leur FINESS juridique. Un numéro géographique explicite conserve le site
pour son adresse. Un nom propre au site permet de le rechercher sans
afficher toute l'organisation mère. Un gestionnaire d'établissements privés
ne suffit pas à relier ses sites entre eux. Le regroupement est une hypothèse
de recette, avec un risque d'omission ou de regroupement excessif. Une
relation budgétaire ou une adresse partagée ne prouve aucun rattachement.

Seules les unités ayant une activité et un FINESS géographique exploitable
sont proposées. Distinguer une liste vide, un lot indisponible (503) et
une structure inconnue (404). Les huit lignes de chaque page conservent
le site, la commune et la date de la source.

Le serveur lit les vues `courant`, `source`, `perimetre`, `multisite` et
`unite` du schéma `adresse_recette`. Ne pas donner au compte web accès à
`cabinet_candidat`. La commande `choisir` accepte les anciens lots sans
regroupement et donne alors une vue multisite vide.

En recette locale sur PostgreSQL 16.16 avec les 20 sources disponibles le
28 décembre 2026, le CHU Dijon Bourgogne donne 307 couples site/unité
identiques à la V14 sur 39 pages. Le CMP Le Rembrandt à Nice ne renvoie
que sa propre unité. Ces résultats ne prouvent pas la complétude du ROR.
Les droits, la restauration, les conditions de réutilisation des données
et les délais restent à vérifier sur la cible.
