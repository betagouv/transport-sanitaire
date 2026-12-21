<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Cerfa à l'écran

Décrit un formulaire cerfa, le relie aux réponses et le génère en PDF. Un texte trop long pour sa case se mesure avant la génération, et se relit avant le document quand le cerfa le demande. Les champs tapés par le prescripteur en fin de complément, comme l'identité du bénéficiaire, se saisissent avant le document. Les boutons téléchargent le PDF.

## Schéma

Une flèche va de celui qui dépend vers ce dont il dépend, et dit pourquoi. Une boîte arrondie est un paquet npm.

```mermaid
graph TD
  front_socle_cerfa["Cerfa à l'écran"]
  core_socle["Socle du métier"]
  paquet_pdf_lib(["pdf-lib"])
  paquet_react(["react"])
  front_socle_cerfa -- "lit les valeurs du cerfa" --> core_socle
  front_socle_cerfa -- "remplit le PDF" --> paquet_pdf_lib
  front_socle_cerfa -- "affiche l'aperçu et les boutons" --> paquet_react
```

## Composants

| Composant              | Ce qu'il fait ici               |
| ---------------------- | ------------------------------- |
| `pdf-lib` (paquet npm) | remplit le PDF                  |
| `react` (paquet npm)   | affiche l'aperçu et les boutons |
