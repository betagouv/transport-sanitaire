<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Simulation

Porte le parcours, de la première page au cerfa. `Simulation` garde tout l'état : le modèle, les réponses validées, la page ouverte et l'étape en cours. Une action ne modifie jamais la simulation : elle en donne une nouvelle. Les actions sont valider une page, reculer, rouvrir une réponse et verrouiller. Les textes relus gardent, à chaque retouche, le texte composé qu'ils remplacent. Le module établit aussi la préconisation, donne ce qu'un résultat lit, et évalue une seed.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  core_socle_simulation["Simulation"]
  core_socle_questionnaire_engine["Moteur de questionnaire"]
  core_socle_decision_engine["Moteur de décision"]
  core_socle_simulation -- "pose les questions" --> core_socle_questionnaire_engine
  core_socle_simulation -- "lit les cibles d'une seed" --> core_socle_decision_engine
```
