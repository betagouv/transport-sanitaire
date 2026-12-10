# Décisions de code — tests du socle et navigateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/tests/architecture.test.ts`

- Le pourquoi d'une règle va dans le second argument d'`expect`, jamais dans un
  commentaire : c'est le seul texte que le test affiche quand il rougit.

## `apps/simulateur-eligibilite/tests/socle/analytics/boutons/parcours-des-boutons.ts`

- Ces compteurs sont ceux des indicateurs ID01 à ID04 et K04 à K07
  (`buttonActions`) du tableau de bord de l'éditeur.

## `apps/simulateur-eligibilite/tests/socle/cerfa/pdf-aplati.ts`

- L'aplatissement de `pdf-lib` glisse une rotation entre le placement d'un objet
  et son dessin : la relecture en tient compte.

## `apps/simulateur-eligibilite/tests/socle/fixtures/modele-factice/preconisation.ts`

- `given` est construit ici, et non importé de `questionnaire.ts`, qui lit ce
  fichier : l'importer boucherait le cycle.

## `apps/simulateur-eligibilite/tests/socle/journal/types-et-champs-du-journal.test.ts`

- Ces types et champs existent déjà dans le schéma de l'éditeur ; c'est notre
  collecte, à partir de la version 5 de ses colonnes, qui les accepte.

## `apps/simulateur-eligibilite/tests/socle/simulateur/preparation-du-pdf-de-la-feuille.test.ts`

- happy-dom ne met pas en page et ne donne pas de contexte à un canevas : ce test
  fournit la mesure et le dessin.

## `apps/simulateur-eligibilite/tests/socle/simulateur/telechargements.ts`

- Le socle libère l'URL du blob aussitôt après le clic : le test relit le blob
  pendant le clic, par Node, qui a créé l'URL, sans rien remplacer du socle.

## `apps/simulateur-eligibilite/tests/socle/simulation/date-impossible.test.ts`

- À l'écran, le navigateur garde une date hors calendrier pour lui (`badInput`),
  que jsdom ne simule pas : c'est le moteur qui est éprouvé ici.
