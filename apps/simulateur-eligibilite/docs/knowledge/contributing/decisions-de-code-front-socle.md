# Décisions de code du front, socle

> Les commentaires de code sont interdits. Ce fichier garde ce qu'ils disaient
> et que le code ne dit pas : contraintes externes, invariants du domaine,
> pièges. Une section par fichier source. Les fichiers absents n'avaient que des
> commentaires qui répétaient le code.

## apps/simulateur-eligibilite/front/socle/analytics/boutons/button-exposure.entity.ts

Une exposition de bouton (ANA22-02) dure tant que le bouton reste à la même
place ; ses clics s'y rattachent, quel qu'en soit le nombre.

## apps/simulateur-eligibilite/front/socle/analytics/boutons/button-place.vo.ts

Une place de bouton se définit par l'écran, l'affichage, la révision, et l'objet
montré (version de la fiche en R2, du document en R3). L'avis n'a pas d'objet à
lui : il porte la révision et le document en R3. Deux places égales signifient
que le bouton n'a pas bougé ; il garde alors son exposition.

## apps/simulateur-eligibilite/front/socle/analytics/boutons/button.hook.ts

Un clic part avec l'exposition courante de son bouton, jamais avec celle d'un
autre affichage ou d'un autre objet. Sans exposition courante, rien ne part. Ce
qui part ou non est décidé par `Journey`.

## apps/simulateur-eligibilite/front/socle/analytics/boutons/exposed-buttons.entity.ts

Au plus une exposition courante par bouton. Un bouton offert de nouveau à la
même place garde la sienne : un rendu ou un montage de plus ne change rien. Une
autre place (affichage, révision ou objet différent), ou un bouton retiré puis
réoffert, ouvre une nouvelle exposition. Un clic ne part que si l'écran montre
encore le bouton à sa place.

## apps/simulateur-eligibilite/front/socle/analytics/boutons/result-screen.hook.ts

Un écran de résultat ouvre son affichage une fois par simulation affichée, comme
une page de questionnaire. La ref le garde si React rejoue l'effet (StrictMode).
Il s'ouvre avant les effets de l'écran (`useLayoutEffect`), pour que ses boutons
y soient déjà exposés.

## apps/simulateur-eligibilite/front/socle/analytics/document/document-revision.entity.ts

Une révision du document R3 (`dr1`, `dr2`…) naît sous une révision du R2. Une page
de P3 validée qui change les réponses la remplace. Ses versions (`d1`, `d2`…)
changent dès que le PDF change ; elle, seulement quand le complément change.

## apps/simulateur-eligibilite/front/socle/analytics/document/document-version.entity.ts

L'identité d'une version du document R3 est l'empreinte de ce que le PDF montre :
son DTO, la taille de ses textes imprimés, et la révision du document dont il
vient. Une empreinte nouvelle ouvre la version suivante ; un rendu qui change
sans que le DTO change en ouvre donc une aussi, sous la même révision. Les clés
des DTO sont triées pour que deux DTO égaux donnent la même empreinte quel que
soit leur ordre de remplissage.

## apps/simulateur-eligibilite/front/socle/analytics/document/withdraw-a-document.usecase.ts

Retirer le document prêt (édition, nouvelle génération, sortie de l'écran) fait
cesser l'exposition de ses boutons : un clic n'en part plus avant qu'un document
de nouveau prêt ne les réexpose.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/audience-event.entity.ts

Les noms d'événements forment une liste fermée : un nom composé à l'appel ne
compile pas. Elle couvre le questionnaire (début, étapes, fin, abandon) et le
verdict d'un parcours ALD à l'arrivée sur le premier résultat. C'est un objet
`as const` et non un `enum`, parce que `erasableSyntaxOnly` (tsconfig) interdit
l'`enum`. L'événement ne porte jamais un nom de service saisi, seulement l'id que
le référentiel lui a donné.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/cms-consent.adapter.ts

L'app tourne dans une iframe du CMS : c'est le CMS qui propose l'opt-out et
transmet le choix par `postMessage` (ADR-0011). Hors iframe, ou sans réponse dans
le délai, la mesure continue — l'opt-out n'existe que là où le CMS l'offre. Seule
la page parente est écoutée et son origine n'est pas vérifiée : le message ne
porte aucune donnée, il arrête ou reprend notre propre mesure. Matomo et le
journal suivent le même choix, demandé une fois.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/cms.js

Ce script se colle dans Sites Conformes (Paramètres → Scripts personnalisés →
section `<body>`, entre `<script type="module">` et `</script>`). En module il a
sa propre portée et s'exécute une fois la page analysée, pied de page compris.
Il est le côté CMS de trois protocoles : l'opt-out de la mesure (accord avec
`cms-consent.adapter.ts`), le thème résolu par le DSFR du CMS (accord avec
`theme/host-theme.service.ts`), et la demande de remonter au haut de l'iframe
(accord avec `questionnaire/scroll-to-the-top.service.ts`). Le choix d'opt-out
vit en mémoire et dans le stockage du CMS quand il est disponible. Il ne répond
qu'à l'origine du simulateur embarqué.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/matomo-audience.adapter.ts

Le traceur ne se charge qu'en build de production, ou avec
`VITE_MATOMO_ENABLED=true` en local. Il ne demande pas de consentement : la
mesure reste dans l'exemption CNIL (ADR-0003), agrégée par service. Il attend le
choix du prescripteur avant de mesurer ou de charger `matomo.js` : au premier
suivi il amorce `_paq` et charge le script (`container.ts` passe `loadMatomo`,
les tests restent sans réseau) ; au refus il jette l'attente et n'émet plus rien.
Le traceur est sans cookie (`disableCookies`) : l'app tourne dans l'iframe du CMS,
un contexte tiers où les cookies sont bloqués. L'IP s'anonymise côté instance
Matomo, l'API JS ne le permet pas. On passe par le tag de suivi (`_paq` et
`matomo.js`) et non par le Tag Manager, sur l'instance mutualisée beta.gouv
(site 275). Cette instance n'offre pas de custom dimension (risque R-8) : le
service est porté par l'événement (ADR-0002). Le seul endroit qui crée la file
est le point d'entrée ; quand `matomo.js` se charge, le tag remplace `_paq` par un
objet actif et rejoue ce qui était empilé.

## apps/simulateur-eligibilite/front/socle/analytics/envoi/server-journal.adapter.ts

Chaque événement part seul, en `keepalive`, qui survit à la fermeture de
l'onglet. Sur une erreur réseau, une réponse 5xx ou une 429, il réessaie (la 429
dit « trop d'écritures de cette IP dans la minute », pas « mauvais événement ») ;
une autre 4xx ne se réessaie pas. Il n'y a ni file ni stockage : une perte se lit
dans le journal par un trou dans les `sequence` d'une simulation. L'opt-out du
CMS vaut aussi pour le journal (ADR-0011).

## apps/simulateur-eligibilite/front/socle/analytics/questionnaire/page-view.entity.ts

Un affichage de page expose ses questions à leur apparition, sous un id qu'il
donne : un rendu de plus ne change rien. Un écran de résultat ouvre aussi un
affichage, sans question, où ses boutons sont exposés.

## apps/simulateur-eligibilite/front/socle/analytics/questionnaire/phase-boundaries.entity.ts

Les limites des phases sont la première et la dernière page de P1, P2 et P3 au
moment où le prescripteur les voit (REFERENTIEL/10 du paquet v10.2.2). Une limite
part une fois par page : une page rouverte ne la redit pas, une autre page
devenue la dernière la dit à son tour. Un changement de parcours ne refait pas
une limite déjà affichée.

## apps/simulateur-eligibilite/front/socle/analytics/questionnaire/questionnaire-run.entity.ts

Le questionnaire du complément (celui du cerfa) n'est pas compté par la mesure
d'audience. Un questionnaire qui a déjà des réponses reprend : son début n'est
pas réémis. L'abandon ne part pas pour un questionnaire fini. `serviceId` reste
`null` tant que personne ne s'est rattaché.

## apps/simulateur-eligibilite/front/socle/analytics/questionnaire/questionnaire.hook.ts

Le rattachement se lit ici, en session : il ne transite pas par le questionnaire,
qui ignore qui prescrit. Un affichage naît d'une autre simulation, jamais d'un
rendu ; une saisie qui change les questions de la page les montre dans le même
affichage. La ref garde la simulation ouverte si React rejoue l'effet
(StrictMode).

## apps/simulateur-eligibilite/front/socle/analytics/resultat/revision.entity.ts

