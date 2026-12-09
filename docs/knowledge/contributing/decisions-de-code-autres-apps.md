# Décisions de code : datahub, cli, dashboard, tooling

Ce que le code de ces apps ne dit pas de lui-même, et qui se perdrait avec ses
commentaires. Le métier de l'ETL est dans
[`apps/datahub/docs/knowledge/domain/etl-part-plateformes.md`](../../../apps/datahub/docs/knowledge/domain/etl-part-plateformes.md),
les livrables dans [`apps/datahub/spec/`](../../../apps/datahub/spec/) : ces pages
font autorité et ne sont pas reprises ici.

## apps/cli/src/core/invocation.ts

- Le lanceur exécute la CLI depuis la racine du clone. Le dossier d'où `tsp` a
  été tapé arrive par la variable d'environnement `TSP_CWD`, pour qu'un chemin
  relatif donné en argument se résolve là où l'utilisateur se trouve.

## apps/cli/src/core/run-program.ts

- Un programme arrêté par Ctrl-C rend le code 130, la convention des shells.

## apps/cli/src/git/pull-requests.ts

- `gh` tourne à la racine du clone : un `--body-file` relatif est résolu depuis
  le dossier où `tsp` a été tapé, pas depuis la racine.

## apps/cli/src/machine/launcher-link.ts

- Poser le lien `~/.local/bin/tsp` garde un lien qui fonctionne déjà : `setup`
  lancé depuis un worktree ne doit pas détourner le `tsp` de toute la machine
  vers un dossier éphémère.

## apps/cli/src/machine/setup.ts

- Les hooks git sont aussi posés ici, alors que le `prepare` de la racine le
  fait déjà : c'est pour que l'étape soit visible dans la sortie de `setup`.

## apps/cli/src/machine/tools.ts

- L'adresse d'un outil est affichée avant de l'ouvrir : si rien ne s'ouvre, elle
  se copie à la main.

## apps/cli/src/main.ts

- L'analyseur d'options de Node parle anglais : `main` traduit une option
  refusée en français.

## apps/dashboard/libelles.js

- Les identifiants du journal sont stables : ce fichier les traduit en libellés
  fixes, affichés et triés par le dashboard.

## apps/dashboard/server/serveur.mjs

- `trust proxy` vaut 1 parce que Scalingo ajoute l'adresse du client à droite de
  `X-Forwarded-For`.
- Le corps JSON des grandes sélections de services (1 Mo) n'est accepté
  qu'après la vérification de session ; les autres routes restent à 8 ko.
- La connexion PostgreSQL respecte les modes libpq de l'URI Scalingo
  (`uselibpqcompat`), comme le client du simulateur. Le dashboard utilise `pg`
  directement : il doit démarrer avec les seules dépendances de son workspace.

## apps/dashboard/server/journal/cohorte.mjs

- Un ancien format qui omet une dimension ne prouve pas l'exclusion du parcours
  d'une cohorte filtrée : il est retenu.
- Une heure en cours ne peut pas encore être exigée. Le fuseau de Paris
  détermine quelles heures appartiennent aux journées de 23 ou de 25 heures.

## apps/dashboard/server/journal/collecte.mjs

- Le contrat valide `event.version` ; `model_version` sert au filtre produit. Les
  noms s'ajoutent après, le contrat ne les porte pas.

## apps/dashboard/server/journal/dimensions.mjs

- Le référentiel public donne des libellés actuels : il ne renseigne ni un
  déploiement historique, ni ses dates.

## apps/dashboard/server/journal/produit.mjs

- Le producteur suffixe chaque identifiant de visite par l'identifiant de
  question. Un format opaque inconnu permet encore de compter l'exposition à la
  page ; seule la visite n'est alors pas identifiée.

## apps/dashboard/server/journal/references-issues-vehicules.mjs

- Les couples issue/motif ont été établis d'après les attentes du modèle
  (dossiers et scénarios livrés) et les branches de `target_reason_code` des
  versions 10.2.2 et 10.2.3 ; le journal complète les motifs observés.

## apps/dashboard/server/journal/verifier.mjs

- Le vérificateur n'écrit que des effectifs techniques de la première page :
  aucun contenu d'événement.

