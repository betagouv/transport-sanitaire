<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# App

Monte l'app et choisit le modèle. C'est elle qui compose les autres modules de l'écran. Aucun ne la lit.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_app["App"]
  core_socle["Socle du métier"]
  front_socle_analytics["Mesure d'audience"]
  front_socle_cerfa["Cerfa à l'écran"]
  front_socle_developer_tools["Outils de développement"]
  front_socle_rattachement["Rattachement"]
  front_socle_seeds["Écran des seeds"]
  front_socle_simulateur["Simulateur"]
  front_socle_ui["Composants communs"]
  paquet_react(["react"])
  front_socle_app -- "lit les réponses et les seeds" --> core_socle
  front_socle_app -- "fournit la mesure à l'écran" --> front_socle_analytics
  front_socle_app -- "fournit les use cases du cerfa" --> front_socle_cerfa
  front_socle_app -- "ouvre les outils de développement" --> front_socle_developer_tools
  front_socle_app -- "ouvre sur le rattachement" --> front_socle_rattachement
  front_socle_app -- "ouvre l'écran des seeds" --> front_socle_seeds
  front_socle_app -- "monte le parcours" --> front_socle_simulateur
  front_socle_app -- "pose le cadre de l'écran" --> front_socle_ui
  front_socle_app -- "monte l'arbre des composants" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici            |
| -------------------- | ---------------------------- |
| `react` (paquet npm) | monte l'arbre des composants |