Une révision du premier résultat (`r1`, `r2`…, voir `docs/knowledge/CONTEXT.md`)
naît à l'affichage d'un R2 et tombe quand une modification de P1 ou de P2 la rend
caduque. Ce qu'elle dit au journal ne vient que des sorties calculées : sans
issue ou sans support elle ne naît pas (contrat v10.2.2) ; sans mode, le champ ne
part pas. Un code sans valeur ne part pas, car le contrat lit son absence comme
« inconnu ». Une liste de codes vide part (les règles n'en ont donné aucun) ;
sans liste, il manquait un fait. La composition du transport part toujours, et le
mode terrestre seulement quand elle en a un (ANA22-04).

## apps/simulateur-eligibilite/front/socle/analytics/resultat/results.entity.ts

`Journey` numérote les révisions du premier résultat dans l'ordre du parcours. Une
nouvelle révision naît sauf si l'écran réaffiche la révision courante, ou si les
règles n'en donnent ni l'issue ni le support. Une nouvelle version du document
naît sauf si elle montre la dernière ; sans support de cerfa, aucun document. Une
page de P3 qui change les réponses fait tomber le document affiché et annonce la
révision suivante attendue (R13).

## apps/simulateur-eligibilite/front/socle/analytics/resultat/sheet-version.entity.ts

Une version de la fiche patient (`f1`, `f2`…) naît une par révision qui en montre
une. La fiche ne vient que du premier résultat : ce qui la changerait fait tomber
sa révision.

## apps/simulateur-eligibilite/front/socle/analytics/simulation/close-a-simulation.usecase.ts

La fermeture part après les événements de la simulation, avant que la suivante
s'ouvre.

## apps/simulateur-eligibilite/front/socle/analytics/simulation/event-sequence.entity.ts

Les événements d'une simulation sont numérotés dans l'ordre, sans trou, datés, et
sous l'enveloppe du contrat v10.2.3. Un trou dans les numéros dit qu'un événement
s'est perdu. Chaque événement dit le contrat, sa provenance et son origine : le
prescripteur, ou l'app seule (exposition passive, mesure, échec, PDF remis). Une
simulation fermée ne garde plus rien : un geste resté sur un ancien écran ne part
pas sous elle.

## apps/simulateur-eligibilite/front/socle/analytics/simulation/journey.entity.ts

Le parcours suit les affichages de page, les questions validées, les phases où il
entre et qu'il quitte (une fois chacune), et leurs limites affichées. Il numérote
les révisions du premier résultat et fait tomber la révision courante quand une
page de P1 ou de P2 change les réponses validées ; une page de P3 fait tomber le
document (R13). Il numérote les versions du document R3, qui viennent de la
révision courante. R2 et R3 ouvrent un affichage où leurs boutons sont exposés
tant qu'ils y restent. L'intention du parcours est celle du premier choix validé :
un retour sur P0 peut changer le choix à l'écran, pas l'intention. Une simulation
ouverte sur une seed n'est pas un parcours de prescripteur : rien n'en part.

## apps/simulateur-eligibilite/front/socle/analytics/simulation/journey.hook.ts

Le parcours s'ouvre et lit l'intention avant les effets des écrans du simulateur
(`useLayoutEffect`) : le début précède la première page, et l'intention la page
qui suit P0. Le simulateur le pose dans l'arbre (`JourneyProvider`) pour que le
questionnaire y signale ses pages. « Précédent » et le retour à P0 le gardent ;
« Faire une nouvelle simulation » le ferme, remonte le simulateur et en ouvre un
autre. Le rattachement se lit ici, en session.

## apps/simulateur-eligibilite/front/socle/analytics/simulation/start-a-simulation.usecase.ts

Le parcours garde les ids de l'établissement et du service du rattachement et les
écrit sur chacun de ses événements. Chaque événement dit quelle app l'a produit :
la version des règles du modèle ouvert et celle du build. Le commit déployé, le
serveur l'écrit à la réception.

## apps/simulateur-eligibilite/front/socle/app/App.tsx

L'écran de rattachement passe en premier : on ne simule pas sans s'être rattaché.
Le rattachement n'attend pas le modèle, il se charge pendant. Le branchement des
developer tools se décide ici : le simulateur reçoit du contenu déjà composé et
n'importe rien de `developer-tools/`. En local ils ouvrent le bouton vers l'écran
des seeds, le choix du modèle quand l'app en a plusieurs, et la trace de debug ;
la trace s'ouvre aussi partout pour « Assurance Maladie ». Changer de modèle
commence une simulation : les réponses de l'un ne valent rien pour l'autre ;
choisir le modèle déjà ouvert ne change rien.

## apps/simulateur-eligibilite/front/socle/app/Footer.tsx

Le pied de page sert au support : quand un résultat surprend, on sait quel code
tournait. Le tag d'une version porte le nom de l'app, et son `@` est encodé comme
dans l'URL d'une release GitHub. L'iframe interdit de naviguer sur place : le
lien de version ouvre une nouvelle fenêtre, et la mention « nouvelle fenêtre »
l'annonce aux lecteurs d'écran. Le pied de page reste dans le flux, ni `fixed` ni
`sticky` : détaché, il recouvrirait le contenu dans l'iframe du CMS ; c'est
`SimulateurScreen` qui le pousse en bas. Les propriétés de bordure s'écrivent en
long, pas en raccourci `border-top` : avec une `var()`, certains moteurs perdent
la bordure sans rien dire.

## apps/simulateur-eligibilite/front/socle/app/SimulateurScreen.tsx

À l'écran, la page fait au moins la hauteur de la fenêtre, pour que le pied de page
reste en bas. À l'impression, non : la feuille ne doit pas laisser de page blanche
derrière elle.

## apps/simulateur-eligibilite/front/socle/app/model-choice.hook.ts

Un modèle ne se charge que quand il s'ouvre. Le choix ne survit pas au
rechargement de la page : l'app ne garde rien entre deux chargements.

## apps/simulateur-eligibilite/front/socle/app/model-loading.hook.ts

Le contrat `Model` reste synchrone : seule son arrivée attend. Une arrivée ne
vaut que pour sa source : quand l'app change de modèle, le précédent ne doit pas
rester à l'écran le temps que le suivant arrive.

## apps/simulateur-eligibilite/front/socle/cerfa/CerfaDocument.tsx

Le PDF se génère une fois, à l'affichage du document, dans le navigateur, à moins
que l'appelant ne le remette déjà généré (`prepared`) : les deux actions et
l'aperçu portent alors le même PDF. Le texte du résultat ne vient qu'avec un PDF
prêt et non vide ; avant, « Génération du document en cours… » tient sa place,
après un échec l'alerte, et le clic réessaie sans reprendre l'ancien PDF
(NAV-ETATS-R3-001). Un texte strict qui ne tient pas ouvre son éditeur au-dessus
des actions : le PDF n'est plus qu'un aperçu marqué et les deux actions
attendent ; les brouillons présents au montage font aussi du PDF un aperçu. Une
action qui attend un PDF ne se fait plus si le document a été quitté entre-temps.
« Imprimer » vient avant « Télécharger » : côte à côte s'ils tiennent, l'un sous
l'autre sinon, le groupe DSFR passant à la ligne sans couper un libellé. Le DTO se
lit une fois. Un clic qui relance une génération ratée ne se signale pas au
journal ; ce qu'il lance, une fois le document prêt, si.

## apps/simulateur-eligibilite/front/socle/cerfa/CerfaPreview.tsx

Un navigateur sans lecteur PDF intégré (la plupart des téléphones) ne montre rien
de l'aperçu : une phrase renvoie alors au téléchargement. Rien de l'aperçu ne
s'imprime avec la page, « Imprimer » imprime le document lui-même. L'URL du PDF
est libérée quand l'aperçu le quitte.

## apps/simulateur-eligibilite/front/socle/cerfa/StrictTextEditor.tsx

Rien ne tronque la saisie, pas même un collage (spec médicale § 8). Un texte
prévu sur une ligne se saisit quand même dans une zone de texte, comme chez
l'éditeur : son retour à la ligne s'y voit et s'y corrige. La mesure est celle du
PDF ; tant qu'elle se charge, le maximum est celui de la génération. Le passage de
« déborde » à « tient » et retour s'annonce une fois, pas à chaque frappe. Rien de
la saisie ne part au journal.

## apps/simulateur-eligibilite/front/socle/cerfa/StrictTextReview.tsx

Tant que la mesure se charge, le champ n'a ni compteur ni erreur. Si elle ne se
charge pas, la phrase le dit, le texte reste, et « Réessayer » la retente : ce
n'est pas un texte trop long. Le passage d'une phrase à l'autre s'annonce une
fois, pas à chaque frappe.

## apps/simulateur-eligibilite/front/socle/cerfa/StrictTexts.tsx

La mesure se charge avec le premier éditeur, une fois : `pdf-lib` et le gabarit,
comme pour la génération. Les textes à réécrire sont ceux qui débordent
(`overflowing`, absent tant que le PDF n'est pas généré) et ceux qui ont un
brouillon.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa-pdf.port.ts

Le port du PDF ne sait ni quelle bibliothèque s'en charge, ni comment elle se
charge. Un texte n'y est jamais coupé et ne bloque jamais le PDF : un texte qui ne
tient pas se dessine sous son cadre, un texte strict s'écrit à sa taille ou en
partie. Aplatir le PDF le laisse sans aucun champ : il s'imprime tel quel et rien
ne s'y corrige plus dans un lecteur.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa-pdf.types.ts

Un gabarit peut mettre plusieurs cases sous un même nom (des boutons radio
déguisés), dont chaque widget ne porte qu'un état ; la casse compte (`/OUI`,
`/Oui`) et les états se relèvent dans le gabarit, ils ne se devinent pas. Un
champ déclaré multiligne dont le cadre ne montre qu'une ligne voit ses valeurs
aplaties sur une ligne, sinon un `\n` ferait disparaître la suite à l'impression.
Un texte dessiné hors de tout champ part de la ligne de base de sa première
ligne, passe à la ligne dans `at.width`, et `singleLine` le fait d'abord
rapetisser pour tenir sur une ligne. Un texte strict s'écrit à sa taille et à
aucune autre, ou pas du tout ; le cerfa qui en déborde n'est qu'un aperçu. Rien
d'un type de bibliothèque PDF ne figure ici.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa.factory.ts

Aucune méthode n'emploie `this` : un modèle les déstructure en tête de fichier
(`const { text, box } = CerfaFactory;`). Le DTO ne sait pas combien de cases a un
champ de date, ni combien de volets portent un texte dessiné : la fabrique
l'exprime par une date et une position par volet.

## apps/simulateur-eligibilite/front/socle/cerfa/cerfa.types.ts

Le DTO parle en mots clairs (`longue_distance`) ; la définition du cerfa garde
pour elle les noms exacts du gabarit (`km`, état `Oui`). Un gabarit qui renomme un
champ ne change que sa définition, jamais le DTO. Un champ de date reçoit une
date ISO (`AAAA-MM-JJ`) et l'écrit selon ses cases : `JJMMAAAA` sur huit,
`JJ/MM/AAAA` sinon. Une case qui partage son champ avec d'autres voit sa marque
dessinée, un champ ne gardant qu'une valeur. Un texte qui tient sur une ligne n'y
accepte pas de retour à la ligne ; sans cette règle, son champ passe en
multiligne. Sans message de texte vide, un texte vide se valide ; sans message de
débordement, celui de la cellule médicale s'applique. Deux textes mesurés sous le
même identifiant n'en font qu'un, à la plus petite taille ; sans identifiant, la
clé du DTO sert.

## apps/simulateur-eligibilite/front/socle/cerfa/downloadable-pdf.hook.ts

Une génération ne rejette jamais : son échec est un état de l'écran, et un PDF
vide n'est pas prêt. Qui prépare le document avant de l'afficher le génère de la
même façon (`useGeneration`) puis le lui remet. Après un échec, le clic régénère
le PDF sans aperçu, et l'action attend la nouvelle tentative puis se fait sur son
PDF, une fois le document prêt signalé. L'issue d'une autre tentative ne compte
pas. Le document quitté entre-temps ne fait plus rien.

## apps/simulateur-eligibilite/front/socle/cerfa/generate-the-cerfa.usecase.ts

Le cerfa ne sait pas d'où viennent ses données : il reçoit son DTO, que le
simulateur calcule, et qu'une autre source pourrait calculer. Ce fichier garde la
règle du cerfa : l'ordre des opérations, ce qui fait d'un PDF un aperçu, sa
marque. Le PDF, lui, exécute et ne décide de rien. Une entrée absente, vide ou
fausse laisse sa place vide. Un texte dessiné se répète sur chaque volet qui le
porte ; un texte strict s'y dessine à sa taille, ou par son plus long début qui
tient, et déborde. Une case dessinée ne donne aucune valeur à écrire : elle part
dans les marques.

## apps/simulateur-eligibilite/front/socle/cerfa/measure.hook.ts

La mesure suit le cerfa par son nom de fichier, parce qu'un modèle peut en
redonner une copie à chaque rendu. Un chargement raté se dit et se retente à la
demande ; rien ne se mesure tant qu'il n'est pas retenté.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/box-appearances.service.ts

Un gabarit réel ne donne souvent à ses cases que l'apparence cochée, sans
`/Off`. `pdf-lib` redessine alors toute la case à sa façon en enregistrant et en
aplatissant : la coche du gabarit disparaît et un second cadre s'ajoute au sien.
Une case non cochée ne montre rien : son `/Off` vide suffit.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/check-box.service.ts

`PDFCheckBox.check()` de `pdf-lib` retient le premier état « on » qu'il trouve :
pour les radios déguisés, il coche la mauvaise case une fois sur deux. On écrit
donc la valeur du champ, puis pour chaque widget l'état qu'il sait rendre, ou
`/Off`. Si aucun widget ne sait rendre l'état demandé, on lève une erreur plutôt
que de laisser la case vide sans rien signaler sur un document opposable.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/field-date.service.ts

Un champ de date a un nombre fixe de cases, lu sur le champ du PDF : huit cases
donnent `JJMMAAAA`, dix donnent `JJ/MM/AAAA`. Une valeur qui n'a pas la forme ISO
ressort telle quelle : un champ vide ne doit pas devenir `00000000`.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/fill-the-form.service.ts

Ce fichier ne fait que l'écriture ; ce qu'il faut écrire se décide d'après le DTO
du cerfa. Il n'importe rien de `node:*` : le PDF se génère dans le navigateur et
les données du patient ne quittent pas le poste. Un champ porté par plusieurs
volets s'écrit une seule fois, les volets restant cohérents par construction. Un
texte s'écrit à la taille visée, puis réduite, puis rapetissé à la ligne jusqu'au
plancher ; au-delà il laisse le champ vide et se dessine sous son cadre ; s'il
sortirait de la page, il descend sous le plancher — illisible plutôt que sur la
ligne suivante du formulaire. Plus long que le nombre de caractères du champ, il
laisse toujours le champ vide. Un gabarit déclare sa police, mais `showValues`
redessine tout champ écrit dans la police par défaut de `pdf-lib`, Helvetica : le
texte se mesure donc dans cette police-là. Sans l'appel qui régénère les
apparences, les valeurs sont dans le PDF mais ne s'affichent pas dans les lecteurs
qui ne les régénèrent pas.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/flatten-the-form.service.ts

L'aplatissement retire les champs, donc les marques de cases se relèvent avant. Ce
qu'un champ ne sait pas montrer se dessine ensuite : la marque d'une case qui
partage son champ (l'apparence cochée de la case elle-même, recopiée sur chaque
volet), un texte là où le gabarit n'a pas de champ, un texte trop long pour son
cadre. Un aperçu porte en plus sa marque en travers de chaque page, grise et
transparente pour que ce qu'elle couvre reste lisible.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/measure-strict-texts.service.ts

La mesure des textes stricts d'un gabarit est celle de l'écriture, faite sur une
copie de travail que rien n'écrit. Un texte strict dessiné se mesure sans gabarit,
Helvetica suffisant.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/overflow.service.ts

Un texte se dessine sous son cadre s'il est plus long que le nombre de caractères
de son champ, ou s'il ne tient pas au plancher de lisibilité et reste près du
cadre une fois dessous. Le champ reste vide, le texte part du haut du cadre, garde
sa largeur et continue en dessous, quitte à passer sur ce qui s'y trouve. Il
s'écrit à la taille réduite ou à la plus grande taille où il reste près de son
cadre, et ne descend plus bas que s'il sortirait de la page, jusqu'au plancher où
il s'écrit quand même : le PDF n'est jamais bloqué. Le bas de page qu'une
imprimante n'imprime pas fait 5 mm.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/pdf-lib-cerfa.adapter.ts

Ce fichier est le point d'entrée du module : il répond au port et charge ses
pièces à la demande, une fois, au premier appel. Un chargement raté ne se garde
pas, pour que « Réessayez » puisse réussir. Rien hors du module n'importe
`pdf-lib` ni une pièce, et le chunk d'entrée n'en porte rien
(`tooling/verifier-bundle.ts`).

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/strict-text.service.ts

La mesure d'un texte strict est celle de l'écriture : le champ du gabarit (passé
en multiligne ou gardé sur une ligne), sa marge, Helvetica, la mise en lignes de
`pdf-lib`. La génération et l'éditeur de l'écran la partagent. Le maximum du
compteur se compte en points de code (spec médicale § 8) : pour un texte qui
déborde c'est la longueur de son plus long début qui tient ; pour un texte qui
tient c'est sa longueur plus la place restante estimée avec un texte de
remplissage — une indication, jamais une limite. Un retour à la ligne ne s'imprime
pas sur une ligne (T06, R04). La recherche de longueur double jusqu'à ne plus
tenir, puis se cherche par dichotomie ; au-delà d'un seuil elle s'arrête, aucune
cellule d'un cerfa n'en tient tant.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/text-fit.service.ts

La mesure emploie les fonctions de `pdf-lib` qui font le rendu : mesure et rendu
s'accordent toujours. Le nombre maximal de caractères du champ compte aussi. La
marge intérieure d'un widget vaut sa bordure plus un point, jamais 0, sinon le
texte toucherait le cadre — le même calcul que
`defaultTextFieldAppearanceProvider` de `pdf-lib`. `layoutMultilineText` met des
secondes à couper un long texte : quand les lignes du cadre bout à bout, chacune
avec l'espace où le texte se coupe, ne peuvent pas contenir sa largeur, on le sait
sans le couper.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/widget-page.service.ts

Un gabarit ne renseigne pas toujours la page d'un widget (`/P`) : on la cherche
aussi parmi les annotations de chaque page.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/writable-text.service.ts

Les polices standard du PDF n'écrivent que les caractères de WinAnsi. Un seul
caractère de plus et `pdf-lib` lève une erreur : le PDF ne se génère pas. Chaque
caractère non écrivable prend donc sa forme simple (« ᵉ » donne « e », « ț »
donne « t »), sinon « ? ».

## apps/simulateur-eligibilite/front/socle/cerfa/pdf-lib/write-a-text.service.ts

Chaque étape d'écriture écrit le texte si elle y arrive, sinon passe la main à la
suivante. Un texte strict n'a pas ces étapes : il s'écrit à sa taille ou pas. Un
widget à taille propre (volets 3 et 4 de la DAP) l'emporte sur celle du champ chez
`pdf-lib` : sans précaution son texte s'y dessinerait à sa taille, coupé.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf/PdfActionButton.tsx

Tant que le PDF se prépare, le bouton attend et « Télécharger » dit
« Préparation du PDF », comme le bouton de l'éditeur. Le document quitté pendant
qu'il se prépare se garde (`useShown`) : un PDF arrivé après coup n'en sort
jamais.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf/pdf-file-name.vo.ts

La locale suédoise écrit la date en `AAAA-MM-JJ`, qui se trie ; le nom du fichier
est la racine du document puis cette date, en `.pdf`.

## apps/simulateur-eligibilite/front/socle/cerfa/pdf/print-a-pdf.service.ts

Le PDF se charge dans un cadre invisible qui ouvre le dialogue d'impression du
navigateur sur le PDF, pas sur la page : le prescripteur imprime le document même
qu'il télécharge. Un cadre masqué par `display: none` ne s'imprime pas : il est
seulement invisible et sans taille.

## apps/simulateur-eligibilite/front/socle/cerfa/strict-entries.service.ts

Chacun se mesure comme il s'écrit : la génération, l'éditeur de R3 et le compteur
d'une question partagent cette mesure. Ce fichier ne charge rien : `pdf-lib` vient
avec `measure-strict-texts.ts`. Un texte dessiné sur chaque volet tient sur le
plus étroit.

## apps/simulateur-eligibilite/front/socle/cerfa/strict-text-review.hook.ts

Le texte montré est celui que le prescripteur vient de saisir, sinon celui qu'il a
validé, sinon celui que les réponses composent : tant qu'il n'y touche pas, le
texte suit les réponses. Sans mesure, on ne sait pas si un texte tient : le
document attend. La saisie vit le temps de la page et repart de rien dès que `on`
change.

## apps/simulateur-eligibilite/front/socle/cerfa/template.client.ts

Un modèle obtient l'URL de son gabarit par
`import url from "./gabarit.pdf?url"` ; le chargeur ne fait que la lire.

## apps/simulateur-eligibilite/front/socle/cerfa/text-counters.hook.ts

Le compteur sert à une question dont la réponse s'écrit telle quelle dans un texte
strict du cerfa (T06, R04) : « saisis / maximum caractères », mesuré sur le cerfa,
et le message de la règle quand le texte n'y tient pas — la page attend alors
qu'il tienne. Sans cerfa, ou tant que la mesure se charge, pas de compteur.

## apps/simulateur-eligibilite/front/socle/cerfa/text-sizes.constants.ts

Les tailles viennent du livrable de l'éditeur et changent avec lui : une nouvelle
version du modèle modifie ce fichier, pas le code qui les emploie. Tout texte
s'écrit à la taille visée s'il y tient ; la taille réduite est celle où descend un
texte trop long avant de rapetisser, et celle d'un texte dessiné hors de son
champ ; un texte strict n'y descend jamais. Le plancher de lisibilité est celui du
contrat des adresses (CERFA-ADR) : un texte qui n'y tient pas se dessine sous son
cadre ; un texte trop long pour le nombre de caractères de son champ ne descend
jusque-là que s'il sortirait de la page.

## apps/simulateur-eligibilite/front/socle/cerfa/typography.service.ts

On ne mesure jamais le texte, seulement son identifiant et sa taille. Un texte
sans identifiant se mesure sous sa clé du DTO. Un texte porté par plusieurs volets,
ou deux textes du même identifiant, gardent la plus petite taille. Une taille non
lue pourrait être la plus petite : le texte est compté sans taille.

## apps/simulateur-eligibilite/front/socle/developer-tools/DebugTrace.tsx

La trace s'exporte en un fichier fabriqué dans le lien : rien ne quitte le
navigateur. Le fichier dit aussi quel code tournait, pour rapprocher une trace
d'un déploiement. Une cible indéfinie se rend par une valeur propre, car JSON n'a
pas de valeur pour elle et `null` veut déjà dire « sans objet ». Chaque question
validée garde sa réponse et ce qui s'y proposait : c'est ce qui distingue une
réponse possible refusée d'une réponse possible jamais montrée.

## apps/simulateur-eligibilite/front/socle/developer-tools/DeveloperTools.tsx

Ces outils ne s'ouvrent qu'en local, quel que soit le service choisi. L'encadré
est à part, avec une bordure tiretée : ses boutons ne doivent pas se confondre
avec ceux du parcours. Ce fichier ne garde pas l'accès, c'est l'appelant qui
décide de l'afficher. Les propriétés de bordure s'écrivent en long : une variable
CSS absente invaliderait toute la déclaration en raccourci, et l'encadré
disparaîtrait sans bruit. Le groupe d'un bouton enfoncé porte
`fr-btns-group--icon-left` : sans lui, le DSFR réduirait le bouton à son icône.

## apps/simulateur-eligibilite/front/socle/developer-tools/unlock.service.ts

`DEV` vaut vrai sous `vite` et sous Vitest, faux sous `vite build` : les developer
tools n'existent donc pas sur un build de production, staging compris, même avec
les données factices. La trace de debug s'ouvre en plus sur tous les
environnements pour la structure « Assurance Maladie » ; elle ne montre que le
parcours en cours, ni seeds ni modèle de démonstration.

## apps/simulateur-eligibilite/front/socle/index.ts

L'écran des seeds et son tableau ne sont pas réexportés ici : ils sont chargés à
la demande, et les réexporter les ramènerait dans le chunk d'entrée.

## apps/simulateur-eligibilite/front/socle/model.factory.ts

Le socle ne lit aucune clé : il redonne au modèle ce que le modèle lui a donné.
L'effacement des types est donc sans risque, et il n'a lieu qu'ici (le port
`Model` ne nomme ni question, ni fait, ni cible, ni document).

