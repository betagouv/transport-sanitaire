# Décisions de code — tests du socle et navigateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/tests/architecture.test.ts`

- Le pourquoi d'une règle va dans le second argument d'`expect`, jamais dans un
  commentaire : un commentaire ne s'affiche pas quand le test rougit, et c'est le
  moment où on en a besoin.
- Les limites de taille de ce fichier font foi en lignes réelles. Biome connaît les
  mêmes limites mais compte des lignes logiques (un bloc JSX ou une chaîne
  multiligne valent une ligne) ; il reste utile dans l'éditeur.
- Un modèle peut importer du socle ses deux points d'entrée, l'écran et le métier,
  et le moteur de décision sans passer par un index. Passer par un point d'entrée
  amènerait publicodes dans le chunk d'entrée.

## `apps/simulateur-eligibilite/tests/clean-architecture.test.ts`

- Exemption au sens des dépendances : le domaine du journal peut lire un type du
  métier par un `import type` d'un `.types.ts` de `core/`. Il traduit une intention
  du modèle dans les mots du journal, et le type du métier fait casser la
  traduction à la compilation quand le modèle ajoute une valeur. Un import de
  valeur reste refusé, comme tout autre fichier de `core/`.
- Exemption aux paquets : le domaine de `server/` peut importer un module `node:*`,
  qui est la bibliothèque standard de l'environnement et non une infrastructure
  qu'on remplacerait. Le risque accepté est qu'un `node:http` s'y glisse. `core/`,
  `front/` et `shared/` tournent aussi dans le navigateur, où un tel import
  casserait l'écran : ils restent sous la règle.
- Une validation (`.schema.ts`) importe zod et aucun autre paquet. Sans exemption,
  un `.schema.ts` hors de `core/` ne serait pas jugé du tout.
- Dans `front/`, un `.types.ts` peut faire un `import type` de `react`, parce que
  le contrat du modèle porte des composants React. Un import de valeur reste
  refusé, y compris `import { type X } from "react"` : sous
  `verbatimModuleSyntax` il laisse un import dans le code compilé. Un seul import
  de `react` qui n'est pas un `import type` fait refuser tous ceux du fichier.
- Un `index.ts` dit ce que son module promet et peut donc exporter un adaptateur.
  Un conteneur assemble les classes d'une racine, et les fichiers de racine nommés
  par QUAL-018 (`server.ts`, `app.ts`) font de même. Ils se reconnaissent à leur
  chemin : un `app.ts` au fond d'un dossier n'est pas une racine.
- Le moteur de décision, que le modèle importe sans passer par un index, amènerait
  publicodes dans le chunk d'entrée.

## `apps/simulateur-eligibilite/tests/fichiers-sans-role.ts`

- Cette liste est nominative : un nouveau fichier sans suffixe y est refusé, et un
  fichier listé n'exporte que des constantes. Chaque groupe y figure pour une
  raison : le besoin de Q0.1 est une lecture des réponses ; le moteur de décision
  du modèle instancie un adaptateur, ce qu'un service ne peut pas faire
  (ARCH-004), et le donne au service ; les lectures partagées par plusieurs faits,
  les constructeurs de questions et les lectures de réponses sont des instances du
  socle réglées sur les types du modèle ; les tables de cerfa et les seeds sont des
  tables de valeurs, pas des listes fermées ; l'avis, l'indicateur d'ALD et les
  codes du résultat sont ce que le modèle de l'éditeur déclare à l'écran ; la
  version et le commit du build sont deux valeurs.

## `apps/simulateur-eligibilite/tests/inspection-des-sources.ts`

- Les conditions sont inspectées sur le typage du compilateur, pas sur le texte :
  une lecture bâtie par `given…` n'annonce son type nulle part. Un nom de variable
  ne dit pas non plus si elle tient un fait.

## `apps/simulateur-eligibilite/tests/lecture-des-valeurs.test.ts`

- Ce que disent R2 et R3 d'un modèle est dans `core/models/<nom>/r2|r3/`, leur
  rendu dans `front/models/<nom>/r2|r3/`. Le modèle de démonstration range son
  rendu à plat (`r2.tsx`, `r3.tsx`), et son cerfa est
  `front/models/fake/bon-de-commande.ts`.

## `apps/simulateur-eligibilite/tests/miroir-des-sources.test.ts`

- Le modèle factice n'a pas de dossier de sources : c'est l'exception admise au
  miroir des dossiers de tests.

