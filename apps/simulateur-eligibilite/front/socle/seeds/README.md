<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Écran des seeds

Affiche les seeds d'un modèle et leur évaluation. La liste se charge à la demande.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_seeds["Écran des seeds"]
  core_socle["Socle du métier"]
  front_socle_ui["Composants communs"]
  paquet_react(["react"])
  front_socle_seeds -- "évalue les seeds" --> core_socle
  front_socle_seeds -- "pose le cadre de l'écran" --> front_socle_ui
  front_socle_seeds -- "charge la liste à la demande" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici            |
| -------------------- | ---------------------------- |
| `react` (paquet npm) | charge la liste à la demande |