## apps/simulateur-eligibilite/front/socle/model.types.ts

Le socle déroule le parcours et ne lit aucune clé du modèle : il transporte les
réponses, les faits et les cibles, et donne à chaque résultat ce qu'il déclare
lire (`reading`). Un résultat ne lit rien d'autre, et ce qu'il lit se sait sans le
dérouler. Le résultat du premier résultat quand il charge ses textes est une
promesse qui ne rejette pas : un échec de chargement est un résultat comme un
autre. Le titre d'un refus se lit en rouge foncé. Le bouton d'avis se place en R2
si le prescripteur vérifie ou si rien ne se complète, et en R3 une fois le
document prêt. L'indicateur ALD s'envoie à chaque arrivée sur le premier résultat
et ne fait poser aucune question : la mesure suit le parcours, elle ne le change
pas. Sous-champs posés sur la page de leur question, ils ne comptent pas comme une
page de plus. La carte des endroits du cerfa fait vérifier par le compilateur que
le métier et l'écran parlent du même DTO.

## apps/simulateur-eligibilite/front/socle/questionnaire/QuestionField.tsx

`undefined` retire la réponse : un champ vidé n'est plus répondu. Le groupe porte
l'identifiant de sa question, pour qu'un lien qui la rouvre y pose le focus. Une
adresse a un message par champ et lit celui du groupe tant qu'aucun de ses champs
n'est fautif. Rien de coché dans un groupe de cases est une absence de réponse ;
une case seule décochée répond `false`, et cochée, elle affiche ses questions sous
elle. Une date que le navigateur ne lit pas laisse la réponse vide : le message
vient du champ, pas de la réponse.