## `apps/simulateur-eligibilite/tests/modules-d-adaptateur.test.ts`

- Un même paquet peut être masqué par plusieurs modules — `pdf-lib` par le cerfa et
  par la fiche — et chacun a le droit de l'importer.

## `apps/simulateur-eligibilite/tests/modules-d-adaptateur.ts`

- Seuls les dossiers qui sont entièrement un module d'adaptateur sont déclarés ici.
  `server/grist`, `server/journal` et `server/postgres` portent aussi un adaptateur
  à côté de fichiers du domaine que d'autres importent : ils n'en sont pas un.

## `apps/simulateur-eligibilite/tests/pdf-reel-dans-les-tests.test.ts`

- Le vrai PDF du cerfa et celui de la feuille se chargent par `import()` pour ne
  pas peser sur les tests d'écran qui ne portent pas sur le PDF. Un test qui
  s'arrête avant la fin de ce chargement laisse un module à moitié chargé aux
  fichiers suivants du même worker (`isolate: false`), et la CI échoue au hasard
  (`EnvironmentTeardownError`). Les aides qui montent l'écran donnent donc un PDF
  factice ; seuls les fichiers listés dans ce test demandent le vrai, et un ajout
  s'y justifie parce que le test attend son PDF jusqu'au bout.

## `apps/simulateur-eligibilite/tests/recette-sans-version.test.ts`

- Ni un nom de fichier, ni un `describe`, ni un `it` ne portent la version du
  modèle : intégrer une version met les contenus et les attendus à jour sans rien
  renommer (voir le skill `implement-publicodes-version`). Les identifiants du
  livrable gardent leur numéro, parce que c'est leur nom chez l'éditeur.

## `apps/simulateur-eligibilite/tests/setup.ts`

- Le délai d'un `findBy` ou d'un `waitFor` est relevé au-dessus d'une seconde : un
  écran qui prépare un document peut dépasser ce délai sur une machine chargée.

## `apps/simulateur-eligibilite/tests/taille-du-code.test.ts`

- Ces contrôles détectent un dépassement, ils ne disent pas où couper. Les fichiers
  d'un même sujet qui dépassent quand même 300 lignes sont nommés un par un, avec
  leur plafond et la raison pour laquelle les couper serait artificiel.

## `apps/simulateur-eligibilite/navigateur/page-hote.ts`

- La page hôte tient la place de la page Sites Conformes : elle embarque le
  simulateur dans une iframe sans `sandbox` et charge le script du CMS tel qu'il
  est collé en production, à son origine près.
- Le pied de page porte la liste DSFR où le script ajoute son bouton, et le
  contenu au-dessus de l'iframe la place plus bas que le haut de la page.
- Le script est servi à part : son en-tête cite la balise `</script>`, qui
  fermerait un script écrit dans la page.

## `apps/simulateur-eligibilite/navigateur/simulateur.ts`

- Le simulateur est servi sur `127.0.0.1` et la page hôte sur `localhost` : le
  navigateur voit deux sites distincts, comme le simulateur et le CMS en
  production.

## `apps/simulateur-eligibilite/navigateur/simulateur-embarque.ts`

- Le build de production active la mesure d'audience. Pour qu'aucun appel ne parte
  vers la vraie instance, chaque appel est noté puis reçoit une réponse vide.
- Le DSFR dessine sa case par-dessus l'`input` : le clic du test est forcé pour
  tomber sur le libellé, comme celui d'un prescripteur.

## `apps/simulateur-eligibilite/tests/socle/analytics/boutons/parcours-des-boutons.ts`

- Les indicateurs ID01 à ID04 et K04 à K07 du tableau de bord de l'éditeur
  (`buttonActions`) comptent chaque exposition, celles qu'un clic de même contexte
  rattache, et les simulations qui en ont. Un clic sans exposition de même contexte
  est orphelin. Rien d'autre ne compte comme un clic.

## `apps/simulateur-eligibilite/tests/socle/analytics/document/document-version.test.ts`

- La version d'un document R3 (`d1`, `d2`…) vient de la révision courante, et un
  échec n'en ouvre aucune.

## `apps/simulateur-eligibilite/tests/socle/analytics/document/revision-du-document.test.ts`

- La révision du document (`dr1`, `dr2`…) change quand une page de P3 validée
  change les réponses, et `document_invalidated` annonce la nouvelle avec la
  révision du R2. La version du document (`d1`, `d2`…) change dès que le PDF
  change, même rendu autrement sous la même révision.

