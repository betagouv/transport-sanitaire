<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Faits du modèle de démonstration

Le catalogue des faits du modèle de démonstration. Un fichier par fait. Les faits disent ce qui est commandé, et ce qu'on sait du lait et du citron.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  core_models_fake_faits["Faits du modèle de démonstration"]
  core_socle["Socle du métier"]
  core_models_fake_faits -- "déclare les faits et lit les réponses" --> core_socle
```