## apps/simulateur-eligibilite/front/socle/questionnaire/QuestionFields.tsx

Une question qui s'affiche sous une réponse (`shownUnder`) se pose dans le
panneau de cette réponse si elle est sélectionnée sur la page, sinon à son rang.
Un parent n'ouvre qu'un panneau, même pour plusieurs questions, et son apparition
s'annonce sans bouger le focus. Les liens vers les réponses à revoir sont de
vraies adresses : on peut les ouvrir au clavier et le bouton Retour y revient ; le
clic passe par la simulation, qui garde le brouillon de la page quittée.

## apps/simulateur-eligibilite/front/socle/questionnaire/QuestionnaireForm.tsx

Le stepper compte des parties, pas des pages : une question de plus ne le décale
pas ; il annonce la partie suivante s'il y en a une dans ce questionnaire, la
dernière n'annonce rien car ce qui la suit dépend du résultat encore inconnu. À
chaque nouvelle page, en avant comme en arrière, le titre de sa première question
prend le focus et l'écran revient en haut sans animation
(NAV-Q221-PROGRESSIF-001) ; une page rouverte par un lien « Revoir… » donne le
focus à la question visée (ADR-0041). Le questionnaire sait où afficher la trace
de debug et quoi lui donner, pas à qui elle s'ouvre.

## apps/simulateur-eligibilite/front/socle/questionnaire/Stepper.tsx

Il compte des parties, jamais des pages. Sur une page de questions, son titre est
le `h1` et rien d'autre ne titre l'écran ; un résultat a le sien et le stepper
passe en `h2`.

## apps/simulateur-eligibilite/front/socle/questionnaire/advance-alone.hook.ts

Une page autonome avance d'elle-même 200 ms après la réponse, et le bouton
« Suivant » n'est alors pas affiché. Au retour sur une page déjà répondue, le
bouton revient, sinon « Précédent » renverrait aussitôt d'où l'on vient. Changer
la réponse relance l'avancement.

## apps/simulateur-eligibilite/front/socle/questionnaire/advance-alone.service.ts

