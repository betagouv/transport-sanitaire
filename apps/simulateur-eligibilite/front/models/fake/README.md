<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Écran du modèle de démonstration

Ce que le modèle de démonstration montre : son résultat et son bon de commande. Chaque capacité du socle de l'écran s'y voit.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_models_fake["Écran du modèle de démonstration"]
  core_models_fake["Modèle de démonstration"]
  core_socle["Socle du métier"]
  front_socle["Socle de l'écran"]
  paquet_react(["react"])
  front_models_fake -- "lit ce que disent R2 et R3" --> core_models_fake
  front_models_fake -- "lit les valeurs des cibles" --> core_socle
  front_models_fake -- "compose ses résultats et son cerfa" --> front_socle
  front_models_fake -- "affiche ses résultats" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici     |
| -------------------- | --------------------- |
| `react` (paquet npm) | affiche ses résultats |
