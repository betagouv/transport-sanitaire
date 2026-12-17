# Adresse

Socle de l'expérimentation sur le référentiel des adresses. Un front Vite, un
serveur Express et une base PostgreSQL, déployés sur leur propre app Scalingo.
Le métier reste à définir pendant l'expérimentation.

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
