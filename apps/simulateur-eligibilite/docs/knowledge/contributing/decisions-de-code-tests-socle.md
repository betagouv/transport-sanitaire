# Décisions de code — tests du socle et navigateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/tests/architecture.test.ts`

- Le pourquoi d'une règle va dans le second argument d'`expect`, jamais dans un
  commentaire : c'est le seul texte que le test affiche quand il rougit.

## `apps/simulateur-eligibilite/tests/clean-architecture.test.ts`

- Le domaine du journal et de la mesure d'audience peut lire un type du métier par
  un `import type` d'un `.types.ts` de `core/` : il traduit une intention du modèle
  dans les mots du journal, et une valeur ajoutée au modèle casse la traduction à
  la compilation.
- Dans `front/`, un `.types.ts` ne peut importer `react` que par `import type` : le
  contrat du modèle porte des composants React. Un `import { type X }` laisse un
  import dans le code compilé sous `verbatimModuleSyntax`, et suffit à refuser tous
  les imports de `react` du fichier.

## `apps/simulateur-eligibilite/tests/fichiers-sans-role.ts`

- Un fichier listé ici n'exporte que des constantes ; s'il portait une classe, un
  service ou une lecture, il aurait un rôle. Le moteur de décision du modèle y
  figure parce qu'il instancie un adaptateur, ce qu'un service ne peut pas faire
  (ARCH-004).

## `apps/simulateur-eligibilite/tests/inspection-des-conditions.ts`

- Les conditions sont inspectées sur le typage du compilateur, pas sur le texte :
  une lecture bâtie par `given…` n'annonce son type nulle part, et un nom de
  variable ne dit pas si elle tient un fait.

## `apps/simulateur-eligibilite/tests/pdf-reel-dans-les-tests.test.ts`

- Le vrai PDF du cerfa et celui de la feuille se chargent par `import()` pour ne
  pas peser sur les tests d'écran. Un test qui s'arrête avant la fin de ce
  chargement laisse un module à moitié chargé aux fichiers suivants du même
  worker (`isolate: false`), et la CI échoue au hasard
  (`EnvironmentTeardownError`) : les aides qui montent l'écran donnent un PDF
  factice, et seuls les fichiers listés ici demandent le vrai.

## `apps/simulateur-eligibilite/navigateur/page-hote.ts`

- La page hôte remplace celle de Sites Conformes : le script du CMS y est celui de
  la production, à son origine près, et l'iframe n'a pas de `sandbox`.
- Le pied de page porte la liste DSFR où le script ajoute son bouton, et le
  contenu au-dessus de l'iframe la place plus bas que le haut de la page.
- Le script est servi à part : son en-tête cite la balise `</script>`, qui
  fermerait un script écrit dans la page.

## `apps/simulateur-eligibilite/navigateur/simulateur.ts`

- Le simulateur est servi sur `127.0.0.1` et la page hôte sur `localhost` : le
  navigateur voit deux sites distincts, comme le simulateur et le CMS en
  production.

## `apps/simulateur-eligibilite/navigateur/simulateur-embarque.ts`

- Le build de production active la mesure d'audience : chaque appel est intercepté
  et reçoit une réponse vide, pour qu'aucun ne parte vers la vraie instance.
- Le DSFR dessine sa case par-dessus l'`input` : le clic du test est forcé pour
  tomber sur le libellé, comme celui d'un prescripteur.

## `apps/simulateur-eligibilite/tests/socle/analytics/boutons/parcours-des-boutons.ts`

- Les compteurs sont ceux des indicateurs ID01 à ID04 et K04 à K07 (`buttonActions`)
  du tableau de bord de l'éditeur : chaque exposition, celles qu'un clic de même
  contexte rattache, et les simulations qui en ont. Un clic sans exposition de même
  contexte est orphelin, et rien d'autre ne compte comme un clic.

## `apps/simulateur-eligibilite/tests/socle/cerfa/pdf-aplati.ts`

- `pdf-lib` écrit les textes des flux en hexadécimal, encodés en WinAnsi, qui ne
  diffère pas de Latin-1 pour les lettres accentuées.
- L'aplatissement de `pdf-lib` glisse une rotation entre le placement d'un objet et
  son dessin : la relecture en tient compte.

## `apps/simulateur-eligibilite/tests/socle/fixtures/modele-factice/preconisation.ts`

- `given` est construit ici, et non importé de `questionnaire.ts`, qui lit ce
  fichier : l'importer boucherait le cycle.

## `apps/simulateur-eligibilite/tests/socle/journal/types-et-champs-du-journal.test.ts`

- Ces types et champs existent déjà dans le schéma de l'éditeur ; c'est notre
  collecte, à partir de la version 5 de ses colonnes, qui les accepte.

## `apps/simulateur-eligibilite/tests/socle/server/grist-ecriture.smoke.test.ts`

- Ce smoke test écrit de vraies lignes, marquées d'un suffixe horodaté, dans le
  référentiel partagé : il ne tourne que sur `GRIST_ECRITURE_TEST=1`, et ses lignes
  se purgent à la main.

## `apps/simulateur-eligibilite/tests/socle/server/grist.smoke.test.ts`

- Le référentiel évolue à la main : on vérifie la forme et l'enchaînement
  établissement → service, pas des libellés.

## `apps/simulateur-eligibilite/tests/socle/simulateur/aspect-de-l-avis.test.ts`

- Le survol et l'activation de l'avis ne respectent pas le contraste WCAG, l'éditeur
  le sait et garde ses couleurs ; seul le repos, avec V01, doit rester au-dessus de
  4,5:1.

## `apps/simulateur-eligibilite/tests/socle/simulateur/preparation-du-pdf-de-la-feuille.test.ts`

- happy-dom ne met pas en page : la feuille y mesure zéro, et son canevas n'a pas
  de contexte. Ce test donne donc la mesure et le dessin, et le PDF de la feuille
  échoue partout ailleurs.

## `apps/simulateur-eligibilite/tests/socle/simulateur/questionnaire.tsx`

- `strictMode` monte l'app comme `main.tsx`, où React rejoue chaque effet.

## `apps/simulateur-eligibilite/tests/socle/simulateur/telechargements.ts`

- Le socle télécharge par un lien `download` vers une URL de blob, qu'il libère
  aussitôt après le clic : le test relit le blob pendant le clic, par Node, qui a
  créé l'URL, sans rien remplacer du socle.

## `apps/simulateur-eligibilite/tests/socle/simulation/date-impossible.test.ts`

- À l'écran, le navigateur garde une date hors calendrier pour lui (`badInput`),
  que jsdom ne simule pas : c'est le moteur qui est éprouvé ici.

## `apps/simulateur-eligibilite/tests/socle/simulation/preconisation.test.ts`

- Le modèle reçoit les questions validées pour y lire ce qui se proposait : sans
  cela, il dirait « non » d'une question qu'on n'a jamais montrée.
