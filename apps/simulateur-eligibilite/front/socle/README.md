<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Socle de l'écran

De quoi montrer un modèle à l'écran. L'app ouvre sur le rattachement, puis monte le simulateur. Le simulateur affiche le questionnaire, puis le résultat, puis la feuille à remettre. Le cerfa se génère en PDF. La mesure d'audience suit chaque étape. Un modèle y prend de quoi composer ses résultats et son cerfa.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  subgraph front_socle["Socle de l'écran"]
    front_socle_app["App"]
    front_socle_rattachement["Rattachement"]
    front_socle_simulateur["Simulateur"]
    front_socle_questionnaire["Questionnaire à l'écran"]
    front_socle_cerfa["Cerfa à l'écran"]
    front_socle_analytics["Mesure d'audience"]
    front_socle_seeds["Écran des seeds"]
    front_socle_developer_tools["Outils de développement"]
    front_socle_ui["Composants communs"]
    front_socle_server_api["Client du backend"]
    front_socle_theme["Thème"]
    front_socle_app -- "fournit la mesure à l'écran" --> front_socle_analytics
    front_socle_app -- "fournit les use cases du cerfa" --> front_socle_cerfa
    front_socle_app -- "ouvre les outils de développement" --> front_socle_developer_tools
    front_socle_app -- "ouvre sur le rattachement" --> front_socle_rattachement
    front_socle_app -- "ouvre l'écran des seeds" --> front_socle_seeds
    front_socle_app -- "monte le parcours" --> front_socle_simulateur
    front_socle_app -- "pose le cadre de l'écran" --> front_socle_ui
    front_socle_rattachement -- "lit les structures auprès du backend" --> front_socle_server_api
    front_socle_rattachement -- "compose ses champs" --> front_socle_ui
    front_socle_simulateur -- "mesure les résultats et les documents" --> front_socle_analytics
    front_socle_simulateur -- "génère et télécharge le cerfa" --> front_socle_cerfa
    front_socle_simulateur -- "affiche le questionnaire" --> front_socle_questionnaire
    front_socle_simulateur -- "compose ses boutons" --> front_socle_ui
    front_socle_questionnaire -- "mesure le parcours du questionnaire" --> front_socle_analytics
    front_socle_questionnaire -- "compose les champs" --> front_socle_ui
    front_socle_analytics -- "lit le rattachement de la session" --> front_socle_rattachement
    front_socle_analytics -- "envoie le journal au backend" --> front_socle_server_api
    front_socle_seeds -- "pose le cadre de l'écran" --> front_socle_ui
    front_socle_developer_tools -- "suit le contrat de la trace de debug" --> front_socle_questionnaire
  end
  core_socle["Socle du métier"]
  paquet_react(["react"])
  front_socle -- "lit le modèle du métier" --> core_socle
  front_socle -- "type ce qu'un modèle affiche" --> paquet_react
```

## Composants

| Composant                                            | Ce qu'il fait ici                         |
| ---------------------------------------------------- | ----------------------------------------- |
| [App](app/README.md)                                 | monte l'app et choisit le modèle          |
| [Rattachement](rattachement/README.md)               | rattache à un établissement et un service |
| [Simulateur](simulateur/README.md)                   | affiche le parcours                       |
| [Questionnaire à l'écran](questionnaire/README.md)   | affiche les questions                     |
| [Cerfa à l'écran](cerfa/README.md)                   | génère le cerfa en PDF                    |
| [Mesure d'audience](analytics/README.md)             | mesure l'audience, tient le journal       |
| [Écran des seeds](seeds/README.md)                   | affiche les seeds                         |
| [Outils de développement](developer-tools/README.md) | aide à déboguer                           |
| [Composants communs](ui/README.md)                   | donne les composants communs              |
| [Client du backend](server-api/README.md)            | parle au backend                          |
| [Thème](theme/README.md)                             | suit le thème de la page hôte             |
| `react` (paquet npm)                                 | type ce qu'un modèle affiche              |
