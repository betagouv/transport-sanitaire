<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Composants communs

Les composants que tout écran compose : les champs d'une question, le cadre d'un écran, les encadrés et les cartes des résultats. Aucun ne connaît le parcours.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_ui["Composants communs"]
  paquet__codegouvfr_react_dsfr(["@codegouvfr/react-dsfr"])
  paquet_react(["react"])
  front_socle_ui -- "fournit les composants du DSFR" --> paquet__codegouvfr_react_dsfr
  front_socle_ui -- "affiche les composants" --> paquet_react
```

## Composants

| Composant                             | Ce qu'il fait ici              |
| ------------------------------------- | ------------------------------ |
| `@codegouvfr/react-dsfr` (paquet npm) | fournit les composants du DSFR |
| `react` (paquet npm)                  | affiche les composants         |
