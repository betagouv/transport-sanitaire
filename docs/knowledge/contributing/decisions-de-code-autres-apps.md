# Décisions de code : datahub, cli, dashboard, tooling

Ce que le code de ces apps ne dit pas de lui-même, et qui se perdrait avec ses
commentaires. Le métier de l'ETL est dans
[`apps/datahub/docs/knowledge/domain/etl-part-plateformes.md`](../../../apps/datahub/docs/knowledge/domain/etl-part-plateformes.md),
les livrables dans [`apps/datahub/spec/`](../../../apps/datahub/spec/) : ces pages
font autorité et ne sont pas reprises ici.

## apps/cli/src/core/invocation.ts

- Lire la ligne de commande échoue sur une option inconnue : la commande ne
  devine pas, elle refuse.
- Le lanceur exécute la CLI depuis la racine du clone. Le dossier d'où `tsp` a
  été tapé arrive par la variable d'environnement `TSP_CWD`, pour qu'un chemin
  relatif donné en argument se résolve là où l'utilisateur se trouve.

## apps/cli/src/core/run-program.ts

- Un programme arrêté par Ctrl-C rend le code 130, la convention des shells.

## apps/cli/src/git/pull-requests.ts

- `gh` tourne à la racine du clone : un `--body-file` relatif est résolu depuis
  le dossier où `tsp` a été tapé, pas depuis la racine.

## apps/cli/src/machine/doctor.ts

- Un contrôle marqué non requis dégrade une commande sans l'empêcher : le lien
  `tsp` absent du `PATH`, ou `gh` non authentifié, n'échouent pas le diagnostic.

## apps/cli/src/machine/launcher-link.ts

- Poser le lien `~/.local/bin/tsp` garde un lien qui fonctionne déjà : `setup`
  lancé depuis un worktree ne doit pas détourner le `tsp` de toute la machine
  vers un dossier éphémère.
- Un vrai fichier qui occupe l'emplacement du lien n'est pas écrasé ; la
  fonction le signale en rendant `undefined`.

## apps/cli/src/machine/local-files.ts

- La liste des outils (`apps/cli/tools.json`) n'est pas versionnée : elle nomme
  l'infrastructure du projet.

## apps/cli/src/machine/setup.ts

- `setup` est rejouable : chaque étape ne fait que ce qui manque.
- `mise` et le toolchain sont posés avant, en shell, par `bin/setup.sh` ; `setup`
  prend le relais une fois Node disponible.
- Les hooks git sont aussi posés ici, alors que le `prepare` de la racine le
  fait déjà : c'est pour que l'étape soit visible dans la sortie de `setup`.

## apps/cli/src/machine/tools.ts

- L'adresse d'un outil est affichée avant de l'ouvrir : si rien ne s'ouvre, elle
  se copie à la main.

## apps/cli/src/main.ts

- Une erreur prévue s'affiche sur une ligne, sans pile d'appels.
- L'analyseur d'options de Node parle anglais : `main` traduit une option
  refusée en français.

## apps/dashboard/dashboard.js

- Le tri et la lecture portent sur toutes les lignes de la sélection : les pages
  suivantes sont chargées avant de trier ou de limiter.
- Quatre requêtes simultanées au plus, pour garder l'API disponible avec seize
  cartes par page.

## apps/dashboard/libelles.js

- Les identifiants du journal sont stables. Les noms de ce fichier sont ceux que
  le dashboard affiche et par lesquels il trie : ce sont des libellés, pas des
  clés.

## apps/dashboard/presentation.js

- Les clés des cartes sont les mesures du contrat API ; l'ordre de la `Map` est
  celui des cartes à l'écran.
- Chaque ligne de `lignesDePage` reproduit le regroupement de blocs validé dans
  les six onglets.
- Le contrat garde le catalogue complet de mesures. Les tableaux n'affichent que
  les motifs réellement relevés et, pour les modes, toutes les catégories d'un
  groupe observé.

## apps/dashboard/server/acces/mot-de-passe.mjs

- Un mot de passe attribué ne quitte jamais la création ou la vérification : seul
  son vérificateur est stocké et rendu.

## apps/dashboard/server/serveur.mjs

- `trust proxy` vaut 1 parce que Scalingo ajoute l'adresse du client à droite de
  `X-Forwarded-For`.
- Le corps JSON des grandes sélections de services (1 Mo) n'est accepté
  qu'après la vérification de session ; les autres routes restent à 8 ko.
- La connexion PostgreSQL respecte les modes libpq de l'URI Scalingo
  (`uselibpqcompat`), comme le client du simulateur. Le dashboard utilise `pg`
  directement : il doit démarrer avec les seules dépendances de son workspace.

