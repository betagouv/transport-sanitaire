<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Mesure d'audience

Mesure l'audience et tient le journal des parcours. Chaque événement de l'écran a son use case. Les hooks traduisent ce qui se passe à l'écran en appels de use case. Les adaptateurs envoient la mesure à Matomo et le journal au backend. Le conteneur assemble le tout.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_analytics["Mesure d'audience"]
  core_socle["Socle du métier"]
  front_socle_rattachement["Rattachement"]
  front_socle_server_api["Client du backend"]
  paquet_react(["react"])
  front_socle_analytics -- "lit la simulation et l'intention" --> core_socle
  front_socle_analytics -- "lit le rattachement de la session" --> front_socle_rattachement
  front_socle_analytics -- "envoie le journal au backend" --> front_socle_server_api
  front_socle_analytics -- "branche les hooks sur l'écran" --> paquet_react
```

## Composants

| Composant            | Ce qu'il fait ici             |
| -------------------- | ----------------------------- |
| `react` (paquet npm) | branche les hooks sur l'écran |