La règle ne vaut que pour une page autonome : un seul choix unique, affiché seul.
Une page composée garde son bouton même complète — plusieurs blocs, une case, une
saisie, ou un sous-champ révélé par la réponse (REFERENTIEL/03 § 11.3.1). Une
question facultative le garde aussi, sinon la page partirait avant qu'on ait pu y
répondre ; de même une liste déroulante, qu'on parcourt au clavier en changeant de
valeur.

## apps/simulateur-eligibilite/front/socle/questionnaire/announce-a-panel.hook.ts

L'annonce est discrète (NAV-PANNEAUX-20261116) : le focus ne bouge pas et l'écran
ne défile pas. Une question qui change seulement de panneau ne s'annonce pas, ni
celles d'une page qu'on ouvre.

## apps/simulateur-eligibilite/front/socle/questionnaire/closing.types.ts

Le questionnaire sait où afficher la clôture et quand « Suivant » attend, pas ce
qu'elle est. Une page qui se clôt ainsi n'avance pas d'elle-même : son bouton
reste. Pendant que la suite se prépare, la page se fige : champs et « Précédent »
attendent, sous ce que la clôture en dit.

## apps/simulateur-eligibilite/front/socle/questionnaire/count-a-text.service.ts

Une erreur retient « Suivant » : le texte se raccourcit sur sa page. Qui affiche
le compteur dit comment il compte.

## apps/simulateur-eligibilite/front/socle/questionnaire/draft-an-answer.service.ts

Ouvrir une page copie ses réponses validées dans le brouillon, pour la rouvrir
telle qu'on l'a quittée. Un « Précédent » sans validation abandonne ce brouillon.
Une case seule sans réponse y part décochée : sans y toucher, on valide la page et
les questions qui la suivent se révèlent.

## apps/simulateur-eligibilite/front/socle/questionnaire/lay-out-an-address.service.ts

Le moteur dit quels champs se demandent, l'écran dit comment. Le format se rappelle
quand il est imposé : en France. Le code postal est court et la commune le suit sur
sa ligne.

## apps/simulateur-eligibilite/front/socle/questionnaire/opened-page.hook.ts

Une autre simulation, qu'un bouton ou l'adresse de la page l'ouvre, repart de ses
réponses validées et du brouillon qu'elle retrouve au retour d'une correction. Le
brouillon de la nouvelle page vaut dès ce rendu.

## apps/simulateur-eligibilite/front/socle/questionnaire/placement.hook.ts

`remember` garde le placement pour un retour sur la page : à appeler quand elle se
valide. « Précédent » l'abandonne, avec le brouillon.

## apps/simulateur-eligibilite/front/socle/questionnaire/placement.vo.ts

Une question à plusieurs places va sous celle devenue effective la première (sa
réponse est sélectionnée et sa condition tient) et y reste quand une autre le
devient ensuite. Celle-ci retirée, la question passe sous la suivante dans cet
ordre, sa réponse gardée. Sans aucune place effective sur la page, elle reste à
son rang : aucune réponse ne s'invente pour lui servir de parent (NAV-PANNEAUX-
20261116). Cet ordre est un état de l'écran, pas une réponse : il ne va ni dans la
simulation, ni dans la mesure d'audience. Une page validée le garde pour le retour,
le temps de la session ; sans lui, l'ordre suit la lecture de la page — on ne
reconstruit pas un faux historique.

## apps/simulateur-eligibilite/front/socle/questionnaire/position-in-the-address.service.ts

L'adresse ne porte que des rangs (`#/etape/<n>`, `#/etape/<n>?retour=<m>`), ni
page, ni réponse, ni donnée. La simulation dit lesquels elle accepte
(`Simulation.moveTo`) ; un hash sans position lisible n'en dit aucune (ADR-0041).

## apps/simulateur-eligibilite/front/socle/questionnaire/questionnaire.hook.ts

La simulation sait valider une page, avancer, reculer et rouvrir une réponse à
revoir ; l'écran n'y ajoute que le brouillon, l'avancement automatique, le focus
et la mesure d'audience. Une page autonome avance d'elle-même, sauf pendant une
correction et sauf si elle clôt le questionnaire. Un questionnaire qui a déjà des
réponses reprend : son début n'est pas réémis. Valider garde l'ordre des sélections
pour qu'un retour rouvre les panneaux à la même place ; toute saisie relance
l'avancement, même au retour sur une page déjà répondue. Une correction n'est pas
une étape de plus : la mesure d'audience n'en compte que la fin du questionnaire,
si elle y mène. Une saisie vide les questions de la page qui en dépendent et
celles qu'elle ne pose plus. Une incohérence se dit au clic et la page reste avec
ses saisies ; le bouton déjà désactivé est couvert pour une soumission au clavier.
Reculer ne valide rien : le brouillon de la page quittée est abandonné.

## apps/simulateur-eligibilite/front/socle/questionnaire/return-the-focus.hook.ts

Un champ qui change seulement de panneau garde le focus à sa nouvelle place. Un
champ retiré le rend à la réponse qui ouvrait son panneau, si elle est encore là ;
sans ça, le focus tomberait sur la page entière et le clavier repartirait du début.
Rien ne bouge quand un panneau apparaît. La réponse qui ouvre un panneau est le
premier champ qui le précède ; l'aide d'une option, entre les deux, n'a pas de
champ.

## apps/simulateur-eligibilite/front/socle/questionnaire/revisit-an-answer.service.ts

La simulation dit quelles réponses se rouvrent : une question validée, sur une
page d'avant, avant le verrou ; les autres ne s'affichent pas. Chaque lien est une
vraie adresse, la position que la correction ouvre (ADR-0041).

## apps/simulateur-eligibilite/front/socle/questionnaire/scroll-to-the-top.service.ts

L'app tourne dans une iframe du CMS. Remonter le document entier fait aussi
défiler la page hôte sous Chrome et Firefox, pas sous Safari : WebKit ne fait pas
défiler une page d'une autre origine. L'app demande donc aussi à la page hôte, par
`postMessage`, de remonter au haut de l'iframe (script `cms.js`) ; sous Chrome et
Firefox la page hôte est déjà au haut quand le message arrive et ne bouge plus. Le
message ne porte aucune donnée et part vers toute origine ; hors iframe rien ne
part.

## apps/simulateur-eligibilite/front/socle/questionnaire/word-a-problem.service.ts

Le moteur dit ce qu'il constate, l'écran écrit la phrase ; les phrases de
l'éditeur lui viennent toutes faites. Une date ISO (`2026-10-12T08:30`) se lit
« 12/10/2026 à 08:30 ».

## apps/simulateur-eligibilite/front/socle/rattachement/RattachementForm.tsx

Chaque réponse dévoile le champ suivant, et le simulateur s'ouvre dès que le choix
suffit : un service de la liste ou une structure. Une saisie libre garde un bouton,
car on ne sait pas quand elle est finie. Le formulaire remonte la saisie et ne
range rien lui-même, c'est `RattachementScreen`. Le temps que la validation
aboutisse, le bouton dit que le simulateur s'ouvre et ne se clique plus. Si le
référentiel ne répond pas, il le dit et laisse entrer sans rattachement (voir
`docs/knowledge/domain/rattachement.md`). Choisir dans la liste peut ouvrir le
simulateur sans aide qui l'annonce (RGAA 7.4) : le porteur l'a retirée.

## apps/simulateur-eligibilite/front/socle/rattachement/RattachementScreen.tsx

À la validation, il tire de la saisie les ids du référentiel, en attendant que le
référentiel enregistre une saisie libre. Il les range en session pour Matomo et le
journal, puis prévient `App`.

## apps/simulateur-eligibilite/front/socle/rattachement/choix.service.ts

Une seule liste sert trois sortes de choix : les établissements, un trait de
séparation (une option qu'on ne peut pas choisir), « Autre établissement », puis
les structures. Ce fichier encode ces choix en valeurs d'option, et les décode.

## apps/simulateur-eligibilite/front/socle/rattachement/listes.hook.ts

Un échec de l'une des listes marque le référentiel indisponible. L'établissement
fourre-tout est celui que porte le rattachement d'une structure. « Autre » (service
non listé) est reconnu à son libellé. La liste des services se vide d'abord, pour
ne pas montrer ceux de l'établissement précédent pendant l'appel réseau. Tri
alphabétique français, sans tenir compte de la casse ni des accents, « Autre » en
fin de liste.

## apps/simulateur-eligibilite/front/socle/rattachement/rattachement-session.service.ts

Le rattachement vit en mémoire seulement, pas dans `localStorage` : uniquement les
ids du référentiel, sans aucun nom (ADR-0006).

## apps/simulateur-eligibilite/front/socle/rattachement/referentiel.adapter.ts

L'enregistrement d'une saisie libre retient l'entrée dans le simulateur : il
n'attend pas plus que son délai (un Grist qui répond met moins d'une seconde).
Passé ce délai, le prescripteur entre sans les ids et le serveur finit d'écrire
pour la visite suivante.

## apps/simulateur-eligibilite/front/socle/rattachement/register-the-rattachement.usecase.ts

Une saisie libre attend que le référentiel la crée, pour partir avec ses ids dès
cette visite. S'il ne répond pas, le prescripteur entre quand même, sans ces ids
(voir `docs/knowledge/domain/rattachement.md`).

## apps/simulateur-eligibilite/front/socle/rattachement/saisie-rattachement.hook.ts

