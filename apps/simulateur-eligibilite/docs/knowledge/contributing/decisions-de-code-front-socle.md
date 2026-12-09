# Décisions de code du front, socle

> Les commentaires de code sont interdits. Ce fichier garde ce qu'ils disaient
> et que le code ne dit pas : contraintes externes, invariants du domaine,
> pièges. Une section par fichier source. Les fichiers absents n'avaient que des
> commentaires qui répétaient le code.

## apps/simulateur-eligibilite/front/socle/analytics/boutons/result-screen.hook.ts

Un écran de résultat ouvre son affichage avant les effets de l'écran
(`useLayoutEffect`), pour que ses boutons y soient déjà exposés.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/audience-event.entity.ts

Les noms d'événements forment un objet `as const` et non un `enum`, parce que
`erasableSyntaxOnly` (tsconfig) interdit l'`enum`.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/cms.js

Ce script se colle dans Sites Conformes (Paramètres → Scripts personnalisés →
section `<body>`, entre `<script type="module">` et `</script>`) : en module, il a
sa propre portée et s'exécute une fois la page analysée, pied de page compris. Il
est le côté CMS de trois protocoles : l'opt-out de la mesure
(`cms-consent.adapter.ts`), le thème résolu par le DSFR du CMS
(`theme/host-theme.service.ts`) et la demande de remonter au haut de l'iframe
(`questionnaire/scroll-to-the-top.service.ts`).

## apps/simulateur-eligibilite/front/socle/app/App.tsx

Changer de modèle commence une simulation : les réponses de l'un ne valent rien
pour l'autre.

## apps/simulateur-eligibilite/front/socle/app/Footer.tsx

Le pied de page sert au support : quand un résultat surprend, on sait quel code
tournait. L'iframe interdit de naviguer sur place : le lien de version ouvre une
nouvelle fenêtre, et le DSFR annonce celle-ci par le `title` du lien, lu comme
description. Le pied de page reste dans le flux, ni `fixed` ni `sticky` :
détaché, il recouvrirait le contenu dans l'iframe du CMS ; c'est
`SimulateurScreen` qui le pousse en bas. Les propriétés de bordure s'écrivent en
long, pas en raccourci `border-top` : avec une `var()`, certains moteurs perdent la
bordure sans rien dire.

## apps/simulateur-eligibilite/front/socle/app/model-loading.hook.ts

Le contrat `Model` reste synchrone : seule son arrivée attend. Une arrivée ne
vaut que pour sa source : quand l'app change de modèle, le précédent ne doit pas
rester à l'écran le temps que le suivant arrive.

## apps/simulateur-eligibilite/front/socle/index.ts

L'écran des seeds et son tableau ne sont pas réexportés ici : ils sont chargés à
la demande, et les réexporter les ramènerait dans le chunk d'entrée.

## apps/simulateur-eligibilite/front/socle/model.factory.ts

Le socle ne lit aucune clé : il redonne au modèle ce que le modèle lui a donné.
L'effacement des types est donc sans risque, et il n'a lieu qu'ici (le port
`Model` ne nomme ni question, ni fait, ni cible, ni document).

## apps/simulateur-eligibilite/front/socle/model.types.ts

Le résultat du premier résultat quand il charge ses textes est une promesse qui
ne rejette pas : un échec de chargement est un résultat comme un autre.

## apps/simulateur-eligibilite/front/socle/cerfa/CerfaDocument.tsx

Un clic qui relance une génération ratée ne se signale pas au journal ; ce qu'il
lance, une fois le document prêt, si.

## apps/simulateur-eligibilite/front/socle/cerfa/StrictTextEditor.tsx

Un texte prévu sur une ligne se saisit quand même dans une zone de texte, comme
chez l'éditeur : son retour à la ligne s'y voit et s'y corrige. Le passage de
« déborde » à « tient » et retour s'annonce une fois, pas à chaque frappe.

