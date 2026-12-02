<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Le socle du métier

De quoi déclarer le métier d'un modèle et le faire tourner sans écran. `CoreModelFactory` vérifie la déclaration d'un modèle contre ses propres types, puis y ajoute ce qu'une question change de ce que lisent ses résultats. Le parcours suit toujours le même fil : des réponses sont lues sur le questionnaire, les faits s'en calculent, les règles en tirent les cibles, et le verrou fige le tout pour remplir le cerfa.

## Schéma

Une flèche pleine dit ce qu'un composant fait pour le module. Une flèche en pointillé relie deux composants dont l'un importe l'autre.

```mermaid
graph TD
  module["Le socle du métier"]
  questionnaire_engine["Le moteur de questionnaire"]
  decision_engine["Le moteur de décision"]
  simulation["La simulation"]
  cerfa["Le cerfa du métier"]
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

| Composant                                                    | Ce qu'il fait ici                    |
| ------------------------------------------------------------ | ------------------------------------ |
| [Le moteur de questionnaire](questionnaire-engine/README.md) | pose les questions, lit les réponses |
| [Le moteur de décision](decision-engine/README.md)           | calcule les faits, puis les cibles   |
| [La simulation](simulation/README.md)                        | déroule le parcours                  |
| [Le cerfa du métier](cerfa/README.md)                        | calcule les valeurs du cerfa         |