## apps/dashboard/server/journal/cohorte.mjs

- Cohorte, révisions courantes et couverture sont établies au même instant, pour
  qu'un indicateur ne mélange jamais deux états du journal.
- Les noms d'établissement et de service que le journal porte ne servent qu'aux
  filtres ; seul l'événement contractuel entre dans les calculs.
- Le bandeau de couverture suit les rangs des événements identifiables du
  contrat courant, y compris ceux dont la charge utile ne peut pas alimenter un
  indicateur.
- Sans entrée reconnue (démarrage ou entrée en P1), l'exclusion d'un parcours
  porte sur les dates de ses événements observés.
- Un ancien format qui omet une dimension ne prouve pas l'exclusion du parcours
  d'une cohorte filtrée : il est retenu.
- Une heure en cours ne peut pas encore être exigée. Le fuseau de Paris
  détermine quelles heures appartiennent aux journées de 23 ou de 25 heures.

## apps/dashboard/server/journal/collecte.mjs

- Une lecture complète est partagée entre les visiteurs du dashboard ; le cache
  reste en mémoire, car l'API du simulateur conserve l'historique.
- Chaque événement garde le nom que le journal donne à son établissement et à son
  service : il sert quand le référentiel ne les connaît plus.
- Le lecteur valide les versions de colonnes 4 et 5, celles des contrats 10.2.2
  et 10.2.3.
- Le contrat valide `event.version` ; `model_version` sert au filtre produit. Les
  noms s'ajoutent après, le contrat ne les porte pas.
- Un rang reconnu reste utilisable pour vérifier la continuité du journal.
- Un événement hors contrat est ignoré dans son contenu, mais la cohorte reste
  identifiable : type, identifiants et dates sont conservés.

## apps/dashboard/server/journal/dimensions.mjs

- Le référentiel public donne des libellés actuels : il ne renseigne ni un
  déploiement historique, ni ses dates.
- Au plus quatre lectures simultanées par catalogue, bornées par un seul délai.
  Une lecture défaillante laisse visibles les identifiants observés.
- Une liste déjà en cache enrichit immédiatement, même la fin d'un grand
  catalogue.
- Le libellé d'un identifiant est le dernier nom que le journal a gardé, sinon
  l'identifiant lui-même ; le référentiel le remplace par son nom du jour s'il le
  connaît encore.

## apps/dashboard/server/journal/etablissements.mjs

- Les mesures d'activité se lisent selon la cohorte P0, les filtres locaux et les
  preuves disponibles.
- Les événements tardifs gardent leur place dans l'ordre du journal ; le cycle de
  vie continue de calculer les indicateurs sur l'heure des actions.

## apps/dashboard/server/journal/etablissements-mesures.mjs

- Chaque parcours est projeté sur son établissement tel qu'il est à sa première
  entrée en P0.

## apps/dashboard/server/journal/etablissements-retention.mjs

- La rétention part de la première action observée sur l'historique, puis compte
  les retours sur les seuls intervalles complets.

## apps/dashboard/server/journal/etablissements-tableaux.mjs

- Les tableaux détaillent les parcours effectivement observés. Le référentiel
  daté manquant est signalé par l'appelant, pas par ce module.

## apps/dashboard/server/journal/indicateurs.mjs

- Les cohortes P0 et P1 et les résultats courants sont projetés en cellules
  agrégées.

## apps/dashboard/server/journal/issues-vehicules.mjs

- Les motifs et les modes présentés sont ceux du R2 courant (ou du document
  courant), pas d'une révision antérieure invalidée.

## apps/dashboard/server/journal/produit.mjs

- Les indicateurs produit se calculent sur le journal de la cohorte.
- Le producteur suffixe chaque identifiant de visite par l'identifiant de
  question. Un format opaque inconnu permet encore de compter l'exposition à la
  page ; seule la visite n'est alors pas identifiée.

## apps/dashboard/server/journal/produit-parcours.mjs

- Les passages sont mesurés entre les jalons affichés de la cohorte et des
  révisions sélectionnées.

## apps/dashboard/server/journal/references-issues-vehicules.mjs

- Les nomenclatures d'issues viennent du modèle, complétées par le journal. Les
  couples issue/motif ont été établis d'après les attentes du modèle (dossiers et
  scénarios livrés) et les branches de `target_reason_code` des versions 10.2.2
  et 10.2.3.

## apps/dashboard/server/journal/restitution.routes.mjs

- Une période fige le jeu d'événements pour tous les blocs d'un même compte.