Sans référentiel, la saisie est vide mais valide : le prescripteur entre quand
même et son parcours part sans établissement ni service. Un établissement du
référentiel donne son service, puis le nom du vrai service sous « Autre » ; une
structure est un service du fourre-tout, qui suffit, et son « Autre » n'est pas
une saisie libre. Un établissement absent de la liste donne son nom et celui du
service, sans id. Changer un champ efface ce qui en dépend : tout le reste quand
le premier choix change, `serviceLibre` quand le service change.

## apps/simulateur-eligibilite/front/socle/rattachement/structures.service.ts

Le fourre-tout est reconnu par son `Id2` Grist, ou par son libellé au cas où
l'`Id2` changerait. Ses services ne s'affichent pas tous : les saisies des
prescripteurs y arrivent aussi. Seules les structures attendues s'affichent,
reconnues à leur libellé, dans l'ordre du porteur ; une structure absente du
référentiel ne s'affiche pas.

## apps/simulateur-eligibilite/front/socle/seeds/Seeds.tsx

Le contenu de l'écran rejoue chaque seed dans la préconisation et signale les
écarts. Il range les seeds en deux sections : celles qui ouvrent un résultat et
celles qui s'arrêtent dans le questionnaire ; l'écran où mènent les réponses est
déduit par le parcours, la seed ne le dit pas.

## apps/simulateur-eligibilite/front/socle/seeds/SeedsScreen.tsx

Ce fichier est le seul du module dans le bundle initial : il ne doit importer ni
le catalogue ni le tableau (`tooling/verifier-bundle.ts` le vérifie). Le tableau
reste hors du bundle initial et n'est atteint que par le service.

## apps/simulateur-eligibilite/front/socle/seeds/SeedsTable.tsx

Le titre de section est la légende du tableau : le DSFR la rend visible
(`.fr-table caption`) et annulerait un `fr-sr-only`. Une cible indéfinie se dit
explicitement : ce n'est pas une valeur et pas une décision.

## apps/simulateur-eligibilite/front/socle/server-api/server-api.client.ts

Le client vise la même origine, sous `/api`, en JSON. Une réponse en erreur lève
une `ServerApiError` qui garde son statut : l'appelant décide s'il réessaie.
`keepalive` fait survivre l'envoi à la fermeture de l'onglet ; `timeout` (en ms)
abandonne l'appel.

## apps/simulateur-eligibilite/front/socle/simulateur/DocumentWait.tsx

Sans préparation, la région d'état reste posée, vide.

## apps/simulateur-eligibilite/front/socle/simulateur/Simulateur.tsx

La simulation dit l'étape, chaque écran affiche la sienne et donne la simulation
que ses boutons ouvrent. Depuis le premier résultat, « Précédent » rouvre le
questionnaire ; l'action principale verrouille la préconisation, et le second
questionnaire ne repose aucune question d'avant. Le résultat du cerfa ne s'ouvre
qu'avec son PDF prêt : la dernière page du complément le prépare et attend ; tant
qu'il se génère, ou après un échec, la simulation reste au complément. Des
réponses de seed qui mènent au cerfa s'ouvrent de même sur cette page, qui prépare
leur document. Le stepper annonce une partie de plus que celles-ci tant que rien
n'est décidé, car le cerfa reste possible.

## apps/simulateur-eligibilite/front/socle/simulateur/ald-pathway.service.ts

Le modèle dit quel parcours compte et lequel finit à la caisse ; le socle compte
les pages et les questions hors sous-champs. Une page pose au moins une question :
trop de pages, c'est aussi trop de questions, et le verdict garde le dépassement
le plus large.

## apps/simulateur-eligibilite/front/socle/simulateur/document-preparation.hook.ts

Le PDF se génère pendant que la page attend, et le résultat du cerfa ne s'ouvre
qu'avec lui. Une génération ratée laisse la page et ses saisies et se retente sans
rien revalider ; le journal reçoit chaque génération ratée. Une préconisation sans
cerfa n'a rien à préparer : son résultat s'ouvre aussitôt. Une préparation quittée
ou remplacée ne mène plus nulle part : seule la dernière génération lancée compte.

## apps/simulateur-eligibilite/front/socle/simulateur/follow-the-address.hook.ts

Chaque nouvelle position s'inscrit dans l'historique, pour que le bouton Retour y
revienne. Une adresse rouverte passe par la simulation, qui l'accepte ou la
refuse ; refusée, l'adresse revient à la position courante. Au montage, l'adresse
prend la position de départ : après un rechargement les réponses sont perdues et
l'on recommence. Rien ne part vers la page parente ni vers la mesure d'audience :
Matomo ne compte qu'une page vue, au démarrage du traceur. Un navigateur peut
émettre `popstate` et `hashchange` pour un même geste : une adresse déjà suivie ne
change rien (ADR-0041).

## apps/simulateur-eligibilite/front/socle/simulateur/screens/CerfaFrame.tsx

Le stepper titre la page du titre du document, c'est son `h1`. Le second résultat
est la dernière partie, que rien ne suit. « Préparation terminée. » ne se dit
qu'avec un document prêt.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/CerfaScreen.tsx

L'ordre de la page vient de C03 du contrat d'intégration : le stepper titré du
document ; le texte une fois le document prêt, l'état de sa génération d'ici là ;
« Précédent », « Faire une nouvelle simulation » et l'avis à droite une fois le
document prêt (V02) ; « Imprimer » et « Télécharger » ; l'aperçu. Le stepper ne dit
« Préparation terminée. » que prêt, pas pendant la génération, ni après un échec,
ni tant qu'un texte se réécrit ; d'ici là il prend le titre d'attente du modèle.
Un texte strict qui ne tient pas se réécrit au-dessus des actions : le texte
validé remplace celui du modèle et chaque validation remonte le document,
régénéré ; le focus va au titre de la page. Un texte relu en fin de complément
arrive validé avec son document déjà généré, et la page s'ouvre sur son PDF prêt ;
elle ne génère plus elle-même que le document d'un texte qu'elle a fait réécrire.
« Précédent » revient au second questionnaire, jamais avant le verrou ; la
préconisation affichée est celle que le verrou a figée, datée du jour où le
complément a été validé.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/ComplementScreen.tsx

La mesure d'audience ne compte pas le second questionnaire : seul le journal le
suit. Sa dernière page se clôt sur les textes du cerfa à relire, puis sur le
document qui se prépare ; la valider ne mène au cerfa qu'une fois son PDF prêt. Une
préparation ne vaut que pour les saisies qui l'ont lancée : dès qu'elles changent,
son échec ne se dit plus et « Suivant » en lance une autre. Deux simulations
donnent le même document si elles ont les mêmes réponses et les mêmes textes
validés : le jour du cerfa ne compte pas. Un texte qu'un texte qui déborde retient
« Suivant » garde ce nom sur la dernière page. Ce que le prescripteur a saisi
devient son texte validé, même vide ; un texte qu'il n'a pas touché reste composé.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/FeedbackLink.tsx

L'invitation à donner son avis (COR-13 de la v10.1.3) ouvre l'adresse exacte, sans
rien y ajouter, dans un nouvel onglet annoncé aux lecteurs d'écran. Rien ne
l'ouvre seul ; il ne s'imprime pas ; c'est un bouton de la barre d'actions (V02).
Quand il apparaît :

| Intention | Le résultat se complète | R2 | R3 |
|---|---|---|---|
| vérifier | non | oui | sans objet |
| vérifier | oui | oui | oui, une fois le document prêt |
| prescrire | non | oui | sans objet |
| prescrire | oui | non | oui, une fois le document prêt |

Sans intention connue, aucun lien : on ne la suppose pas.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/ResultatScreen.tsx

Le socle compose la page : le stepper et ce qui suit, puis les boutons. Sans
feuille, ils sont sous le corps, séparés d'un trait ; avec une feuille, ils
passent au-dessus d'elle, et seule la feuille s'imprime. Les boutons secondaires
sont à gauche, l'avis et la complétion à droite (V02). Le titre d'un résultat avec
feuille et complétion est vert, celui d'un refus rouge foncé, les autres noirs. Le
verrou ne s'annonce pas à l'écran : l'interface nomme l'action et le « Précédent »
de cette page dit ce qui reste ouvert. Sans action qui verrouille, rien ne suit le
résultat : le stepper s'arrête sur lui. Un modèle peut donner un libellé de
verrou sans avoir encore de partie à ouvrir : le verrou ne mène pas à un écran
vide. La complétion n'est offerte qu'une fois le résultat chargé ; un résultat qui
ne peut rien compléter (`terminal`) la retire, quoi que dise le libellé.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/bound-cerfa.service.ts

Le document est celui que le métier choisit (`core.cerfa`), et l'écran fournit
l'endroit de chaque entrée pour la même clé (`cerfa.places`). Le compilateur
interdit à un modèle typé de mentir ; le socle, lui, ne lit aucune clé, et un
modèle effacé peut mentir.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/first-result.hook.ts

Le premier résultat est lu dans un état plutôt que par `use()` : une suspension
née dans un `act` synchrone, celui d'un clic sous les tests, ne reprend jamais.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/first-result.service.ts

La promesse d'un résultat qui charge se garde par modèle puis par réponses, hors
de React : chaque rendu de la page relancerait le chargement.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/SheetViewer.tsx

Les logos du Ministère et de l'Assurance Maladie sont en tête et ne changent pas
avec le modèle. À l'impression, la feuille passe en papier et sort seule, sur une
ou deux A4 selon sa mesure ; le PDF a les mêmes pages. Le pied de la feuille la
clôt ; les gabarits de l'éditeur en font foi.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/download-the-sheet.hook.ts

