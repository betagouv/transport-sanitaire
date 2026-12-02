<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# La simulation

Porte le parcours d'une simulation, de la première page au cerfa. `Simulation` en est l'agrégat : un modèle, les réponses validées, la page ouverte et l'étape où l'on en est. Chaque transition (valider une page, reculer, rouvrir une réponse, verrouiller) donne une nouvelle simulation, aucune ne change celle d'avant. Autour de l'agrégat : la préconisation que des réponses établissent, ce qu'un résultat donne à lire, et l'évaluation d'une seed.