## apps/dashboard/server/journal/tri-tableaux.mjs

- Le tri porte sur le jeu complet, avant pagination ou limitation, et sur le
  libellé visible ou la valeur numérique.

## apps/dashboard/server/journal/typographie.mjs

- K10 et K11 relient les mesures typographiques du PDF à une demande
  d'impression réellement observée, pas à un document seulement affiché.

## apps/dashboard/server/journal/verifier.mjs

- Le vérificateur n'écrit que des effectifs techniques de la première page :
  aucun contenu d'événement.

## apps/dashboard/server/reference/calculs.mjs

- L'entrée est une lecture du journal arrêtée au filigrane du snapshot ; seules
  des cellules agrégées sortent de l'API dashboard, le journal ne la traverse
  jamais.
- Les événements postérieurs à la fin de cohorte sont lus aussi, jusqu'au
  snapshot.

## apps/dashboard/server/reference/cycle.mjs

- Ce module applique le contrat normatif REFERENTIEL/07, ANALYTICS : ni texte ni
  compteur médical.
- Un événement arrivé tard ne constitue pas une reprise ; `received_at` ne pilote
  jamais l'activité, seule `occurred_at` compte.

## apps/dashboard/server/reference/schema-evenement.mjs

- Le dashboard valide les événements et partage le référentiel de champs
  typographiques du simulateur.

## apps/datahub/src/01-extract/adapteurs/adapteur-ght-fhir-datagouv.ts

- La source est l'open data data.gouv `etablissements-de-sante-par-ght`, aspiré
  en un bundle FHIR JSON par GHT. Un bundle contient une Organization pour le GHT
  (identifiant `…:ght`), une par entité juridique (`…:ej`, rattachée au GHT par
  `partOf`) et une par entité géographique (`…:eg`, ignorée : le grain retenu est
  le finess juridique). La sortie est une dimension finess juridique → GHT, sans
  trajet.
- Les bundles sont lus dans l'ordre trié des noms de fichier : le rattachement
  « premier gagnant » ne dépend pas de l'ordre du système de fichiers.
- Un finess valide fait 9 caractères, deux de département (2A et 2B compris) puis
  sept chiffres. La validation écarte les identifiants cassés de la source sans
  perdre la Corse.

## apps/datahub/src/01-extract/adapteurs/adapteur-plateforme-finess-tsv.ts

- Les colonnes de finess changent d'un fichier à l'autre : leurs index sont
  passés en options du mapping.
- Un finess géographique valant « 0 » est une sentinelle : il vaut « non
  renseigné ».

## apps/datahub/src/01-extract/adapteurs/adapteur-plateforme-finess-xlsx.ts

- Colonne A : le finess juridique ; colonne B : le nom, ignoré. Les lignes 0 et 1
  sont des en-têtes ; une ligne sans finess est ignorée.
- En Article 80, la source ne donne qu'un total, sans détail véhicule : il sort
  en véhicule canonique « Total ».
- Hors Article 80, la source donne un total puis un détail partiel
  (taxi, VSL, ambulance). Le reliquat, total moins détail, est imputé à
  « Autre », pour que la somme des véhicules égale le total annoncé.
- Taxi et VSL occupent deux groupes de colonnes distincts, tous deux canonisés
  en « Assis ».

## apps/datahub/src/01-extract/adapteurs/adapteur-plateforme-ght-xlsx.ts

- Colonne A : le libellé. Les colonnes de montants sont ignorées ; les lignes 0
  à 2 sont des en-têtes ; une ligne « Total » est ignorée.
- Le fichier est hiérarchique. Une ligne fille commence par « - » et porte son
  finess juridique entre parenthèses en fin de libellé ; une ligne sans ce
  préfixe est un parent, identifié par son libellé libre et rattaché à un GHT
  plus tard, par `reconcile`.
- Deux règles évitent de compter un trajet deux fois : un parent qui a des filles
  est ignoré, ses filles portent le détail ; sauf pour le détail véhicule, que
  certains parents gardent quand leurs filles n'en ont aucun — dans ce cas seul,
  celui du parent est retenu, au niveau du libellé.
- `Xlsx.str` rend déjà les libellés découpés (trimés) : le préfixe fille se teste
  sans re-découper.
- Une fille sans finess exploitable retombe sur le libellé de son parent pour que
  son volume ne se perde pas ; le cas est signalé en sortie, le fichier n'est pas
  censé en contenir.
- Quatre groupes de colonnes hors Article 80 : taxi et VSL (tous deux « Assis »),
  ambulance, et TPMR (« Autre »).

