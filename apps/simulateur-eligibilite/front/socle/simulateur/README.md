<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Simulateur

Affiche le parcours : le questionnaire, le résultat, puis la feuille à remettre. Suit l'indicateur de parcours ALD. La feuille se télécharge en PDF.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_simulateur["Simulateur"]
  core_socle["Socle du métier"]
  front_socle_analytics["Mesure d'audience"]
  front_socle_cerfa["Cerfa à l'écran"]
  front_socle_questionnaire["Questionnaire à l'écran"]
  front_socle_ui["Composants communs"]
  paquet_modern_screenshot(["modern-screenshot"])
  paquet_pdf_lib(["pdf-lib"])
  paquet_react(["react"])
  paquet_react_dom(["react-dom"])
  front_socle_simulateur -- "déroule la simulation, lit le cerfa" --> core_socle
  front_socle_simulateur -- "mesure les résultats et les documents" --> front_socle_analytics
  front_socle_simulateur -- "génère et télécharge le cerfa" --> front_socle_cerfa
  front_socle_simulateur -- "affiche le questionnaire" --> front_socle_questionnaire
  front_socle_simulateur -- "compose ses boutons" --> front_socle_ui
  front_socle_simulateur -- "prend l'image de la feuille" --> paquet_modern_screenshot
  front_socle_simulateur -- "met la feuille en PDF" --> paquet_pdf_lib
  front_socle_simulateur -- "affiche les écrans" --> paquet_react
  front_socle_simulateur -- "rend la feuille hors de l'écran" --> paquet_react_dom
```

## Composants

| Composant                        | Ce qu'il fait ici               |
| -------------------------------- | ------------------------------- |
| `modern-screenshot` (paquet npm) | prend l'image de la feuille     |
| `pdf-lib` (paquet npm)           | met la feuille en PDF           |
| `react` (paquet npm)             | affiche les écrans              |
| `react-dom` (paquet npm)         | rend la feuille hors de l'écran |