## `apps/simulateur-eligibilite/tests/socle/analytics/document/typographie-du-document.test.ts`

- Une mesure de taille par version, sous les identifiants fermés de son support,
  liée aux impressions par la version, et sans aucun texte.

## `apps/simulateur-eligibilite/tests/socle/analytics/envoi/envoi-au-journal.test.ts`

- La page de test passe sur l'origine du serveur, comme l'app servie par lui :
  happy-dom applique la règle de même origine à `fetch`.
- Une seule nouvelle tentative ferait attendre une minute : le test ne rejoue pas
  l'envoi refusé.

## `apps/simulateur-eligibilite/tests/socle/analytics/simulation/rattachement-du-parcours.test.ts`

- Les noms d'établissement et de service ne partent pas : le contrat ne connaît
  que des ids. Une saisie libre part avec les ids que le référentiel lui donne,
  jamais celui de l'entrée « Autre ».

## `apps/simulateur-eligibilite/tests/socle/app/footer.test.tsx`

- Le `@` du tag est encodé dans le lien de version, et le lien ouvre une nouvelle
  fenêtre : naviguer sur place dans l'iframe ferait perdre le simulateur.
- Le DSFR annonce la nouvelle fenêtre par le `title` du lien, lu comme
  description, d'où le titre complet porté par un lien déjà nommé par son texte.
- Le commit s'affiche en sept caractères hexadécimaux, ou avoue qu'on ne sait pas ;
  jamais vide.

## `apps/simulateur-eligibilite/tests/socle/cerfa/pdf-aplati.ts`

- Relire un PDF coûte : les mêmes octets ne se relisent qu'une fois, et rien ne
  modifie le document relu.
- `pdf-lib` écrit les textes des flux en hexadécimal, encodés en WinAnsi, qui ne
  diffère pas de Latin-1 pour les lettres accentuées.
- L'aplatissement de `pdf-lib` glisse une rotation entre le placement d'un objet et
  son dessin : la relecture en tient compte.

## `apps/simulateur-eligibilite/tests/socle/cerfa/pdf-factice.ts`

- Même raison que `pdf-reel-dans-les-tests.test.ts` : le PDF factice ne charge ni
  `pdf-lib` ni ne dessine rien, pour ne pas laisser un module à moitié chargé aux
  tests suivants du même worker. Seuls les tests du cerfa et ceux qui lisent le PDF
  de l'écran demandent le vrai.

## `apps/simulateur-eligibilite/tests/socle/cerfa/pdf-lib/fill-cerfa.test.ts`

- Le widget `nir` est élargi par `pdf-lib` de sa bordure (x = 19,5, de y = 329,5 à
  346,5) : le texte s'écrit à deux points du bord, et les attendus du test en
  découlent.

## `apps/simulateur-eligibilite/tests/socle/cerfa/typographie-du-cerfa.test.ts`

- La consigne tient sur une ligne : sur le second volet, son cadre est étroit.

## `apps/simulateur-eligibilite/tests/socle/decision-engine/publicodes.test.ts`

- Absent, un fait n'est pas envoyé aux règles, et ne vaut jamais « non ».

## `apps/simulateur-eligibilite/tests/socle/developer-tools/trace-debug.test.tsx`

- La trace s'ouvre en local quel que soit le service. Sur un build de production,
  elle ne s'ouvre que pour la structure « Assurance Maladie », sans les autres
  outils.

## `apps/simulateur-eligibilite/tests/socle/fixtures/modele-factice/index.ts`

- Le gabarit du bon de commande est fabriqué : le test relit ce qu'il dessine sans
  servir d'asset.

## `apps/simulateur-eligibilite/tests/socle/fixtures/modele-factice/preconisation.ts`

- Ce que les faits lisent, `given`, ne vient pas de `questionnaire.ts`, qui lit ce
  fichier : l'importer boucherait le cycle.

## `apps/simulateur-eligibilite/tests/socle/journal/collecte-du-rattachement.test.ts`

- La collecte vérifie l'établissement et le service de chaque événement contre le
  référentiel (ANA22-01) : un id inconnu, ou un service hors de son établissement,
  va en quarantaine et ne compte pas comme un événement valide. Un événement gardé
  porte les noms que le référentiel donne à son établissement et à son service.

## `apps/simulateur-eligibilite/tests/socle/journal/couverture.test.ts`