## apps/simulateur-eligibilite/front/socle/cerfa/StrictTextReview.tsx

Une mesure qui ne se charge pas n'est pas un texte trop long : la phrase le dit,
le texte reste, et « Réessayer » la retente. Le passage d'une phrase à l'autre
s'annonce une fois, pas à chaque frappe.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa-pdf.types.ts

Un gabarit peut mettre plusieurs cases sous un même nom (des boutons radio
déguisés), dont chaque widget ne porte qu'un état ; la casse compte (`/OUI`,
`/Oui`) et les états se relèvent dans le gabarit. Un champ déclaré multiligne dont
le cadre ne montre qu'une ligne voit ses valeurs aplaties sur une ligne, sinon un
`\n` ferait disparaître la suite à l'impression.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa.factory.ts

Aucune méthode n'emploie `this` : un modèle les déstructure en tête de fichier
(`const { text, box } = CerfaFactory;`).

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa.types.ts

Le DTO parle en mots clairs (`longue_distance`) ; la définition du cerfa garde
pour elle les noms exacts du gabarit (`km`, état `Oui`). Un gabarit qui renomme un
champ ne change que sa définition, jamais le DTO. Sans message de texte vide, un
texte vide se valide ; sans message de débordement, celui de la cellule médicale
s'applique.

## apps/simulateur-eligibilite/front/socle/cerfa/downloadable-pdf.hook.ts

Une génération ne rejette jamais : son échec est un état de l'écran, et un PDF
vide n'est pas prêt.

## apps/simulateur-eligibilite/front/socle/cerfa/measure.hook.ts

La mesure suit le cerfa par son nom de fichier, parce qu'un modèle peut en
redonner une copie à chaque rendu.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/box-appearances.service.ts

Un gabarit réel ne donne souvent à ses cases que l'apparence cochée, sans
`/Off`. `pdf-lib` redessine alors toute la case à sa façon en enregistrant et en
aplatissant : la coche du gabarit disparaît et un second cadre s'ajoute au sien.
Une case non cochée n'a besoin que d'un `/Off` vide.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/check-box.service.ts

`PDFCheckBox.check()` de `pdf-lib` retient le premier état « on » qu'il trouve :
pour les radios déguisés, il coche la mauvaise case une fois sur deux. On écrit
donc la valeur du champ, puis pour chaque widget l'état qu'il sait rendre, ou
`/Off`.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/fill-the-form.service.ts

Il n'importe rien de `node:*` : le PDF se génère dans le navigateur et les données
du patient ne quittent pas le poste. Un gabarit déclare sa police, mais
`showValues` redessine tout champ écrit dans la police par défaut de `pdf-lib`,
Helvetica ; sans l'appel qui régénère les apparences, les valeurs sont dans le PDF
mais ne s'affichent pas dans les lecteurs qui ne les régénèrent pas.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/flatten-the-form.service.ts

L'aplatissement retire les champs, donc les marques de cases se relèvent avant.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/overflow.service.ts

Le bas de page qu'une imprimante n'imprime pas fait 5 mm.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/pdf-lib-cerfa.adapter.ts

Rien hors du module n'importe `pdf-lib` ni une pièce, et le chunk d'entrée n'en
porte rien (`tooling/verifier-bundle.ts`).

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/strict-text.service.ts

Le maximum du compteur se compte en points de code (spec médicale § 8) ; la place
restante d'un texte qui tient s'estime avec un texte de remplissage, une
indication et jamais une limite.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/text-fit.service.ts

La marge intérieure d'un widget vaut sa bordure plus un point, jamais 0, sinon le
texte toucherait le cadre — le même calcul que
`defaultTextFieldAppearanceProvider` de `pdf-lib`. `layoutMultilineText` met des
secondes à couper un long texte : quand les lignes du cadre bout à bout ne peuvent
pas contenir sa largeur, on le sait sans le couper.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/widget-page.service.ts