Le PDF se prépare au clic, sur la feuille telle qu'elle est affichée, comme le
bouton de l'éditeur : pendant ce temps l'action attend. Un PDF arrivé après qu'on a
quitté la feuille ne sort pas. Un échec se dit ; un nouveau clic réessaie. Une
préparation ne rejette jamais : son échec est un état de l'écran.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/make-the-sheet-pdf.usecase.ts

Ce fichier garde la règle de la feuille : l'ordre des opérations et la coupe en
pages ; le PDF exécute et ne décide de rien. La feuille se mesure comme pour
l'impression, sa copie en papier est photographiée à la mise en page retenue, puis
coupée là où l'impression coupe les pages. Une feuille sans hauteur donnerait un
PDF blanc : c'est un échec.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/measure-on-paper.service.ts

La mesure se fait sur la mise en page d'impression, pas sur l'aspect d'écran. Une
copie de la feuille passe en papier (`data-paper`) hors de l'écran, à la largeur
utile d'une A4 ; ses hauteurs donnent la pagination, la feuille affichée ne bouge
pas. Le bouton « Imprimer » attend d'abord les polices et les dessins ;
`beforeprint` ne peut rien attendre et mesure tout de suite. Le PDF pose la même
copie, à la mise en page retenue, et la photographie. Les CSS fixent le millimètre
à 96 / 25,4 pixels quel que soit l'écran. Un dessin qui ne se décode pas n'arrête
pas l'impression. La copie passe `null` comme mise en page et lit la feuille sans
rien forcer ; elle est dans un hôte hors de l'écran, à 190 mm de large, hors de la
visionneuse, pour que ce que l'écran étroit change à la feuille ne s'y applique
pas. L'hôte reste visible (caché aux lecteurs d'écran et inerte) pour que la photo
du PDF voie la copie.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/assemble-the-pdf.service.ts

Une A4 par page, l'image posée aux marges des gabarits, comme à l'impression :
9 mm en haut et en bas, 10 mm sur les côtés (`@page` de
`sheet-viewer-print.css`). `pdf-lib` se charge avec cette pièce, à la demande.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/paper-pdf.adapter.ts

Ce fichier est le point d'entrée du module : il répond au port et charge ses
pièces à la demande. Rien hors du module n'importe `modern-screenshot` ou
`pdf-lib` ni une pièce, et le chunk d'entrée n'en porte rien
(`tooling/verifier-bundle.ts`).

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/paper-pdf/photograph-a-page.service.ts

C'est la seule pièce qui importe `modern-screenshot`, chargée à la demande : la
remplacer ne touche qu'elle. Trois pixels d'image par pixel CSS font près de
290 points par pouce, de quoi garder le texte net à l'impression du PDF.
`modern-screenshot` fige la hauteur de chaque élément qu'il copie : une marge
basse qui traversait son parent, fusionnée avec la sienne, reste alors dedans et
tout ce qui suit remonte d'autant, si bien que la photo ne tombe plus sur les
coupes mesurées (les marges des cartes décalaient la seconde page de 5 mm). On
laisse donc sans hauteur les parents sans bordure ni marge intérieure en bas, qui
ne contiennent pas leurs marges ; les copies arrivent des feuilles vers la racine,
un parent qui laisse passer la marge la transmet au sien.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/print-layout.types.ts

Tout est en millimètres. `one-page` ne force rien ; `two-pages` ouvre la seconde
page au bloc de suivi et fait prendre `illustrationZone` millimètres à la zone des
dessins ; `flowing` suit les cartes sans saut quand le bloc de suivi est plus haut
qu'une page, et se coupe. Au-delà de deux pages la feuille est en anomalie :
`pages` le dit, rien ne le corrige.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/print-the-sheet.hook.ts

Au clic sur « Imprimer », la mesure attend les polices et les dessins, la feuille
prend la mise en page décidée, puis le dialogue s'ouvre. Une impression lancée par
le navigateur (Ctrl+P, son menu) passe par `beforeprint`, qui mesure tout de
suite : le clic a déjà posé sa mesure et `beforeprint` ne la reprend pas. La
feuille quitte le papier à `afterprint`. Une feuille partie pendant l'attente ne
s'imprime pas.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-pagination.service.ts

Des fonctions pures, en millimètres : l'impression lit la mise en page, le PDF en
tire ses pages. La hauteur utile d'une A4 aux marges des gabarits vaut
297 − 2 × 9 mm, moins un demi-millimètre de réserve contre les arrondis, comme le
composant de l'éditeur (§ 9.2). Sur deux pages, la zone des dessins grandit de
toute la place libre, mais pas au-delà de la hauteur où le plus étroit des dessins
touche les bords : passé ce point, à 90 % de la largeur comme de la hauteur (§ 8),
aucun dessin ne grandirait plus ; elle ne rapetisse jamais et se tient au dixième
de millimètre en dessous. Ce qui reste plus haut qu'une page se coupe en tranches
d'une page utile, comme une feuille en anomalie. La feuille porte pour l'imprimer
`data-paper`, `data-print-layout` pour les sauts, et une variable pour la hauteur
des zones de dessin.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-pdf.port.ts

Le seul type qui traverse le port est `HTMLCanvasElement` : c'est le navigateur,
pas une bibliothèque. Le PDF est une image, son texte ne se sélectionne pas.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-pdf.types.ts

Une page de la feuille est photographiée : sa JPEG et sa hauteur en millimètres.

## apps/simulateur-eligibilite/front/socle/theme/apply-theme.service.ts

`data-fr-scheme` dit le choix, que le DSFR suit et traduit en `data-fr-theme`,
l'attribut que les styles lisent. On pose aussi ce dernier : avant que le DSFR
démarre, il n'y aurait personne pour le faire, et c'est ce que fait `useIsDark` de
react-dsfr.

## apps/simulateur-eligibilite/front/socle/theme/host-theme.service.ts

L'app tourne dans une iframe du CMS, qui propose le clair, le sombre ou le système.
L'iframe ne lit pas ce choix : le CMS le transmet par `postMessage`, à la demande
puis à chaque changement (script `cms.js`). Hors iframe, ou sans réponse, le
simulateur reste clair : un cadre sombre au milieu d'une page claire est pire
qu'un cadre clair partout. Seule la page parente est écoutée et son origine n'est
pas vérifiée : le message ne porte aucune donnée, il change nos propres couleurs.

## apps/simulateur-eligibilite/front/socle/ui/AddressField.tsx

`fr-fieldset--error` rougit tous les champs : il ne sert qu'à un message de
groupe. Une erreur de champ n'a que son champ et passe devant ; tant qu'il y en a,
l'appelant ne donne pas de message de groupe. Les classes du DSFR donnent au champ
court sa largeur, et à celui qui le suit sur sa ligne le reste ; sur un écran
étroit il repasse dessous.

## apps/simulateur-eligibilite/front/socle/ui/CheckboxField.tsx

Une option peut être exclusive : la cocher décoche tout le reste, cocher une autre
décoche l'exclusive, et deux options peuvent s'exclure l'une l'autre. L'option
exclusive est rendue en dernier. Les erreurs passent devant l'explication : ce sont
elles qui retiennent la page.

## apps/simulateur-eligibilite/front/socle/ui/ChoiceFieldset.tsx

Ce groupe est écrit ici et non avec le composant du DSFR : celui-ci range tout le
contenu d'une option dans son libellé, or l'aide d'une option se rend juste sous
elle et un bouton n'a pas sa place dans un libellé. L'aide est sœur de l'option et
non son enfant, parce que le DSFR espace les options d'après leur rang dans le
groupe.

## apps/simulateur-eligibilite/front/socle/ui/ConditionalPanel.tsx

Le panneau est hors du libellé et de la zone cliquable de l'option : il dit quelle
réponse l'a ouvert et où la liste reprend. Fermé, il n'existe pas — ni fond, ni
marge — et ses champs sortent de l'ordre de tabulation.

## apps/simulateur-eligibilite/front/socle/ui/Container.tsx

Un seul par écran, jamais imbriqué. Les écrans de saisie tiennent sur une colonne
étroite ; les tableaux et les résultats prennent toute la largeur. L'écran
d'entrée se colle au haut de l'iframe du CMS. Il prend la hauteur restante quand
l'écran est plus haut que le contenu, sans effet hors d'un conteneur flex : le
pied de page se pose ainsi en bas de la fenêtre.

## apps/simulateur-eligibilite/front/socle/ui/DateField.tsx

Le navigateur garde pour lui une date qui n'existe pas (le 31/02) ou incomplète :
sa valeur est vide, seul `badInput` la signale ; on le dit en quittant le champ et
on le lève dès que la saisie redevient lisible. On emploie `datetime-local` et non
`datetime` : les navigateurs ne rendent que le premier, et il donne une heure
locale. Seule la saisie se limite, le libellé garde toute la largeur.

## apps/simulateur-eligibilite/front/socle/ui/Disclosure.tsx

C'est le `<details>` du navigateur : il se plie au clavier sans script, et le
lecteur d'écran dit s'il est ouvert. Les gabarits de l'éditeur en font foi.

## apps/simulateur-eligibilite/front/socle/ui/ErrorLines.tsx

Le message d'erreur du DSFR est une boîte flexible : l'icône, puis le texte. Les
lignes vont donc dans une seule boîte, sinon elles se rangent en colonnes à côté
de l'icône.

