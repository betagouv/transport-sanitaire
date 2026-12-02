<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Outils de développement

L'encadré des outils de développement et la trace de debug. Un service dit où ils s'ouvrent.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_developer_tools["Outils de développement"]
  core_socle["Socle du métier"]
  front_socle_questionnaire["Questionnaire à l'écran"]
  paquet_react(["react"])
  front_socle_developer_tools -- "lit les cibles et les réponses validées" --> core_socle
  front_socle_developer_tools -- "suit le contrat de la trace de debug" --> front_socle_questionnaire
  front_socle_developer_tools -- "affiche l'encadré et la trace" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici             |
| -------------------- | ----------------------------- |
| `react` (paquet npm) | affiche l'encadré et la trace |