## apps/datahub/src/01-extract/adapteurs/adapteur-referentiel-remboursement-xlsx.ts

- Ligne 0 : libellés de période fusionnés, une par année ; ligne 1 : identité
  (finess, nom, ville, département, catégorie) puis les véhicules répétés par
  période ; données à partir de la ligne 2.
- Ce référentiel ne couvre que le hors Article 80 : l'enveloppe est posée en dur.
- Les périodes notent l'année de fin sur deux chiffres (« 24 » pour 2024).

## apps/datahub/src/01-extract/adapteurs/xlsx.ts

- Le build ESM de SheetJS ne câble pas `fs` tout seul : sans `set_fs`, toute
  lecture de fichier xlsx échoue. Ce module est le point d'accès unique, le
  câblage vit donc ici.

## apps/datahub/src/01-extract/extract.ts

- Le zéro de tête perdu par une source se rétablit une fois, dans `extract`, pour
  toutes les sources : c'est un défaut de transport de la donnée, pas une
  particularité de format.

## apps/datahub/src/03-reconcile/reconcile.ts

- Une source peut intervertir ses deux colonnes de finess. Quand le code déclaré
  juridique n'est en fait qu'un site du référentiel, on lui rend son entité
  juridique ; aucun code du référentiel n'est à la fois juridique et site d'un
  autre, donc sans risque de confusion.
- Le libellé d'une plateforme porte des notes entre parenthèses non versionnées :
  la clé de rapprochement est le libellé découpé avant la parenthèse, tel qu'il
  est stocké dans le mapping manuel.
- L'alignement des finess peut faire coïncider des lignes jusque-là distinctes :
  les trajets sont re-sommés après alignement.

## apps/datahub/src/04-marts/marts.ts

- Les dimensions sont chargées à l'exécution, après `reconcile`.
- Les rollups dérivent des marts de ratio et se calculent donc après eux ; la
  synthèse et la répartition lisent les rollups et se calculent après eux.
- Une cible restreinte ne liste que les entités que ses plateformes couvrent :
  son univers est vide, et le rollup s'en tient aux clés de son mart de ratio.

## apps/datahub/src/04-marts/mart-ratio.ts

- Chaque mart expose un calcul pur, sans I/O, que le test appelle comme
  `execute` : les tests n'ont pas besoin du système de fichiers.

## apps/datahub/src/04-marts/mart-plateforme.ts

- Une ligne par plateforme et par cellule : le dénominateur national est répété
  sur chaque ligne, et les parts d'une cellule s'additionnent pour redonner celle
  du mart de ratio.
- Seules les cellules où une plateforme déclare des trajets figurent ici ; le cas
  « aucune plateforme » se lit dans le mart de ratio.
- Les noms de colonnes suivent la famille du mart (ratio par véhicule, ou rollup
  annuel) : une vue Grist se transpose d'un mart à son détail par plateforme sans
  renommer de colonne.

## apps/datahub/src/04-marts/mart-repartition.ts

- Le mart classe les ratios du rollup annuel et de son détail par plateforme, dont
  il ne lit que la ligne « Tous transports ».
- Un établissement sans aucun trajet plateforme n'est compté que sur la ligne
  « Toutes plateformes » ; le détail d'une plateforme ne liste que ses
  établissements, où « aucun trajet » n'est pas une tranche.
- Le numéro en tête de chaque libellé de tranche garde l'ordre quand un tableur
  trie.
- Une entité sans aucun volume dans l'année n'a pas de ratio à classer.
- Toutes les tranches sortent, même vides, pour qu'un graphique garde le même axe
  d'une plateforme à l'autre.

## apps/datahub/src/04-marts/mart-rollup-annuel.ts

- Le rollup dérive du mart de ratio écrit juste avant, pas des trajets
  réconciliés : c'est une agrégation du livrable existant, donc les deux
  racontent la même chose.
- Toute entité connue y figure, avec ou sans volume, et avec toujours les mêmes
  lignes véhicule : un tableau croisé n'a aucun trou. Sans trajet plateforme le
  ratio vaut 0 ; sans remboursement il reste vide.

## apps/datahub/src/04-marts/mart-synthese.ts

- Deux dénominateurs coexistent : toutes les entités connues, et celles qui ont au
  moins un trajet remboursé. `ratio` rapporte les trajets plateforme à tout le
  remboursement de la ligne, `ratio_couvert` au remboursement des seules entités
  couvertes.
- Les classes de taille portent un numéro en tête pour rester ordonnées au tri
  d'un tableur. Leurs seuils sont ronds et suivent la distribution : la dernière
  classe réunit environ 4 % des établissements et 70 % du remboursement.

