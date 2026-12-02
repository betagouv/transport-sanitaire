<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Rattachement

L'écran-porte de l'app. Il demande l'établissement et le service, sans identifier la personne. Le rattachement se garde le temps de la session.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_rattachement["Rattachement"]
  front_socle_server_api["Client du backend"]
  front_socle_ui["Composants communs"]
  paquet_react(["react"])
  front_socle_rattachement -- "lit les structures auprès du backend" --> front_socle_server_api
  front_socle_rattachement -- "compose ses champs" --> front_socle_ui
  front_socle_rattachement -- "affiche l'écran-porte" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici     |
| -------------------- | --------------------- |
| `react` (paquet npm) | affiche l'écran-porte |