- Chaque heure, le serveur écrit un signe de vie dans le journal. Une heure sans
  signe de vie ressort « indisponible », jamais « zéro ».

## `apps/simulateur-eligibilite/tests/socle/journal/journal-non-configure.test.ts`

- Sans `SCALINGO_POSTGRESQL_URL`, en staging comme en développement, le serveur
  accepte les événements mais n'en garde aucun, pour que la mémoire du serveur ne
  grossisse pas avec le trafic.

## `apps/simulateur-eligibilite/tests/socle/journal/lecture-du-journal.test.ts`

- Le tableau de bord lit le journal page par page, avec le jeton partagé. Sans
  jeton configuré, la route n'existe pas.

## `apps/simulateur-eligibilite/tests/socle/journal/referentiel-en-cache.test.ts`

- Le référentiel de la collecte garde sa copie : il relit quand un id lui manque ou
  quand sa copie a vieilli, et garde sa copie si le référentiel ne répond plus.

## `apps/simulateur-eligibilite/tests/socle/journal/regles-du-contrat.test.ts`

- Les 26 conditions croisées (`allOf`) du schéma de l'éditeur sont numérotées comme
  lui ; les règles 4 et 6 lisent aussi `question_hidden` et `page_validated`. Un
  envoi refusé laisse sa raison dans les traces du serveur, sans rien de son
  contenu.

## `apps/simulateur-eligibilite/tests/socle/journal/types-et-champs-du-journal.test.ts`

- `question_hidden`, `page_validated`, `navigation_clicked`, `simulation_resumed`,
  `lifecycle_version` et `inactivity_ms` figurent déjà dans le schéma de l'éditeur ;
  c'est notre collecte, à partir de la version 5 de ses colonnes, qui les ouvre.

## `apps/simulateur-eligibilite/tests/socle/questionnaire-engine/conditions.test.ts`

- Une date illisible donne « non » à toute comparaison.

## `apps/simulateur-eligibilite/tests/socle/questionnaire/retour-en-haut.test.ts`

- Dans une iframe, l'app demande aussi à la page qui l'embarque de remonter au haut
  de l'iframe : Safari ne la laisse pas le faire elle-même.

## `apps/simulateur-eligibilite/tests/socle/rattachement/structures.test.tsx`

- Les structures sous le trait sont une liste fixe, reconnue parmi les services de
  l'établissement fourre-tout, où arrivent aussi les saisies des prescripteurs.

## `apps/simulateur-eligibilite/tests/socle/server/configuration.test.ts`

- La configuration est lue depuis un environnement passé en paramètre : ces tests
  décrivent des déploiements possibles sans rien simuler. En production, une
  variable manquante ou mal formée arrête le démarrage ; sinon le serveur servirait
  un référentiel factice.

## `apps/simulateur-eligibilite/tests/socle/server/grist-ecriture.smoke.test.ts`

- Ce smoke test écrit de vraies lignes dans le référentiel : il ne tourne que sur
  demande explicite. Les lignes portent `Origine=formulaire` et un suffixe
  horodaté, et se purgent à la main. Il vérifie l'idempotence : deux enrichissements
  identiques créent une seule ligne. Il suppose la colonne `Origine` sur
  `Etablissements` comme sur `Services_Unites`.

## `apps/simulateur-eligibilite/tests/socle/server/grist.smoke.test.ts`

- Désactivé sans `GRIST_API_KEY` ni `GRIST_DOC_URL`, il ne tourne pas en CI. Le
  référentiel évolue à la main : on vérifie la forme et l'enchaînement
  établissement → service, pas des libellés.

## `apps/simulateur-eligibilite/tests/socle/server/grist-lent.test.ts`

- Un Grist qui ne répond pas doit rendre la main à son délai maximal, au lieu de
  laisser pendre la requête du simulateur.

## `apps/simulateur-eligibilite/tests/socle/server/serveur-de-test.ts`

- Express 5 passe une éventuelle erreur au callback, que `resolve` ne veut pas.
- Une réponse 204 n'a pas de corps : `res.json()` y lèverait.

## `apps/simulateur-eligibilite/tests/socle/simulateur/adresse-de-la-page.test.tsx`

