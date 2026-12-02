<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Questionnaire à l'écran

Affiche le formulaire d'une simulation, page par page, et le stepper. Écrit les phrases d'un problème de réponse. Garde la position de la simulation dans l'adresse de la page.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_questionnaire["Questionnaire à l'écran"]
  core_socle["Socle du métier"]
  front_socle_analytics["Mesure d'audience"]
  front_socle_ui["Composants communs"]
  paquet_react(["react"])
  front_socle_questionnaire -- "lit les questions posées et la simulation" --> core_socle
  front_socle_questionnaire -- "mesure le parcours du questionnaire" --> front_socle_analytics
  front_socle_questionnaire -- "compose les champs" --> front_socle_ui
  front_socle_questionnaire -- "affiche le formulaire" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici     |
| -------------------- | --------------------- |
| `react` (paquet npm) | affiche le formulaire |