Un gabarit ne renseigne pas toujours la page d'un widget (`/P`) : on la cherche
aussi parmi les annotations de chaque page.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/writable-text.service.ts

Les polices standard du PDF n'écrivent que les caractères de WinAnsi. Un seul
caractère de plus et `pdf-lib` lève une erreur : le PDF ne se génère pas.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf/print-a-pdf.service.ts

Un cadre masqué par `display: none` ne s'imprime pas : il est seulement invisible
et sans taille.

## apps/simulateur-eligibilite/front/socle/cerfa/strict-entries.service.ts

Ce fichier ne charge rien : `pdf-lib` vient avec `measure-strict-texts.ts`.

## apps/simulateur-eligibilite/front/socle/cerfa/template.client.ts

Un modèle obtient l'URL de son gabarit par
`import url from "./gabarit.pdf?url"` ; le chargeur ne fait que la lire.

## apps/simulateur-eligibilite/front/socle/cerfa/text-counters.hook.ts

Le compteur sert à une question dont la réponse s'écrit telle quelle dans un texte
strict du cerfa (T06, R04) ; sans cerfa, ou tant que la mesure se charge, il n'y en
a pas.

## apps/simulateur-eligibilite/front/socle/cerfa/text-sizes.constants.ts

Les tailles viennent du livrable de l'éditeur et changent avec lui : une nouvelle
version du modèle modifie ce fichier, pas le code qui les emploie. Le plancher de
lisibilité est celui du contrat des adresses (CERFA-ADR).

## apps/simulateur-eligibilite/front/socle/developer-tools/DebugTrace.tsx

La trace s'exporte en un fichier fabriqué dans le lien : rien ne quitte le
navigateur. Une cible indéfinie s'y rend par une valeur propre, car JSON n'a pas de
valeur pour elle et `null` veut déjà dire « sans objet ».

## apps/simulateur-eligibilite/front/socle/developer-tools/DeveloperTools.tsx

L'encadré est à part, avec une bordure tiretée : ses boutons ne doivent pas se
confondre avec ceux du parcours. Les propriétés de bordure s'écrivent en long :
une variable CSS absente invaliderait toute la déclaration en raccourci, et
l'encadré disparaîtrait sans bruit.

## apps/simulateur-eligibilite/front/socle/developer-tools/unlock.service.ts

`DEV` vaut vrai sous `vite` et sous Vitest, faux sous `vite build` : les
developer tools n'existent donc pas sur un build de production, staging compris,
même avec les données factices.

## apps/simulateur-eligibilite/front/socle/questionnaire/scroll-to-the-top.service.ts

L'app tourne dans une iframe du CMS. Remonter le document entier fait aussi
défiler la page hôte sous Chrome et Firefox, pas sous Safari : WebKit ne fait pas
défiler une page d'une autre origine. L'app demande donc aussi à la page hôte, par
`postMessage`, de remonter au haut de l'iframe (script `cms.js`).

## apps/simulateur-eligibilite/front/socle/rattachement/RattachementForm.tsx

Choisir dans la liste peut ouvrir le simulateur sans aide qui l'annonce
(RGAA 7.4) : le porteur l'a retirée.

## apps/simulateur-eligibilite/front/socle/rattachement/listes.hook.ts

La liste des services se vide d'abord, pour ne pas montrer ceux de l'établissement
précédent pendant l'appel réseau.

## apps/simulateur-eligibilite/front/socle/rattachement/referentiel.adapter.ts

L'enregistrement d'une saisie libre retient l'entrée dans le simulateur : il
n'attend pas plus que son délai. Passé ce délai, le prescripteur entre sans les
ids et le serveur finit d'écrire pour la visite suivante.

## apps/simulateur-eligibilite/front/socle/rattachement/structures.service.ts

Le fourre-tout est reconnu par son `Id2` Grist, ou par son libellé au cas où
l'`Id2` changerait. Ses services ne s'affichent pas tous : les saisies des
prescripteurs y arrivent aussi. Seules les structures attendues s'affichent,
reconnues à leur libellé, dans l'ordre du porteur.

