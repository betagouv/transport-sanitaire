# ADR-0013 - Le code ne porte aucun commentaire

> Statut : **décidé** · 2026-12-09 · Remplace QUAL-001 (l'en-tête de contrat) et QUAL-002 (le marqueur d'implémentation)

**Contexte.** Le dépôt comptait près de 10 000 commentaires, 1 034 fichiers sur
1 068, soit 11 850 lignes. Classés un à un, la plupart répétaient le code ou
décrivaient un état disparu. Une part excusait un bricolage, qui se recopiait
ensuite de fichier en fichier. Peu portaient un choix qu'un lecteur ne retrouve
pas seul. QUAL-001 et QUAL-002 en rendaient d'ailleurs un par fichier
obligatoire.

**Décision.** Le code ne porte aucun commentaire (QUAL-021). Le nom dit ce que
le code fait. Un choix non évident va dans la documentation de l'app ou de la
racine, un défaut à corriger dans le ticket Notion du chantier. QUAL-001 et
QUAL-002 sont retirées, avec leurs gardes dans `lisibilite.test.ts`. Les
consignes à un outil (`biome-ignore`, `@ts-…`, `#!`, `///`, `@public`) ne sont
pas des commentaires.

Le dépôt n'était pas à zéro avant la purge : un compteur par fichier
(`tooling/commentaires/`) tient par fichier le nombre toléré. Il ne monte
jamais, et chaque PR qui touche un fichier le resserre.

**Écarté.**

| Option | Pourquoi non |
|---|---|
| Garder l'en-tête et le marqueur, interdire le reste | une exception par fichier, et un en-tête qui se périme |
| Une règle de lint Biome | Biome ne voit pas les commentaires : un script les lit avec l'analyseur de TypeScript |

**Conséquences.**

- ADR-0043 écrit que la classe `Module` d'un `index.ts` tient lieu de l'en-tête
  de QUAL-001. L'en-tête n'existe plus : la classe reste, et le README reste
  généré.
- Les décisions que des commentaires portaient sont rassemblées dans les pages
  `decisions-de-code-*.md` de chaque dossier `docs/knowledge/contributing/`. À
  reclasser par sujet, au fil des chantiers.
- Un ADR qui cite « le marqueur d'implémentation » ou « l'en-tête » décrit
  l'état d'avant.
