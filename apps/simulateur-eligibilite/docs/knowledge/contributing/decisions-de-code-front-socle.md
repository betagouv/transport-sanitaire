# Décisions de code du front, socle

> Les commentaires de code sont interdits. Ce fichier garde ce qu'ils disaient
> et que le code ne dit pas : contraintes externes, pièges. Une section par
> fichier source.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/audience-event.entity.ts

`erasableSyntaxOnly` (tsconfig) interdit l'`enum` : les noms d'événements
forment un objet `as const`.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/cms.js

Ce script se colle dans Sites Conformes (Paramètres → Scripts personnalisés →
section `<body>`, entre `<script type="module">` et `</script>`) : en module, il
a sa propre portée et s'exécute une fois la page analysée, pied de page compris.

## apps/simulateur-eligibilite/front/socle/app/Footer.tsx

Les propriétés de bordure s'écrivent en long, pas en raccourci `border-top` :
avec une `var()`, certains moteurs perdent la bordure sans rien dire.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa-pdf.types.ts

Un gabarit peut mettre plusieurs cases sous un même nom (des boutons radio
déguisés), dont chaque widget ne porte qu'un état ; la casse compte (`/OUI`,
`/Oui`) et les états se relèvent dans le gabarit.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/fill-the-form.service.ts

Un gabarit déclare sa police, mais `showValues` redessine tout champ écrit dans
la police par défaut de `pdf-lib`, Helvetica ; sans l'appel qui régénère les
apparences, les valeurs sont dans le PDF mais ne s'affichent pas dans les
lecteurs qui ne les régénèrent pas.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/overflow.service.ts

Le bas de page qu'une imprimante n'imprime pas fait 14 points, soit 5 mm.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/strict-text.service.ts

Le maximum du compteur se compte en points de code (spec médicale § 8) ; la
place restante d'un texte qui tient s'estime avec un texte de remplissage, une
indication et jamais une limite.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/text-fit.service.ts

La marge intérieure d'un widget vaut sa bordure plus un point, jamais 0, sinon
le texte toucherait le cadre — le même calcul que
`defaultTextFieldAppearanceProvider` de `pdf-lib`. `layoutMultilineText` met des
secondes à couper un long texte : quand les lignes du cadre bout à bout ne
peuvent pas contenir sa largeur, on le sait sans le couper.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/widget-page.service.ts

Un gabarit ne renseigne pas toujours la page d'un widget (`/P`) : on la cherche
aussi parmi les annotations de chaque page.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf/print-a-pdf.service.ts

Un cadre masqué par `display: none` ne s'imprime pas : il est seulement
invisible et sans taille.

## apps/simulateur-eligibilite/front/socle/cerfa/text-counters.hook.ts

Le compteur sert aux questions dont la réponse s'écrit telle quelle dans un
texte strict du cerfa (T06, R04).

## apps/simulateur-eligibilite/front/socle/cerfa/text-sizes.constants.ts

Les tailles viennent du livrable de l'éditeur et changent avec lui : une nouvelle
version du modèle modifie ce fichier, pas le code qui les emploie. Le plancher
de lisibilité est celui du contrat des adresses (CERFA-ADR).

## apps/simulateur-eligibilite/front/socle/rattachement/RattachementForm.tsx

Choisir dans la liste peut ouvrir le simulateur sans aide qui l'annonce (RGAA
7.4) : le porteur l'a retirée.

## apps/simulateur-eligibilite/front/socle/rattachement/referentiel.adapter.ts

Passé le délai, le prescripteur entre sans les ids et le serveur finit d'écrire
le rattachement pour la visite suivante.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/measure-on-paper.service.ts

La mesure se fait sur une copie de la feuille passée en papier, hors de l'écran
(cachée aux lecteurs d'écran et inerte, mais visible pour que la photo du PDF la
voie), à la largeur utile d'une A4. `beforeprint` ne peut rien attendre : le
bouton « Imprimer » attend d'abord les polices et les dessins, l'impression
native mesure tout de suite ; un dessin qui ne se décode pas n'arrête pas
l'impression.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/photograph-a-page.service.ts

