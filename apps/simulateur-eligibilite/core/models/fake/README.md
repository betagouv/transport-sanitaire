<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Modèle de démonstration

Le métier du modèle de démonstration : une commande de boisson, sans rapport avec le transport sanitaire. Il déclare ses questions, ses faits et ses règles, comme le modèle de l'éditeur. Chaque capacité du socle y sert au moins une fois.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  subgraph core_models_fake["Modèle de démonstration"]
    CiblesDeLaCommande["CiblesDeLaCommande"]
    core_models_fake_faits["Faits du modèle de démonstration"]
    CiblesDeLaCommande -- "type les faits dont il tire les cibles" --> core_models_fake_faits
  end
  core_socle["Socle du métier"]
  core_models_fake -- "déclare un modèle et ses questions" --> core_socle
```

## Composants

| Composant                                           | Ce qu'il fait ici           |
| --------------------------------------------------- | --------------------------- |
| [Faits du modèle de démonstration](faits/README.md) | établit les faits du modèle |
