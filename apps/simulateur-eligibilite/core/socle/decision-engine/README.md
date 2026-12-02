<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Moteur de décision

Passe des réponses aux faits, puis des faits aux cibles. Un modèle déclare chaque fait une seule fois. Le catalogue calcule un fait la première fois qu'on le lit. Les règles donnent ensuite les cibles. L'ensemble des cibles est la préconisation. Le graphe de décision montre quelles règles relient les faits aux cibles. Le moteur de règles est un port. Publicodes en est l'adaptateur.

## Schéma

Une flèche pleine dit ce qu'un composant fait pour le module. Une flèche en pointillé relie deux composants dont l'un importe l'autre.

```mermaid
graph TD
  module["Moteur de décision"]
  paquet_publicodes(["publicodes (paquet npm)"])
  module -- "évalue les règles" --> paquet_publicodes
```

## Composants

| Composant                 | Ce qu'il fait ici |
| ------------------------- | ----------------- |
| `publicodes` (paquet npm) | évalue les règles |