- L'adresse de la page suit la position de la simulation : un rang, rien de ses
  réponses. Le bouton Retour du navigateur y revient, une adresse refusée revient à
  la page ouverte, un rechargement recommence, et la mesure d'audience n'en voit
  rien (pas d'évènement de plus).

## `apps/simulateur-eligibilite/tests/socle/simulateur/aspect-de-l-avis.test.ts`

- Les couleurs de l'avis viennent de V01 et du § 5.1 de `REFERENTIEL/03` : au repos
  le texte doit rester lisible (contraste WCAG supérieur à 4,5:1). Le survol et
  l'activation ne l'ont pas, l'éditeur le sait et garde ces couleurs. La place dans
  la barre se vérifie à l'écran : le navigateur de test ne calcule pas la mise en
  page.

## `apps/simulateur-eligibilite/tests/socle/simulateur/avis.test.tsx`

- L'invitation à donner son avis (COR-13) est un lien que le modèle
  nomme et adresse, posé dans la barre d'actions d'un résultat, à droite, juste
  avant la complétion (V02). Il vient en R2 ou en R3 selon ce que le
  prescripteur est venu faire et selon que le résultat se complète.

## `apps/simulateur-eligibilite/tests/socle/simulateur/boutons-des-resultats.test.tsx`

- Le modèle de test de la quantité lit cette réponse d'après le verrou dans ses
  faits : s'il recalculait la préconisation, le second résultat changerait de
  boisson, ce que le test ne veut pas.

## `apps/simulateur-eligibilite/tests/socle/simulateur/disposition-du-second-resultat.test.tsx`

- Le navigateur de test ne l'affiche pas : le PDF derrière l'aperçu se relit dans le
  blob de son URL, par Node, qui l'a créée.

## `apps/simulateur-eligibilite/tests/socle/simulateur/gabarit-retenu.ts`

- Le gabarit du modèle de test est retenu ou remplacé pour pouvoir voir le second
  résultat pendant que son PDF se génère.

## `apps/simulateur-eligibilite/tests/socle/simulateur/indicateur-ald.test.tsx`

- À chaque arrivée sur le premier résultat, un verdict part vers la mesure
  d'audience avec le nombre de questions posées, et rien des réponses.

## `apps/simulateur-eligibilite/tests/socle/simulateur/journal-des-boutons.test.tsx`

- Le navigateur de test ne met pas en page : le PDF de la fiche y échoue toujours,
  et son téléchargement n'y réussit jamais.

## `apps/simulateur-eligibilite/tests/socle/simulateur/lock.test.tsx`

- Le résultat reste ouvert tant que son action principale n'est pas choisie. Cette
  action verrouille : le complément ne repose aucune question déjà posée, et on ne
  peut plus revenir en arrière. Imprimer ou télécharger la feuille du premier
  résultat ne la choisit pas.

## `apps/simulateur-eligibilite/tests/socle/simulateur/pagination-de-la-feuille.test.ts`

- La pagination se décide sur les hauteurs en papier, en millimètres. Une A4 offre
  278,5 mm utiles. La feuille tient sur une page, ou s'imprime sur deux, la seconde
  ouverte au bloc de suivi ; ses dessins grandissent dans la place libre de la
  première. Un bloc de suivi plus haut qu'une page se coupe, sans saut forcé.

## `apps/simulateur-eligibilite/tests/socle/simulateur/pdf-de-la-feuille.test.ts`

- Les pages reprennent les marges des gabarits, 10 mm à gauche et 9 mm en haut, sur
  les 190 mm de largeur utile. Les images sont de vraies JPEG, relues dans le PDF
  par `pdf-lib`.
- `pdf-lib` place une image par une suite d'opérateurs `cm`, sans rotation, avant
  `Do` : la relecture passe les deux coins du carré unité de l'image, du dernier
  opérateur au premier.

## `apps/simulateur-eligibilite/tests/socle/simulateur/pdf-factice-de-la-feuille.ts`

- Même raison que `pdf-reel-dans-les-tests.test.ts` : le port factice ne charge ni
  `pdf-lib` ni `modern-screenshot` et ne dessine rien. Seul le test du PDF de la
  feuille demande le vrai.

## `apps/simulateur-eligibilite/tests/socle/simulateur/premier-resultat.test.tsx`

- Sans moteur de mise en page, la feuille mesure zéro : une page.

## `apps/simulateur-eligibilite/tests/socle/simulateur/preparation-du-pdf-de-la-feuille.test.ts`

- Le navigateur de test ne met pas en page : la feuille y mesure zéro, sauf quand le
  test donne la mesure, et son canevas est un faux.

## `apps/simulateur-eligibilite/tests/socle/simulateur/questionnaire.tsx`

- Les tests tournent en local : les developer tools sont ouverts, sauf avec
  `developerTools: false`, qui montre l'app comme sur un build de production.
- Ni la mesure d'audience ni le journal ne reçoivent rien, sauf avec `analytics`.
- Le PDF du cerfa est factice, sauf avec `cerfa`, et celui de la feuille, sauf avec
  `sheet` : seuls les tests qui portent sur le PDF demandent le vrai.
- `strictMode` monte l'app comme `main.tsx`, où React rejoue chaque effet.

## `apps/simulateur-eligibilite/tests/socle/simulateur/relecture-avant-le-cerfa.test.tsx`

- Un texte strict que le cerfa dit à relire s'affiche sous les questions de la
  dernière page du complément, une fois celles-ci répondues : tout le texte,
  modifiable, une phrase à la fois et son compteur. Trop long, ou pas encore mesuré,
  « Suivant » attend ; une mesure ratée se dit et se retente. Le texte saisi reste
  celui du prescripteur, même vide, au retour du document. Une dernière page à choix
  unique n'avance pas d'elle-même.

## `apps/simulateur-eligibilite/tests/socle/simulateur/telechargements.ts`

- Le socle télécharge par un lien `download` vers une URL de blob, qu'il libère
  aussitôt après le clic. Le test relit donc le blob pendant le clic, par Node, qui
  a créé l'URL, et ne remplace rien du socle.

## `apps/simulateur-eligibilite/tests/socle/simulateur/telechargement-de-la-feuille.test.tsx`

- Le PDF se prépare au clic, sur la feuille affichée : pendant ce temps,
  « Télécharger » attend et dit « Préparation du PDF ». Un échec se signale sans
  retirer la feuille. Le navigateur de test ne met pas en page : la feuille y mesure
  zéro, et son PDF y échoue toujours.

## `apps/simulateur-eligibilite/tests/socle/simulateur/telechargement-du-cerfa.test.tsx`

- Le cerfa se remplit dans le navigateur pendant que le complément attend : le
  résultat s'ouvre sur son PDF prêt, et les deux actions portent le même PDF, daté
  du jour où le complément a été validé. Une génération ratée laisse le complément
  et sa saisie, et se retente.

## `apps/simulateur-eligibilite/tests/socle/simulation/brouillon-restaure.test.ts`

- Le brouillon d'une correction (ADR-0041) se relit sur les réponses corrigées : une
  question devenue inapplicable y perd sa réponse, une réponse possible qui ne se
  propose plus en sort, et le reste tient (NAV-SOUS-QUESTIONS-20261113, SQ-24).

## `apps/simulateur-eligibilite/tests/socle/simulation/date-impossible.test.ts`

- Une date hors du calendrier, comme le 31 février, est une erreur de saisie : la
  page ne se valide pas, même par un appel direct au moteur
  (NAV-SOUS-QUESTIONS-20261113, SQ-27). À l'écran, le navigateur garde une telle
  date pour lui : `DateField` la signale par `badInput`, que jsdom ne simule pas.

## `apps/simulateur-eligibilite/tests/socle/simulation/page-refusee.test.ts`

- Une page ne se valide qu'entière et cohérente, même par un appel direct au
  moteur : `validate` lève `PageRefusal`, avec les questions en faute et ce qui ne
  va pas dans chacune. Aucun résultat ne sort d'une page refusée
  (NAV-SOUS-QUESTIONS-20261113, SQ-30).

## `apps/simulateur-eligibilite/tests/socle/simulation/preconisation.test.ts`

- Le modèle reçoit aussi les questions validées, pour y lire ce qui se proposait,
  et ne pas dire « non » d'une case qu'on n'a jamais montrée.

## `apps/simulateur-eligibilite/tests/socle/simulation/reponse-inapplicable.test.ts`

- Une réponse rendue inapplicable par la validation d'une page s'efface, sur les
  autres pages aussi : reposée, sa question revient vide
  (NAV-SOUS-QUESTIONS-20261112, SQ-10). Une réponse qui ne se décide pas encore,
  derrière une question en attente, reste.

## `apps/simulateur-eligibilite/tests/socle/simulation/textes-reecrits.test.ts`

- La simulation garde les textes réécrits sur le cerfa d'une transition à l'autre,
  et une nouvelle simulation repart sans.