## apps/simulateur-eligibilite/front/socle/seeds/SeedsScreen.tsx

Ce fichier est le seul du module dans le bundle initial : il ne doit importer ni
le catalogue ni le tableau (`tooling/verifier-bundle.ts` le vérifie).

## apps/simulateur-eligibilite/front/socle/seeds/SeedsTable.tsx

Le titre de section est la légende du tableau : le DSFR la rend visible
(`.fr-table caption`) et annulerait un `fr-sr-only`.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/bound-cerfa.service.ts

Le compilateur interdit à un modèle typé de mentir ; le socle, lui, ne lit aucune
clé, et un modèle effacé peut mentir.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/first-result.hook.ts

Le premier résultat est lu dans un état plutôt que par `use()` : une suspension
née dans un `act` synchrone, celui d'un clic sous les tests, ne reprend jamais.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/ResultatScreen.tsx

Le verrou ne s'annonce pas à l'écran : l'interface nomme l'action et le
« Précédent » de cette page dit ce qui reste ouvert.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/download-the-sheet.hook.ts

Un PDF arrivé après qu'on a quitté la feuille ne sort pas.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/measure-on-paper.service.ts

La mesure se fait sur une copie de la feuille passée en papier, hors de l'écran
(cachée aux lecteurs d'écran et inerte, mais visible pour que la photo du PDF la
voie), à la largeur utile d'une A4. Le bouton « Imprimer » attend d'abord les
polices et les dessins ; `beforeprint` ne peut rien attendre et mesure tout de
suite. Un dessin qui ne se décode pas n'arrête pas l'impression.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/assemble-the-pdf.service.ts

Une A4 par page, l'image posée aux marges des gabarits, comme à l'impression :
9 mm en haut et en bas, 10 mm sur les côtés (`@page` de
`sheet-viewer-print.css`).

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/paper-pdf.adapter.ts

Rien hors du module n'importe `modern-screenshot` ou `pdf-lib` ni une pièce, et le
chunk d'entrée n'en porte rien (`tooling/verifier-bundle.ts`).

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/photograph-a-page.service.ts

Trois pixels d'image par pixel CSS font près de 290 points par pouce, de quoi
garder le texte net à l'impression du PDF. `modern-screenshot` fige la hauteur de
chaque élément qu'il copie : une marge basse qui traversait son parent, fusionnée
avec la sienne, reste alors dedans et tout ce qui suit remonte d'autant (les
marges des cartes décalaient la seconde page de 5 mm) ; on laisse donc sans
hauteur les parents qui ne contiennent pas leurs marges.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-pagination.service.ts

La hauteur utile d'une A4 aux marges des gabarits, moins un demi-millimètre de
réserve contre les arrondis, se lit dans le composant de l'éditeur (§ 9.2). Sur
deux pages, la zone des dessins grandit de toute la place libre, mais pas au-delà
de la hauteur où le plus étroit des dessins touche les bords : passé ce point, à
90 % de la largeur comme de la hauteur (§ 8), aucun dessin ne grandirait plus.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-pdf.port.ts

Le seul type qui traverse le port est `HTMLCanvasElement` : c'est le navigateur,
pas une bibliothèque. Le PDF est une image, son texte ne se sélectionne pas.

## apps/simulateur-eligibilite/front/socle/theme/apply-theme.service.ts

On pose aussi `data-fr-theme`, en plus de `data-fr-scheme` : avant que le DSFR
démarre, il n'y aurait personne pour le traduire, et c'est ce que fait `useIsDark`
de react-dsfr.

## apps/simulateur-eligibilite/front/socle/theme/host-theme.service.ts

Hors iframe, ou sans réponse, le simulateur reste clair : un cadre sombre au
milieu d'une page claire est pire qu'un cadre clair partout.

