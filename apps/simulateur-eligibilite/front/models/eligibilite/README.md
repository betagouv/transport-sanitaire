<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Écran du modèle de l'éditeur

Ce que le modèle de l'éditeur montre. Le métier dit ce qu'il y a à lire. Ce module l'affiche : le résultat R2, les documents de R3, l'invitation à donner son avis et l'indicateur de parcours ALD. Il donne aussi les codes de R2 au journal.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_models_eligibilite["Écran du modèle de l'éditeur"]
  core_models_eligibilite["Modèle de l'éditeur"]
  core_socle["Socle du métier"]
  front_socle["Socle de l'écran"]
  paquet_react(["react"])
  front_models_eligibilite -- "lit ce que disent R2 et R3" --> core_models_eligibilite
  front_models_eligibilite -- "lit les cibles" --> core_socle
  front_models_eligibilite -- "compose ses résultats et son cerfa" --> front_socle
  front_models_eligibilite -- "type ce que ses composants affichent" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici                    |
| -------------------- | ------------------------------------ |
| `react` (paquet npm) | type ce que ses composants affichent |