## apps/dashboard/server/reference/cycle.mjs

- Ce module applique le contrat normatif REFERENTIEL/07, ANALYTICS : ni texte ni
  compteur médical.
- Un événement arrivé tard ne constitue pas une reprise ; `received_at` ne pilote
  jamais l'activité, seule `occurred_at` compte.

## apps/datahub/src/01-extract/adapteurs/adapteur-ght-fhir-datagouv.ts

- Un bundle porte une Organization pour le GHT (`…:ght`) et une par entité
  juridique (`…:ej`) ; les entités géographiques (`…:eg`) sont ignorées, le
  grain retenu est le finess juridique.
- Les bundles sont lus dans l'ordre trié des noms de fichier : le rattachement
  « premier gagnant » ne dépend pas de l'ordre du système de fichiers.

## apps/datahub/src/01-extract/adapteurs/adapteur-plateforme-ght-xlsx.ts

- Une fille sans finess exploitable retombe sur le libellé de son parent pour que
  son volume ne se perde pas ; le cas est signalé en sortie, le fichier n'est pas
  censé en contenir.

## apps/datahub/src/01-extract/adapteurs/xlsx.ts

- Le build ESM de SheetJS ne câble pas `fs` tout seul : sans `set_fs`, toute
  lecture de fichier xlsx échoue. Ce module est le point d'accès unique, le
  câblage vit donc ici.

## apps/datahub/src/03-reconcile/reconcile.ts

- Une source peut intervertir ses deux colonnes de finess. Quand le code déclaré
  juridique n'est en fait qu'un site du référentiel, on lui rend son entité
  juridique ; aucun code du référentiel n'est à la fois juridique et site d'un
  autre, donc sans risque de confusion.

## apps/datahub/src/04-marts/mart-ratio.ts

- Chaque mart expose un `calculer` pur, sans I/O, que le test appelle comme
  `execute` : les tests n'ont pas besoin du système de fichiers.

## apps/datahub/src/04-marts/mart-plateforme.ts

- Les colonnes d'un mart par plateforme sont celles du mart qu'il détaille, pour
  qu'une vue Grist se transpose sans renommer de colonne.

## apps/datahub/src/04-marts/mart-repartition.ts

- Le numéro en tête de chaque libellé de tranche garde l'ordre quand un tableur
  trie.

## apps/datahub/src/04-marts/mart-synthese.ts

- Les classes de taille portent un numéro en tête pour rester ordonnées au tri
  d'un tableur.

## apps/datahub/src/04-marts/mart-taux-plateforme.ts

- Les quantiles sont interpolés linéairement entre les deux rangs voisins, comme
  dans les tableurs ; ils sont vides sans aucune valeur.

## apps/datahub/src/04-marts/plateformes.ts

- L'espace autour du « + » et l'ordre trié gardent le nom des plateformes lisible
  dans Grist et stable d'une exécution à l'autre, pour que deux publications se
  comparent.

## apps/datahub/src/cible.ts

- Grist abrège l'identifiant d'un document à ses douze premiers caractères dans
  ses liens : c'est là qu'un document s'ouvre dans le navigateur.

## apps/datahub/src/05-publish/grist.ts

- Personne n'édite ces tables à la main ; les charts et vues Grist référencent la
  table et les valeurs, pas les rowId.

## apps/datahub/src/csv.ts

- L'échappement RFC 4180 des artefacts est indispensable : des libellés de GHT
  contiennent des virgules.

## apps/datahub/src/fetch-ght.ts

- Le dataset expose plusieurs versions d'un bundle par titre ; seule la plus
  récemment modifiée est gardée.
- Certaines ressources JSON de data.gouv portent un titre en « .xml » (doublons
  mal étiquetés) : elles sont écartées pour ne garder que des fichiers `.json`.

## apps/datahub/src/finess.ts

- Certaines sources livrent un finess sans son zéro de tête, parce que la colonne
  a été stockée en numérique en amont ; le rétablir une fois, dans `extract`,
  pour toutes les sources, parce que c'est un défaut de transport de la donnée et
  non une particularité de format. Sans ce zéro, le code ne se rapproche plus du
  référentiel, et l'établissement sort sans nom ni ville.
