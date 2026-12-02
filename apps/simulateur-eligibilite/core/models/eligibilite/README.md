<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Modèle de l'éditeur

Le métier du modèle que livre l'éditeur. `rules/VERSION` porte son numéro. Il déclare ses questions, ses faits et ses règles. Les réponses donnent les faits. Les règles donnent les cibles. R2 dit le résultat au prescripteur. R3 dit ce que portent les documents. Le module ne montre rien : il dit ce qu'il y a à lire.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  subgraph core_models_eligibilite["Modèle de l'éditeur"]
    CeQueLitUnBlocFactory["CeQueLitUnBlocFactory"]
    core_models_eligibilite_faits["Faits du modèle de l'éditeur"]
    CeQueLitUnBlocFactory -- "type les faits qu'un bloc de R2 lit" --> core_models_eligibilite_faits
  end
  core_socle["Socle du métier"]
  core_models_eligibilite -- "déclare un modèle et ses questions" --> core_socle
```

## Composants

| Composant                                       | Ce qu'il fait ici           |
| ----------------------------------------------- | --------------------------- |
| [Faits du modèle de l'éditeur](faits/README.md) | établit les faits du modèle |