## apps/datahub/src/04-marts/mart-taux-plateforme.ts

- Deux taux répondent à deux questions : `taux_national` rapporte les trajets de
  la plateforme à tout le remboursement national (son poids) ;
  `taux_etablissements` les rapporte au remboursement des seuls établissements où
  elle déclare des trajets (le recours là où elle est présente).
- La distribution (`ratio_q1`, `ratio_mediane`, `ratio_q3`) est celle du ratio
  établissement par établissement : elle dit si le taux vient de quelques gros
  usages ou d'un usage répandu.
- Un trajet sans finess juridique n'est rattachable à aucun établissement : il
  sort du numérateur et se compte à part.
- Les quantiles sont interpolés linéairement entre les deux rangs voisins, comme
  dans les tableurs ; ils sont vides sans aucune valeur.

## apps/datahub/src/04-marts/perimetre.ts

- Le périmètre d'une cible retire des trajets réconciliés ceux des autres
  plateformes ; le référentiel reste entier, il sert de dénominateur.
- Restreindre les marts aux entités que ces plateformes couvrent est l'affaire de
  chaque mart.
- Une cible qui réunit toutes les plateformes n'est pas restreinte : elle reçoit
  le périmètre complet.

## apps/datahub/src/04-marts/plateformes.ts

- Le nom d'une plateforme vient de `mapping.json`, jamais du code. Une cellule
  peut en agréger plusieurs : elles sont jointes plutôt que d'en masquer une, ce
  qui mentirait sur l'origine du chiffre. L'espace autour du « + » les garde
  lisibles dans Grist, et l'ordre trié rend la valeur stable d'une exécution à
  l'autre pour que deux publications se comparent.

## apps/datahub/src/cible.ts

- Une cible est un document Grist destinataire restreint à certaines plateformes.
  Le périmètre complet n'a pas de nom et se publie sans option. Une cible se
  déclare dans `mapping.json` (chaque plateforme liste ses cibles) et dans
  `.env` (`GRIST_DOC_URL_<NOM>`).
- Grist abrège l'identifiant d'un document à ses douze premiers caractères dans
  ses liens : c'est là qu'un document s'ouvre dans le navigateur.

## apps/datahub/src/05-publish/grist.ts

- Client REST minimal, aux conventions du simulateur. Un mart est un snapshot
  régénéré à chaque ETL : sa table est vidée puis réinsérée en entier, ce qui
  évite les lignes périmées et rend la publication idempotente. Personne n'édite
  ces tables à la main ; les charts et vues Grist référencent la table et les
  valeurs, pas les rowId.

## apps/datahub/src/05-publish/publish.ts

- Une cible est toujours recalculée avant d'être publiée : son document ne peut
  recevoir ni un mart périmé, ni un mart du périmètre complet.

## apps/datahub/src/csv.ts

- Deux formats coexistent : certains CSV sources sont en UTF-16LE, tabulés, sans
  échappement ; les artefacts produits sont en UTF-8, séparés par des virgules,
  avec échappement RFC 4180. L'échappement est indispensable : des libellés de
  GHT contiennent des virgules.

## apps/datahub/src/fetch-ght.ts

- Source : data.gouv.fr, dataset `etablissements-de-sante-par-ght` (licence
  ODbL). Le dataset expose plusieurs versions d'un bundle par titre ; seule la
  plus récemment modifiée est gardée.
- Certaines ressources JSON de data.gouv portent un titre en « .xml » (doublons
  mal étiquetés) : elles sont écartées pour ne garder que des fichiers `.json`.
- Les bundles sont versionnés dans `ref/ght/` : l'ETL tourne hors-ligne sans
  étape préalable, et ce script ne sert qu'à rafraîchir le référentiel commité.

## apps/datahub/src/finess.ts

- Un finess fait 9 caractères. Certaines sources le livrent sans son zéro de tête,
  parce que la colonne a été stockée en numérique en amont ; sans ce zéro, le
  code ne se rapproche plus du référentiel et l'établissement sort sans nom ni
  ville.
- Seul un code réellement tronqué est complété : plus court que 9, fait de
  chiffres, et non nul. Le vide et la sentinelle « 0 » passent tels quels.

## apps/datahub/src/mapping.ts

- Un référentiel n'est pas une plateforme : sa colonne `plateforme` reste vide.
  Une plateforme sans nom déclaré retombe sur son label.
- Seule une plateforme figure dans une cible ; un référentiel y est toujours.

## apps/datahub/src/paths.ts

- Les marts d'une cible s'écrivent à part : ceux du périmètre complet ne sont
  jamais écrasés.
