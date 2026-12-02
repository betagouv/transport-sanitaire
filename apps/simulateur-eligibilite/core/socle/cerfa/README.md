<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Cerfa du métier

Calcule les valeurs d'un cerfa. Un mapping dit comment obtenir chaque valeur. Il lit les réponses validées, les faits et les cibles, tels que le verrou les a figés.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  core_socle_cerfa["Cerfa du métier"]
  core_socle_questionnaire_engine["Moteur de questionnaire"]
  core_socle_cerfa -- "lit les réponses figées" --> core_socle_questionnaire_engine
```
