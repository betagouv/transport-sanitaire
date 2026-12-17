# Journal des versions

Ce qui change d'une version à l'autre. Le titre renvoie à la release GitHub ;
chaque ligne renvoie à son commit et commence par un verbe, comme le sujet du
commit lui-même.

## [0.1.0](https://github.com/betagouv/transport-sanitaire/releases/tag/adresse%400.1.0), 17 décembre 2026

Première version de l'app de l'expérimentation sur le référentiel des adresses : un socle déployable, sans métier.

### TL;DR

- L'app a sa page d'accueil, son serveur et sa base PostgreSQL, sur leur propre app Scalingo.
- `/api/sante` dit si le serveur joint sa base.

### ✨ Nouveautés

- [5b0fed8](https://github.com/betagouv/transport-sanitaire/commit/5b0fed8) : pose le socle de l'app : une page d'accueil, un serveur qui la sert et une route de santé qui répond 200 quand la base répond, 503 sinon.
