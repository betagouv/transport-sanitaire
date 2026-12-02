<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Socle du métier

De quoi décrire le métier d'un modèle et le faire tourner sans écran. Un modèle déclare ses questions, ses faits et ses règles. `CoreModelFactory` vérifie cette déclaration. Elle repère aussi les questions qui ne changent plus le résultat. Le parcours suit toujours le même fil. On lit les réponses. On en calcule les faits. Les règles donnent les cibles. Le verrou fige le tout. Le cerfa se remplit avec ce qui est figé.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  subgraph core_socle["Socle du métier"]
    CoreModelFactory["CoreModelFactory"]
    core_socle_questionnaire_engine["Moteur de questionnaire"]
    core_socle_decision_engine["Moteur de décision"]
    core_socle_relevance["Pertinence"]
    core_socle_simulation["Simulation"]
    core_socle_cerfa["Cerfa du métier"]
    CoreModelFactory -- "vérifie le questionnaire déclaré" --> core_socle_questionnaire_engine
    CoreModelFactory -- "type les cibles du modèle" --> core_socle_decision_engine
    CoreModelFactory -- "calcule la pertinence des questions" --> core_socle_relevance
    core_socle_decision_engine -- "lit les réponses validées" --> core_socle_questionnaire_engine
    core_socle_relevance -- "lit les gardes des questions" --> core_socle_questionnaire_engine
    core_socle_relevance -- "lit le graphe des règles" --> core_socle_decision_engine
    core_socle_simulation -- "pose les questions" --> core_socle_questionnaire_engine
    core_socle_simulation -- "lit les cibles d'une seed" --> core_socle_decision_engine
    core_socle_cerfa -- "lit les réponses figées" --> core_socle_questionnaire_engine
  end
```

## Composants

| Composant                                                 | Ce qu'il fait ici                    |
| --------------------------------------------------------- | ------------------------------------ |
| [Moteur de questionnaire](questionnaire-engine/README.md) | pose les questions, lit les réponses |
| [Moteur de décision](decision-engine/README.md)           | calcule les faits, puis les cibles   |
| [Pertinence](relevance/README.md)                         | écarte les questions sans effet      |
| [Simulation](simulation/README.md)                        | déroule le parcours                  |
| [Cerfa du métier](cerfa/README.md)                        | calcule les valeurs du cerfa         |
