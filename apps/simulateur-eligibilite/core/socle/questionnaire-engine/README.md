<!-- Généré depuis `index.ts` par `pnpm --filter simulateur-eligibilite generer-modules-docs` : ne pas modifier à la main. -->

# Moteur de questionnaire

Sert à déclarer un questionnaire et à y lire des réponses. Un questionnaire est une suite de pages. Une page contient des questions. Lu avec des réponses, le questionnaire dit lesquelles sont validées et quelles questions restent à poser. Une condition dit quand une question se pose. Une réponse possible peut se dévoiler derrière une action de l'écran, sous une condition : elle n'est offerte qu'une fois l'action ouverte. Une déclaration peut tenir une case par sa sous-question, rendre un choix unique effaçable, ou suivre une sous-question sous l'identifiant de sa parente. Une sous-question qui tient sa case par sa réponse ne se dit pas facultative. Le moteur ne connaît ni les faits ni les règles : il déclare ce qu'il en attend, et les autres modules le fournissent.