## apps/simulateur-eligibilite/front/socle/ui/IllustratedCards.tsx

Le dessin est décoratif. Tant qu'il se charge, il est masqué et sa zone dit
« En cours de chargement », en statut que le lecteur d'écran annonce ; un dessin
qui ne se charge pas laisse sa zone vide. Dans les trois cas la zone garde sa
hauteur : la carte ne bouge pas. La clé du `src` remonte le dessin quand il change,
pour qu'un événement tardif de l'ancien ne touche pas le nouveau.

## apps/simulateur-eligibilite/front/socle/ui/LoneCheckbox.tsx

Elle se range comme une option d'un groupe, en carte bordée : le conteneur reprend
les classes du groupe du DSFR sans en être un, car une case seule n'a pas de
légende et son nom lui vient de son propre libellé.

## apps/simulateur-eligibilite/front/socle/ui/NumberField.tsx

Un champ vidé rend `undefined`, pas zéro : c'est une absence. L'unité se pose à
droite de la saisie, centrée sur sa hauteur, à 8 px d'elle. Sans `step`, le
navigateur signalerait lui-même toute décimale dans ses mots à lui : le message
vient de la question, pas du navigateur. Seule la saisie se borne.

## apps/simulateur-eligibilite/front/socle/ui/NumberedCards.tsx

Le compteur remplace la puce : le numéro vient de la liste ordonnée, au-dessus de
chaque carte. Le DSFR numérote une liste ordonnée par son `::marker`, d'où le
traitement propre.

## apps/simulateur-eligibilite/front/socle/ui/NumberedSteps.tsx

Le lecteur d'écran lit le numéro dans le titre (« 1. … »), pas la pastille. Les
gabarits de l'éditeur en font foi.

## apps/simulateur-eligibilite/front/socle/ui/Panel.tsx

Les couleurs suivent les gabarits de l'éditeur : le gris à filet bleu range des
éléments séparés d'un trait ; le bleu pâle porte ce que le prescripteur transmet ;
sur une feuille, le blanc range un texte dans le bloc de suivi ; en texte bleu, le
blanc encadré de bleu porte un rappel ; le blanc bordé de bleu à filet gauche met
un conseil en avant ; le gris à filet vert porte une information générale, sans
titre. Sans titre, l'encadré est un aparté que son `label` nomme.

## apps/simulateur-eligibilite/front/socle/ui/PossibleAnswerHelp.tsx

Le lien déplie la liste juste sous l'option ; il s'ouvre au clavier, et l'ouvrir
ne répond à rien.

## apps/simulateur-eligibilite/front/socle/ui/Reminder.tsx

Un rappel n'est pas un champ : il n'a rien à cocher ni à saisir. Une phrase se rend
en mise en exergue du DSFR ; des valeurs avec leur intitulé se rendent en liste de
définitions, dans un encadré discret pour ne pas le confondre avec un champ. Les
propriétés s'écrivent en long, pour qu'une variable CSS absente n'invalide que sa
ligne.

## apps/simulateur-eligibilite/front/socle/ui/SelectField.tsx

Une option `disabled` ne se choisit pas : elle sert de trait ou d'intitulé. La
première option tient lieu d'invite : on ne peut pas la choisir, et elle disparaît
de la liste ouverte.

## apps/simulateur-eligibilite/front/socle/ui/SheetFollowUp.tsx

À l'impression, le bloc ouvre la seconde A4 quand la feuille n'en tient pas une, et
ne se coupe que s'il est plus haut qu'une page. Les gabarits de l'éditeur en font
foi.

## apps/simulateur-eligibilite/front/socle/ui/TextAreaField.tsx

« Entrée » va à la ligne sans valider la page. Le compteur se lit sous le champ, en
information, ou en rouge sous ses erreurs.

## apps/simulateur-eligibilite/front/socle/app/dsfr-overrides.css

Ces surcharges ne servent que lorsqu'aucune prop ne suffit. Les boutons radio
« riches » perdent leur picto : le DSFR réserve 5.5rem de hauteur au picto, ce qui
ne convient pas ici. À la dernière étape, la ligne de détail du stepper est masquée
par le DSFR ; on la rétablit.

## apps/simulateur-eligibilite/front/socle/app/simulateur-screen.css

À l'écran l'écran fait au moins la hauteur de la fenêtre ; à l'impression non, pour
ne pas laisser de page blanche derrière la feuille.

## apps/simulateur-eligibilite/front/socle/questionnaire/question-field.css

L'espace sous une question se règle par deux classes, selon que la règle s'applique
à la question ou au champ.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/feedback-link.css

`a.` passe devant le soulignement et le fond que le DSFR donne aux liens. Le DSFR
ajoute l'icône des liens externes ; le libellé suffit, on la retire. Les valeurs
suivent V01 et le § 5.1 du contrat d'intégration.

## apps/simulateur-eligibilite/front/socle/simulateur/screens/resultat-screen.css

Sous le corps, un trait sépare les boutons. Sur une rangée, l'avis et la
complétion se poussent à droite. `h1` rend ce sélecteur nécessaire pour le titre
vert d'un résultat avec feuille et complétion. Le titre d'un refus est rouge
foncé, plus sombre que le rouge d'erreur du DSFR.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-numbered-steps.css

Les étapes à pastille sont remises à l'échelle de la feuille.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-paper.css

La mise en page d'impression est posée par un attribut (`data-paper`), pas par la
feuille affichée. Sur deux pages, la zone des dessins prend la place que la
première laisse libre. Une feuille d'une page s'étend à la hauteur utile de l'A4,
et son pied se pose en bas.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-viewer-narrow.css

Entre l'écran étroit et 900 px, l'A4 ne tient plus dans le cadre gris : elle est
remise à l'échelle plutôt que coupée.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-viewer-print.css

À l'impression, la feuille sort seule, sans la visionneuse ni le reste de la page.
Le pied d'une page unique se pose dans les marges de la feuille. Les sauts sont
ceux que la pagination mesurée a retenus. La seconde page n'a pas la marge
intérieure de la feuille : le bloc de suivi y prend toute la largeur. `!important`
y est nécessaire parce que le cadre de l'écran pose ses marges en style en ligne, et
parce que `display: flex` l'emporte sur `fr-no-print`.

## apps/simulateur-eligibilite/front/socle/simulateur/sheet/sheet-viewer.css

La feuille est du papier : sa largeur et ses marges sont celles d'une A4. Les
boutons restent côte à côte s'ils tiennent et s'empilent sinon. L'inversion du
survol est immédiate, sans la teinte du DSFR. Le PDF qui se prépare garde un bouton
blanc sous un curseur d'attente. Les logos et leur espace restent fixes quelle que
soit la longueur. Les cartes illustrées, les encadrés et le pied sont remis à
l'échelle de la feuille ; le pied vient après le dernier bloc, centré, petit et
gris.

## apps/simulateur-eligibilite/front/socle/ui/checkbox-card.css

Une case à cocher en carte reprend le bouton radio « riche » du DSFR. La case,
invisible, est centrée verticalement à gauche ; toute la surface de la carte la
coche ; le focus entoure la carte et plus la case.

## apps/simulateur-eligibilite/front/socle/ui/choice-fieldset.css

L'espace sous un groupe de cases ou de boutons radio se règle au niveau du groupe,
pas de chaque option.

## apps/simulateur-eligibilite/front/socle/ui/conditional-panel.css

Le panneau suit le § du contrat d'intégration. Sous une liste déroulante il ne
s'aligne sur aucun libellé ; l'option qui l'ouvre ne garde pas sa marge du dessous ;
sa question est en 18 px à 8 px de son premier choix (le DSFR impose la taille en
`!important`). Les espaces internes sont de 8 px entre deux choix, 8 px entre deux
champs, rien sous le dernier ni sous sa question ; le libellé d'un champ seul garde
les 8 px que le DSFR met sous lui.

## apps/simulateur-eligibilite/front/socle/ui/disclosure.css

Le résumé est en bleu, gras, avec l'icône du DSFR ; le contenu s'ouvre dessous.

## apps/simulateur-eligibilite/front/socle/ui/illustrated-cards.css

La zone du dessin a une hauteur fixe pour que la carte ne bouge pas. Elle reste
blanche dans les deux thèmes, car un dessin peut avoir un fond blanc opaque ; le
statut de chargement s'écrit en gris sur cette zone blanche, dans les deux thèmes.

## apps/simulateur-eligibilite/front/socle/ui/numbered-cards.css

Le compteur remplace la puce ; le DSFR numérotant une liste ordonnée par son
`::marker`, le numéro est déplacé au-dessus de chaque carte.

## apps/simulateur-eligibilite/front/socle/ui/numbered-steps.css

La pastille est le bleu France du DSFR ; le numéro reste dans le titre pour les
lecteurs d'écran.

## apps/simulateur-eligibilite/front/socle/ui/panel.css

Les couleurs sont des jetons du DSFR. L'échelle de `fr-h5` est reprise parce que le
DSFR force sa taille : la feuille ne pourrait pas la réduire autrement.

## apps/simulateur-eligibilite/front/socle/ui/sheet-follow-up.css

Le premier titre du bloc de suivi est son entrée. Le bloc se détache de l'encadré
qui le précède (celui d'un refus). Il ne se coupe pas, sauf s'il est plus haut
qu'une page : c'est la pagination qui décide.
