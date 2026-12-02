<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Simulation

Porte le parcours, de la première page au cerfa. `Simulation` garde tout l'état : le modèle, les réponses validées, la page ouverte et l'étape en cours. Une action ne modifie jamais la simulation : elle en donne une nouvelle. Les actions sont valider une page, reculer, rouvrir une réponse et verrouiller. Le module établit aussi la préconisation, donne ce qu'un résultat lit, et évalue une seed.
