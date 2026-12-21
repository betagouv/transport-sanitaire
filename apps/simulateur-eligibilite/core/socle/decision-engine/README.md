<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Moteur de décision

Passe des réponses aux faits, puis des faits aux cibles. Un modèle déclare chaque fait une seule fois. Le catalogue calcule un fait la première fois qu'on le lit. Les règles donnent ensuite les cibles. L'ensemble des cibles est la préconisation. Le graphe de décision montre quelles règles relient les faits aux cibles. Un fait à valeurs y a une branche par valeur, puis « rien ». Un fait déclaré sans effet se prouve par le graphe, en restreignant ses cibles à chaque valeur. Le moteur de règles est un port. Publicodes en est l'adaptateur.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  core_socle_decision_engine["Moteur de décision"]
  core_socle_questionnaire_engine["Moteur de questionnaire"]
  paquet_publicodes(["publicodes"])
  core_socle_decision_engine -- "lit les réponses validées" --> core_socle_questionnaire_engine
  core_socle_decision_engine -- "évalue les règles" --> paquet_publicodes
```

## Composants

| Composant                 | Ce qu'il fait ici |
| ------------------------- | ----------------- |
| `publicodes` (paquet npm) | évalue les règles |