## apps/simulateur-eligibilite/front/socle/ui/ChoiceFieldset.tsx

Ce groupe est écrit ici et non avec le composant du DSFR : celui-ci range tout le
contenu d'une option dans son libellé, or l'aide d'une option se rend juste sous
elle et un bouton n'a pas sa place dans un libellé. L'aide est sœur de l'option et
non son enfant, parce que le DSFR espace les options d'après leur rang dans le
groupe.

## apps/simulateur-eligibilite/front/socle/ui/Container.tsx

Il prend la hauteur restante quand l'écran est plus haut que le contenu, sans
effet hors d'un conteneur flex : le pied de page se pose ainsi en bas de la
fenêtre.

## apps/simulateur-eligibilite/front/socle/ui/DateField.tsx

On emploie `datetime-local` et non `datetime` : les navigateurs ne rendent que le
premier, et il donne une heure locale.

## apps/simulateur-eligibilite/front/socle/ui/ErrorLines.tsx

Le message d'erreur du DSFR est une boîte flexible : l'icône, puis le texte. Les
lignes vont donc dans une seule boîte, sinon elles se rangent en colonnes à côté
de l'icône.

## apps/simulateur-eligibilite/front/socle/ui/IllustratedCards.tsx

Dans les trois cas la zone garde sa hauteur : la carte ne bouge pas. La clé du
`src` remonte le dessin quand il change, pour qu'un événement tardif de l'ancien ne
touche pas le nouveau.

## apps/simulateur-eligibilite/front/socle/ui/Panel.tsx

Les couleurs suivent les gabarits de l'éditeur : le gris à filet bleu range des
éléments séparés d'un trait ; le bleu pâle porte ce que le prescripteur transmet ;
sur une feuille, le blanc range un texte dans le bloc de suivi ; en texte bleu, le
blanc encadré de bleu porte un rappel ; le blanc bordé de bleu à filet gauche met
un conseil en avant ; le gris à filet vert porte une information générale, sans
titre.

## apps/simulateur-eligibilite/front/socle/ui/SheetFollowUp.tsx

À l'impression, le bloc ouvre la seconde A4 quand la feuille n'en tient pas une, et
ne se coupe que s'il est plus haut qu'une page.

## apps/simulateur-eligibilite/front/socle/app/dsfr-overrides.css

Ces surcharges ne servent que lorsqu'aucune prop ne suffit. Les boutons radio
« riches » perdent leur picto : le DSFR réserve 5.5rem de hauteur au picto, ce qui
ne convient pas ici. À la dernière étape, la ligne de détail du stepper est masquée
par le DSFR ; on la rétablit.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/feedback-link.css

`a.` passe devant le soulignement et le fond que le DSFR donne aux liens. Le DSFR
ajoute l'icône des liens externes ; le libellé suffit, on la retire.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-paper.css

La mise en page d'impression est posée par un attribut (`data-paper`), pas par la
feuille affichée.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-viewer-print.css

`!important` y est nécessaire parce que le cadre de l'écran pose ses marges en
style en ligne, et parce que `display: flex` l'emporte sur `fr-no-print`.

## apps/simulateur-eligibilite/front/socle/ui/conditional-panel.css

Le panneau suit le § du contrat d'intégration. Sa question est en 18 px à 8 px de
son premier choix (le DSFR impose la taille en `!important`) ; les espaces internes
sont de 8 px entre deux choix, 8 px entre deux champs, rien sous le dernier ni sous
sa question.

## apps/simulateur-eligibilite/front/socle/ui/illustrated-cards.css

La zone du dessin reste blanche dans les deux thèmes, car un dessin peut avoir un
fond blanc opaque ; le statut de chargement s'écrit en gris sur cette zone blanche.

## apps/simulateur-eligibilite/front/socle/ui/panel.css

L'échelle de `fr-h5` est reprise parce que le DSFR force sa taille : la feuille ne
pourrait pas la réduire autrement.
