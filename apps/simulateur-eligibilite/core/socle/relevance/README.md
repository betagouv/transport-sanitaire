<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Pertinence

Dit si une question compte encore. Une question compte si sa réponse peut changer le résultat, ou si une question qui reste en dépend. Une option compte de la même façon, quand la question demande que seules ses options utiles soient proposées (ADR-0044). Le graphe de décision le dit, sans dérouler les règles. Une question qui ne compte plus ne se pose pas (ADR-0035).

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  core_socle_relevance["Pertinence"]
  core_socle_questionnaire_engine["Moteur de questionnaire"]
  core_socle_decision_engine["Moteur de décision"]
  core_socle_relevance -- "lit les gardes des questions" --> core_socle_questionnaire_engine
  core_socle_relevance -- "lit le graphe des règles" --> core_socle_decision_engine
```