Trois pixels d'image par pixel CSS font près de 290 points par pouce, de quoi
garder le texte net à l'impression du PDF. `modern-screenshot` fige la hauteur de
chaque élément qu'il copie : une marge basse qui traversait son parent, fusionnée
avec la sienne, reste alors dedans et tout ce qui suit remonte d'autant ; on
laisse donc sans hauteur les parents qui ne contiennent pas leurs marges.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-pdf.port.ts

Le PDF de la feuille est une image : son texte ne se sélectionne pas.

## apps/simulateur-eligibilite/front/socle/ui/ChoiceFieldset.tsx

Ce groupe est écrit ici et non avec le composant du DSFR : celui-ci range tout le
contenu d'une option dans son libellé, or l'aide d'une option se rend juste sous
elle et un bouton n'a pas sa place dans un libellé. L'aide est sœur de l'option
et non son enfant, parce que le DSFR espace les options d'après leur rang dans le
groupe. Une radio ne se décoche pas : un choix effaçable ajoute sous les options
un bouton « Effacer le choix », visible seulement avec une réponse, qui vide la
réponse et rend le focus au groupe.

## apps/simulateur-eligibilite/front/socle/cerfa/StrictTextReview.tsx

Le message déclaré par `watched` s'affiche sous le champ quand le texte est
accepté, pas retouché depuis, et que la mention trouvée dans sa base diffère de
celle du texte composé. Il disparaît dès que le prescripteur retouche ou si le
niveau revient à sa valeur précédente ; il ne bloque pas « Suivant » et reste
hors du PDF.

## apps/simulateur-eligibilite/front/socle/ui/DateField.tsx

On emploie `datetime-local` et non `datetime` : les navigateurs ne rendent que le
premier, et il donne une heure locale.

## apps/simulateur-eligibilite/front/socle/ui/Panel.tsx

Les couleurs suivent les gabarits de l'éditeur : le gris à filet bleu range des
éléments séparés d'un trait ; le bleu pâle porte ce que le prescripteur
transmet ; sur une feuille, le blanc range un texte dans le bloc de suivi ; en
texte bleu, le blanc encadré de bleu porte un rappel ; le blanc bordé de bleu à
filet gauche met un conseil en avant ; le gris à filet vert porte une information
générale, sans titre.

## apps/simulateur-eligibilite/front/socle/app/dsfr-overrides.css

Ces surcharges ne servent que lorsqu'aucune prop ne suffit. Les boutons radio
« riches » perdent leur picto : le DSFR réserve 5.5rem de hauteur au picto, ce qui
ne convient pas ici. À la dernière étape, la ligne de détail du stepper est
masquée par le DSFR ; on la rétablit.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/feedback-link.css

`a.` passe devant le soulignement et le fond que le DSFR donne aux liens. Le DSFR
ajoute l'icône des liens externes ; le libellé suffit, on la retire.

## `apps/simulateur-eligibilite/front/socle/questionnaire/placement.vo.ts`

- Deux panneaux qui deviennent effectifs au même geste se rangent dans l'ordre où
  leurs réponses ont été cochées : c'est l'arbitrage produit du 23 novembre 2026,
  point 10 (la ligne régulière cochée avant « Plus de 150 km » place l'urgence
  sous la ligne).
- Après un rechargement, l'ordre suit la lecture de la page : on ne reconstruit
  pas un faux historique des coches.

## `apps/simulateur-eligibilite/front/socle/simulateur/completion.service.ts`

- Rouvert depuis un résultat sans suite, le questionnaire annonce le nombre
  d'étapes de ce résultat tant que les réponses y mènent : constat 5 de la
  recette du 19 novembre 2026. Le constat 4 de la même recette demande que
  l'urgence garde sa place au retour du résultat.
