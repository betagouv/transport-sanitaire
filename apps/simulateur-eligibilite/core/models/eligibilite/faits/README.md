<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Faits du modèle de l'éditeur

Le catalogue des faits du modèle. Un fichier par fait, qui porte son nom sans `fait_`. Chaque fichier écrit les règles de son fait. La première règle qui l'établit l'emporte. Un fait vaut « oui », « non », ou reste absent. Il ne lit que les réponses validées. Chaque fait suit le contrat du paquet de l'éditeur.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  core_models_eligibilite_faits["Faits du modèle de l'éditeur"]
  core_socle["Socle du métier"]
  core_models_eligibilite_faits -- "déclare les faits et lit les réponses" --> core_socle
```
