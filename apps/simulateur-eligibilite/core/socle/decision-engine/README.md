<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Le moteur de décision

Passe des réponses aux faits, puis des faits aux cibles. Un modèle déclare chaque fait une fois, et le catalogue le calcule à sa première lecture d'après les réponses validées. Un moteur de règles tire ensuite les cibles des faits : c'est la préconisation. Le graphe de décision dit quelles règles lient les faits aux cibles. Le moteur est un port, dont publicodes est l'adaptateur.

## Schéma

Une flèche pleine dit ce qu'un composant fait pour le module. Une flèche en pointillé relie deux composants dont l'un importe l'autre.

```mermaid
graph TD
  module["Le moteur de décision"]
  paquet_publicodes(["publicodes (paquet npm)"])
  module -- "évalue les règles" --> paquet_publicodes
```

## Composants

| Composant                 | Ce qu'il fait ici |
| ------------------------- | ----------------- |
| `publicodes` (paquet npm) | évalue les règles |
