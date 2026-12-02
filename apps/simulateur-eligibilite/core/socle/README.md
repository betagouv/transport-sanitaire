<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Socle du métier

De quoi décrire le métier d'un modèle et le faire tourner sans écran. Un modèle déclare ses questions, ses faits et ses règles. `CoreModelFactory` vérifie cette déclaration. Elle repère aussi les questions qui ne changent plus le résultat. Le parcours suit toujours le même fil. On lit les réponses. On en calcule les faits. Les règles donnent les cibles. Le verrou fige le tout. Le cerfa se remplit avec ce qui est figé.

## Schéma

Une flèche pleine dit ce qu'un composant fait pour le module. Une flèche en pointillé relie deux composants dont l'un importe l'autre.

```mermaid
graph TD
  module["Socle du métier"]
  questionnaire_engine["Moteur de questionnaire"]
  decision_engine["Moteur de décision"]
  simulation["Simulation"]
  cerfa["Cerfa du métier"]
  module -- "pose les questions, lit les réponses" --> questionnaire_engine
  module -- "calcule les faits, puis les cibles" --> decision_engine
  module -- "déroule le parcours" --> simulation
  module -- "calcule les valeurs du cerfa" --> cerfa
  cerfa -.-> questionnaire_engine
  decision_engine -.-> questionnaire_engine
  questionnaire_engine -.-> decision_engine
  simulation -.-> decision_engine
  simulation -.-> questionnaire_engine
```

## Composants

| Composant                                                 | Ce qu'il fait ici                    |
| --------------------------------------------------------- | ------------------------------------ |
| [Moteur de questionnaire](questionnaire-engine/README.md) | pose les questions, lit les réponses |
| [Moteur de décision](decision-engine/README.md)           | calcule les faits, puis les cibles   |
| [Simulation](simulation/README.md)                        | déroule le parcours                  |
| [Cerfa du métier](cerfa/README.md)                        | calcule les valeurs du cerfa         |
