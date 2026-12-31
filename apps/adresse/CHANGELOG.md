# Journal des versions

Ce qui change d'une version à l'autre. Le titre renvoie à la release GitHub ;
chaque ligne renvoie à son commit et commence par un verbe, comme le sujet du
commit lui-même.

## [0.2.0](https://github.com/betagouv/transport-sanitaire/releases/tag/adresse%400.2.0), 31 décembre 2026

Depuis la version 0.1.0, l’application permet de tester la recherche du lieu de départ et de destination sur un lot national. La recherche reste désactivée par défaut jusqu’à la configuration de la base et des données de l’annuaire.

### TL;DR

- Le choix d’un établissement donne accès à la liste des services rattachés. Le site et la commune permettent de les distinguer.
- L’utilisateur peut saisir un service absent, vérifier une adresse française avec l’IGN et corriger le trajet depuis le résumé.
- Le serveur utilise des données datées. Le retour au lot précédent reste possible.

### ✨ Nouveautés

- [d9e6dc6](https://github.com/betagouv/transport-sanitaire/commit/d9e6dc6a4cb49f0ddb6ddffa2708a367149e6878) — permet de choisir les deux lieux du trajet et de corriger l’un sans perdre l’autre, avec une recherche par établissement, service, cabinet ou adresse.

## [0.1.0](https://github.com/betagouv/transport-sanitaire/releases/tag/adresse%400.1.0), 17 décembre 2026

Première version de l'app de l'expérimentation sur le référentiel des adresses : un socle déployable, sans métier.

### TL;DR

- L'app a sa page d'accueil, son serveur et sa base PostgreSQL, sur leur propre app Scalingo.
- `/api/sante` dit si le serveur joint sa base.

### ✨ Nouveautés

- [5b0fed8](https://github.com/betagouv/transport-sanitaire/commit/5b0fed8) : pose le socle de l'app : une page d'accueil, un serveur qui la sert et une route de santé qui répond 200 quand la base répond, 503 sinon.
