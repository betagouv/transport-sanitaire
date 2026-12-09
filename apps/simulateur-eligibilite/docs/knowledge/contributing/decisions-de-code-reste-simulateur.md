# Décisions de code — reste du simulateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/server/configuration.adapter.ts`

- La configuration est lue et validée au démarrage. En production, `GRIST_API_KEY` et
  `GRIST_DOC_URL` sont obligatoires : sans elles le serveur servirait des établissements
  inventés. Hors production elles restent facultatives, et le serveur utilise alors un
  référentiel factice.
- `SCALINGO_POSTGRESQL_URL` vient de l'addon PostgreSQL de Scalingo. Sans elle, le journal
  accepte les événements sans en garder aucun, d'où l'absence de valeur par défaut.
- `JOURNAL_READ_TOKEN` doit compter au moins 32 caractères pour ne pas se deviner ;
  `openssl rand -hex 32` en produit un.
- `APP` est posé par Scalingo : il distingue la production de la préproduction dans le
  journal sans ajouter de variable.
- `CONTAINER_VERSION` est posé par Scalingo. Une valeur qui n'a pas la forme d'un commit
  est ramenée à `inconnu`, plutôt que d'afficher une valeur fausse.
- `NODE_ENV=production`, posé par Scalingo, est le seul signal qui distingue un
  déploiement d'un poste de développement.
- Une variable vide vaut une variable absente : `GRIST_API_KEY=` recopié dans un `.env`
  n'est pas une clé. Les valeurs vides sont donc retirées avant validation, pour que le
  schéma applique ses défauts et exige le reste.
- `versionDeLApp` lit la version de `package.json`, celle que porte le tag
  `simulateur-eligibilite@<version>`.

## `apps/simulateur-eligibilite/server/configuration.types.ts`

- Un champ facultatif de `Configuration` éteint la fonctionnalité correspondante au lieu
  de faire échouer le serveur : sans `grist`, le référentiel est le snapshot factice
  (dev/CI) ; sans `journal`, le journal accepte les événements sans en garder aucun ;
  sans `journalReadToken`, la lecture du journal n'est pas montée.

## `apps/simulateur-eligibilite/server/app.ts`

- `creerApp` reçoit un conteneur : les tests le construisent sur le snapshot et le journal
  en mémoire, sans mock.
- Le corps JSON est limité à 32 ko, la taille d'un événement ou d'un rattachement.
- Toute route inconnue sous `/api` rend un 404 JSON : sans cela, le repli SPA servirait
  `index.html` à la place.
- L'app est embarquée en iframe dans le CMS, et la page que les moteurs de recherche
  doivent référencer est celle du CMS. D'où l'en-tête `X-Robots-Tag: noindex, nofollow`
  sur toutes les réponses, doublé d'un `robots.txt` qui ne dépend pas du build front.

## `apps/simulateur-eligibilite/server/api-guard.middleware.ts`

- L'app est publique et anonyme : on ne peut pas réserver l'API au seul front, puisqu'un
  script refait tout ce que fait le navigateur. La garde rend l'abus coûteux et borne ses
  dégâts plutôt que de prétendre filtrer les clients.
- Un POST venu d'une autre origine est refusé : un site tiers ne peut pas écrire chez nous
  depuis le navigateur de ses visiteurs. Sans en-tête `Origin` (script, `curl`), la requête
  passe, et seule la limite de débit la borne.
- Les limites d'écriture par IP restent larges parce qu'un hôpital met beaucoup de postes
  derrière une seule IP.
- La sonde du signe de vie lit le journal à chaque appel : elle est limitée à dix appels
  par minute, de quoi faire tourner deux sondes et un essai à la main. La lecture du
  journal est limitée séparément (120/min), parce qu'un tableau de bord qui rattrape
  l'historique enchaîne les pages ; cela borne aussi l'essai de jetons.
- Scalingo place un routeur devant l'app : `trust proxy` vaut 1, l'IP du client étant la
  dernière que le routeur ajoute à `X-Forwarded-For`.
- `req.host` lit `X-Forwarded-Host` derrière le routeur et `Host` sinon. Une origine
  `null` (iframe isolée, fichier local) n'est jamais la nôtre.

## `apps/simulateur-eligibilite/server/server.ts`

- Une configuration invalide en production est une erreur d'exploitation : le serveur sort
  sur le message, sans trace de pile, avec un code non nul, pour que la plateforme voie
  l'échec du déploiement.
- Le signe de vie de la collecte est écrit tout de suite puis à chaque heure pleine. Un
  échec est journalisé sans arrêter le serveur : l'heure reste sans signe de vie et
  ressortira indisponible.

## `apps/simulateur-eligibilite/server/grist/grist-api.client.ts`

- Le client détient la clé d'API : il reste côté serveur. Il ne connaît pas le métier ;
  les noms de tables et de colonnes lui sont passés par les adaptateurs.
- Un appel a un délai maximal de 10 s : Grist répond d'ordinaire en moins d'une seconde,
  et dix secondes laissent passer un document chargé tout en rendant la main avant que le
  navigateur n'abandonne. Sans délai, un Grist lent mais pas en panne ferait pendre
  chaque requête du simulateur.
- `cellText` traite une cellule comme du texte parce que Grist renvoie des nombres ou des
  chaînes selon le type de la colonne.

## `apps/simulateur-eligibilite/server/postgres/postgres.client.ts`

- C'est le seul fichier qui importe le pilote `pg`. Les adaptateurs ne voient que `Sql`
  (une requête paramétrée), forme que PGlite, la base des tests, respecte aussi.
- Une connexion au repos qui tombe est journalisée sans arrêter le serveur : la requête
  suivante en ouvre une autre.
- Scalingo pose `sslmode=prefer` dans l'URL. `pg` 8 lit `prefer` et `require` comme
  `verify-full` et refuserait le certificat de l'addon ; `uselibpqcompat=true` rétablit le
  sens de libpq et de `psql` : connexion chiffrée, sans vérifier le certificat, à
  l'intérieur du réseau de Scalingo.

## `apps/simulateur-eligibilite/server/rattachement/rattachement.controller.ts`

- `POST /rattachement` enregistre la saisie libre (le service saisi sous « Autre », ou
  l'établissement saisi et son service) et rend leurs ids, que le front range pour le
  parcours. Le front attend la réponse avant d'ouvrir le simulateur, et entre sans ids si
  elle échoue.

## `apps/simulateur-eligibilite/server/rattachement/referentiel-grist.adapter.ts`

- Le référentiel vit dans un doc Grist, côté serveur uniquement. Tables :
  `Etablissements` (`Id2` entier, `Nom`, `Origine`) et `Services_Unites` (`Id2`, `Nom`,
  `Etablissement` en référence, `Origine`).
- `etabId` et `serviceId` sont des `Id2`. Une colonne de référence stocke le rowId Grist et
  non l'`Id2` : il faut convertir l'`Id2` en rowId avant de filtrer.
- L'enrichissement crée les lignes saisies, ou réutilise leurs homonymes (nom normalisé),
  avec `Origine=formulaire`, et rend leurs `Id2` pour que le parcours les porte dès cette
  visite. Une sélection issue des listes n'apprend rien au référentiel et est refusée,
  comme un établissement absent.
- Le prochain `Id2` vaut le maximum + 1 : la ligne créée est ainsi visible aussitôt, la
  lecture ne gardant que les `Id2` non nuls.
- Un établissement créé reçoit d'emblée un service « Autre », comme ceux de l'admin : le
  prescripteur suivant qui n'y trouve pas son service peut alors le saisir.
- La colonne `Origine` distingue les lignes créées par le formulaire de celles de l'admin.
- Le libellé `SERVICE_AUTRE` (« Autre ») est celui par lequel l'écran propose de saisir un
  service non listé (`estAutre`, dans `front/socle/rattachement/listes.ts`).

## `apps/simulateur-eligibilite/server/journal/cached-referentiel.adapter.ts`

- La collecte lit le référentiel à travers un cache de moins de dix minutes. Un `id` créé
  à l'instant, même par un autre conteneur, n'est jamais refusé sur une copie périmée :
  arrivé à expiration, le cache relit. Si le référentiel ne répond pas, la vieille copie
  répond pour un `id` qu'elle connaît ; pour un autre, la lecture échoue et la collecte
  répond 503, pour que le navigateur réessaie.
- Dix minutes bornent la durée pendant laquelle un `id` retiré reste reconnu, ou un nom
  corrigé reste l'ancien.
- Deux événements qui relisent une liste en même temps partagent la même lecture.

## `apps/simulateur-eligibilite/server/journal/check-alive.usecase.ts`

- La sonde se contente du signe de vie de l'heure précédente : au début d'une heure, celui
  de l'heure en cours n'est pas encore écrit.

## `apps/simulateur-eligibilite/server/journal/collect-an-event.usecase.ts`

- Un événement nouveau est gardé ; un renvoi identique est ignoré ; un autre contenu porté
  par le même `event_id` est mis à part (ANA-1015).
- Une mesure rejouée sous un autre `event_id` est ignorée, une mesure contradictoire mise à
  part : un document n'a qu'une taille de champs (ANA22-03).
- Un événement dont l'établissement n'est pas au référentiel, ou dont le service n'est pas
  sous son établissement, va en quarantaine (ANA22-01).
- Les événements gardés conservent les noms que le référentiel leur donne à la réception,
  pour rester lisibles quand il les retire.
- Le contrat garantit qu'un service vient avec son établissement : sans établissement, il
  n'y a pas de service à chercher.

## `apps/simulateur-eligibilite/server/journal/discarding-journal.adapter.ts`

- C'est le journal du serveur sans base, en staging comme en développement. Il accepte
  chaque événement et l'oublie aussitôt, pour que la mémoire du serveur ne grossisse pas
  avec le trafic.

## `apps/simulateur-eligibilite/server/journal/journal.controller.ts`

- Un envoi refusé laisse sa raison dans les traces, jamais son contenu.
- La collecte n'accuse réception (204) qu'une fois l'événement écrit. Un renvoi est un
  succès, sans que le navigateur ait à le savoir. Une collision rend 409, un événement
  hors du référentiel 422 : ce sont des erreurs du client, qu'il ne réessaie pas.
- Un journal qui ne répond pas vaut un signe de vie qui manque : la sonde alerte dans les
  deux cas, et la route du signe de vie répond 503.

## `apps/simulateur-eligibilite/server/journal/journal-entry.entity.ts`

- Une entrée date l'événement à sa réception par le serveur et porte le commit de ce
  serveur, ainsi que les noms de son rattachement : le contrat ne porte que les ids.
- Ces noms sont lus à la réception et restent quand le référentiel les retire.
- `schema_version` est la version de nos compléments au contrat d'ANA-1015.
- Le signe de vie n'appartient à aucune simulation. Une heure sans lui est une heure sans
  collecte, pas une heure sans usage.
- L'identifiant du signe de vie tient l'heure et la version : deux serveurs de la même
  version n'écrivent qu'une ligne par heure, et une version qui démarre en cours d'heure a
  la sienne.
- Une mesure est un renvoi quand elle redit celle du même document sous un autre
  `event_id` : son contenu ne change pas. Deux envois de la même mesure ne diffèrent que
  par leur identifiant, leur rang et leur date.

## `apps/simulateur-eligibilite/server/journal/journal-pages.port.ts`

- La lecture avance par curseur et non par numéro de page : le journal grossit pendant
  qu'on le lit, et un numéro sauterait ou doublerait des entrées.

## `apps/simulateur-eligibilite/server/journal/journal.port.ts`

- Les deux raisons de quarantaine sont celles d'ANA22-01 : établissement absent du
  référentiel, ou service absent de son établissement.

## `apps/simulateur-eligibilite/server/journal/journal-reading.controller.ts`

- La lecture du journal sert le tableau de bord : `GET
  /api/journal/v1/events?after=<curseur>&limit=<n>`, avec l'établissement, le service et
  leurs noms à côté de l'événement. Elle exige le jeton partagé en
  `Authorization: Bearer <jeton>` ; sans jeton configuré, le conteneur ne monte pas la
  route.
- Le jeton est comparé par empreintes SHA-256 de taille fixe, pour que la comparaison
  prenne le même temps qu'il soit proche ou non.

## `apps/simulateur-eligibilite/server/journal/memory-journal.adapter.ts`

- Le journal en mémoire sert aux tests ; le serveur sans base prend `DiscardingJournal`,
  qui ne garde rien.

## `apps/simulateur-eligibilite/server/journal/postgres-journal.adapter.ts`

- Chaque entrée est une ligne : des colonnes communes à tous les types pour filtrer, et
  l'événement entier en JSON dans `payload` pour le relire tel quel. La table ne change pas
  quand le contrat gagne un champ.
- Une collision va dans `journal_collisions`, un événement hors du référentiel dans
  `journal_quarantine` avec sa raison (ANA22-01).
- L'établissement, le service, leurs noms et le commit du serveur ont leurs colonnes : le
  contrat ne les porte pas.
- Les tables se créent à la première requête si elles manquent, et celles d'avant les noms
  reçoivent leurs colonnes.
- Deux envois simultanés du même événement passent tous deux la recherche : la contrainte
  d'unicité n'en garde qu'un.
- Le curseur est l'id de la ligne, que la base attribue dans l'ordre des écritures.
- Une création de tables qui échoue est retentée à la requête suivante.
- Le signe de vie n'appartient à aucun parcours et n'a donc pas de rattachement.

## `apps/simulateur-eligibilite/server/journal/report-alive.usecase.ts`

- Une heure sans signe de vie ressort « indisponible », pas « zéro ». Si le journal n'écrit
  plus, le signe de vie manque aussi : la coupure se voit sans rien de plus.

## `apps/simulateur-eligibilite/shared/rattachement-saisi.vo.ts`

- `normalise` ramène casse et espaces superflus : deux saisies presque identiques désignent
  la même chose. Il sert à dédupliquer les services écrits dans Grist et à reconnaître
  l'établissement fourre-tout.
- `serviceEstAutre` est renseigné par le front, seul à connaître le libellé de l'entrée
  « Autre ». La complétude peut ainsi exiger `serviceLibre` sans relire Grist.
- `serviceLibre` et `etabLibre` sont obligatoires quand la saisie porte sur « Autre ». Le
  backend crée ou réutilise la ligne, et elle est listée sous son nom à la visite
  suivante ; l'établissement saisi reçoit son service sous lui.
- Un nom saisi est limité à `LONGUEUR_MAX_D_UN_NOM` : le champ ne va pas au-delà, et le
  backend refuse un nom plus long pour qu'il n'entre pas dans le référentiel.
- `enrichitLeReferentiel` ne vaut que pour une saisie libre ; le front ne déclare au
  serveur que celles-là.

## `apps/simulateur-eligibilite/shared/analytics/analytics-event.types.ts`

- La mesure typographique porte l'identifiant fermé du champ (`<support>.<champ>`, voir
  `typographic-fields.constants.ts`), jamais son texte.
- Un événement ne porte que les champs listés : rien d'autre ne passe.
- `sequence` croît strictement dans une simulation ; `inactivity_ms` est le délai qui
  ferme une simulation ; `actor` distingue le prescripteur de l'app seule, et seul le
  premier fait vivre la simulation.
- Chaque événement porte la version du modèle, celle de l'app et le rattachement du
  parcours.

## `apps/simulateur-eligibilite/shared/analytics/analytics-event.constants.ts`

- `SCHEMA_VERSION` est la version de nos compléments au contrat : la 2 ajoute l'affichage
  de page, les jalons de phase, l'invalidation d'une validation, le financeur, les motifs,
  les portions du premier résultat, les boutons exposés, la fiche patient et ses clics, la
  taille des champs du document R3, le chargement de la page, la version de l'app et le
  commit déployé ; la 3 ajoute les noms d'établissement et de service et pose le
  rattachement sur chaque événement ; la 4 reprend l'enveloppe et les règles croisées du
  contrat v10.2.2 pour les 22 types alors acceptés ; la 5 ouvre les types et champs que le
  schéma 10.2.2 avait déjà et que nous refusions (`question_hidden`, `page_validated`,
  `navigation_clicked`, `simulation_resumed`, `lifecycle_version`, `inactivity_ms`).
- `CONTRACT_VERSION` est la version du contrat de parcours et de mesure respectée par
  l'app, celle du schéma de l'éditeur. Le modèle a la sienne (`model_version`) et le build
  la sienne (`app_version`).
- Les cinq modes terrestres ne désignent jamais la ligne régulière, qui a son propre type.
- La composition du transport (ANA22-04) distingue terrestre seul, ligne régulière seule,
  les deux, inconnue faute de preuve, ou sans objet.
- Les boutons de la fiche patient (R2) et du document (R3) sont exposés et cliqués
  (ANA22-02) ; l'avis a ses propres types.
- `actor` dit d'où vient une activité : du prescripteur, de l'app seule, ou d'un rejeu.

## `apps/simulateur-eligibilite/shared/analytics/event.schema.ts`

- Le schéma est une liste fermée de champs, leurs types et les règles croisées du contrat
  v10.2.3. Un champ hors de la liste refuse l'événement entier : c'est ce qui empêche une
  réponse ou un texte libre d'entrer dans le journal. Un onglet ouvert sur un contrat
  d'avant est refusé de même : il n'y a qu'une forme reçue, celle du contrat courant.
- La raison d'un refus est écrite dans les traces, mais rien de ce que l'envoi porte n'en
  sort, sauf une version bien formée.
- Un bouton du document a ce document pour objet (ANA22-02).

## `apps/simulateur-eligibilite/shared/analytics/contract-rule.vo.ts`

- Les règles croisées reprennent les 26 conditions (`allOf`) du schéma de l'éditeur, dans
  son ordre et sous son numéro. La collecte refuse un événement qui en enfreint une.
- Les champs attendus et mesurés sont tous du support de la mesure.

## `apps/simulateur-eligibilite/shared/analytics/typographic-fields.constants.ts`

- La liste des champs mesurés est fermée et recopiée de `analytics/champs-typographiques.json`
  de la v10.2.2, sous la forme `<support>.<champ>`. Les parties d'une adresse de départ ou
  d'arrivée y sont un seul champ, `*_adresse_native`.

## `apps/simulateur-eligibilite/shared/snapshot-referentiel.adapter.ts`

- Ce sont des données figées, sans donnée personnelle : le défaut du serveur en
  développement et dans les tests quand il n'y a pas de clé Grist.
- L'établissement fourre-tout porte les structures (« Libéral », « Assurance Maladie »,
  « Autre »), que l'écran propose à plat sous les établissements ; lui-même ne s'affiche
  pas (voir `front/socle/rattachement/structures.service.ts`).
- Chaque établissement a une entrée « Autre » (service non listé), qui est un service du
  référentiel comme les autres. Celle des structures ouvre le simulateur sans rien
  demander.

## `apps/simulateur-eligibilite/shared/referentiel.port.ts`

- `RattachementEnregistre` donne les ids sous lesquels une saisie libre est enregistrée :
  l'établissement, et le service créé ou réutilisé, jamais celui de l'entrée « Autre ».
- `enrichirDepuisSaisie` ajoute au référentiel ce que la saisie lui apprend, et rend les
  ids que le parcours porte dès cette visite. Il rejette une saisie qui n'apprend rien ou
  un établissement absent. Il est optionnel : une source en lecture seule n'écrit pas.

## `apps/simulateur-eligibilite/shared/rattachement-du-referentiel.vo.ts`

- Le rattachement rangé en session et porté par chaque événement ne contient que des ids du
  référentiel : aucun nom, choisi ou saisi, ne part.
- Jamais sans `etabId` : un service ne se lit que dans son établissement.
- Une saisie libre non enregistrée garde l'établissement des listes s'il y en a un, jamais
  l'id de l'entrée « Autre ».

## `apps/simulateur-eligibilite/shared/module.vo.ts`

- Dans `Use`, `to` dit pourquoi le module dépend de l'autre. Sans `from`, c'est le module
  entier qui en dépend ; avec `from`, c'est une notion propre du module, nommée par sa
  classe, qui dépend d'un de ses sous-modules.
- La description d'un module dit à quoi il sert, comment ses composants s'articulent et ce
  dont il dépend, jamais qui s'en sert : un module ne connaît pas ses clients.

## `apps/simulateur-eligibilite/front/models/eligibilite/avis.ts`

- L'invitation à donner son avis (COR-13 de la v10.1.3) reprend l'adresse exacte du
  questionnaire Grist de l'équipe et son libellé, tous deux du § 2.3 de `REFERENTIEL/03`
  (v10.1.4). Le socle la place selon le besoin dit en Q0.1 (`besoin.ts`) ; sans réponse,
  l'avis n'est pas proposé.

## `apps/simulateur-eligibilite/front/models/eligibilite/codes-du-resultat.ts`

- R2 donne au journal l'issue, le mode, le code de raison, le support et la composition du
  transport (ANA22-04). Sans issue ou sans support, le R2 ne part pas. Le code de raison
  part en liste : vide quand les règles n'en donnent aucun, absent quand il leur manque un
  fait. Le mode ne part que quand la composition en demande un.
- `COMPOSITION_AU_JOURNAL` est exhaustif : un cas ajouté au cœur sans son code ne compile
  pas.
- Les modes des règles sont ceux du journal, mot pour mot ; le type `Identiques` fait
  échouer la compilation tant que les deux listes ne coïncident pas dans les deux sens.

## `apps/simulateur-eligibilite/front/models/eligibilite/index.ts`

- La version est celle que l'intégration d'une livraison écrit : rien d'autre à monter.
- `printLabel` et `downloadLabel` sont ceux de `CONTRAT_RENDU_DOCUMENTAIRE.json`.

## `apps/simulateur-eligibilite/front/models/eligibilite/indicateur-ald.ts`

- L'indicateur de parcours ALD (`SPECIFICATION_ALD_6_QUESTIONS.md`) compte au plus six pages
  et six questions, de P1 à R2. Seule l'ALD compte, pas le mineur en soins continus. Une
  issue caisse ne conclut pas sur le droit : son verdict est à part. Q1.3.b, le lien du soin
  avec l'ALD, est un sous-champ de Q1.3 et n'ajoute aucune question (REFERENTIEL/03,
  QST-ALD-LIEN-001).

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/illustrations-des-modes.service.ts`

- Les dessins des trois modes de transport viennent des gabarits de l'éditeur (v10.1.2),
  allégés en WebP. Le catalogue range ses cartes dans cet ordre : véhicule personnel ou
  transports en commun, VSL ou taxi conventionné, ambulance. Une carte au-delà des trois
  n'a pas de dessin.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/page-de-la-fiche.tsx`

- Toute fiche à remettre au patient est une feuille, que le socle pose dans sa liseuse,
  sous ses logos. Son pied invite le patient à donner son avis, par courriel (TS1014-J01).
- Le texte de l'avis se termine par une espace, pour que le courriel le suive.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/TexteEnrichi.tsx`

- Un texte du catalogue s'affiche en éléments React, jamais en balisage injecté. Un lien
  s'ouvre dans un nouvel onglet et le dit dans son titre.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/textes-de-l-editeur.service.ts`

- La promesse est la même à chaque appel, pour qu'un composant la lise avec `use()` sans la
  recréer à chaque affichage. Elle ne rejette jamais : un échec est oublié, pour que
  l'affichage suivant retente le chargement.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/textes-de-l-editeur.types.ts`

- Le type porte le catalogue chargé ou l'échec du chargement : le réseau peut manquer.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/acceptee/FichePositive.tsx`

- La fiche positive contient la prescription médicale de transport et le formulaire S3141,
  puis les deux demandes d'accord préalable. Le socle la pose sur sa feuille, sous les
  logos, son titre, le mode d'un trajet en ligne régulière et sa raison. Le composant range
  un `TexteDeLaFichePositive` dans les blocs du socle ; il n'écrit aucun texte de
  l'éditeur.
- Les étapes de la partie terrestre d'un trajet en ligne régulière sont à part des consignes
  de l'accord préalable (R01). Les trois modes ont chacun leur dessin ; celui du patient
  est marqué « Votre situation ». Les blocs d'une étape ne changent jamais d'ordre.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/orientee/PageDuPrescripteur.tsx`

- La page du prescripteur montre ce que la caisse, l'établissement, la permission, la
  convocation et le transport à l'étranger disent à la place d'une fiche patient. Elle
  range un `TexteDuPrescripteur` sous le titre et l'introduction du socle ; elle n'écrit que
  ses intertitres, ceux des gabarits de l'éditeur. Sans question, l'encadré ne s'affiche
  pas.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/orientee/page.tsx`

- La page des cinq issues orientées n'a pas de fiche patient. Elle donne au socle le titre,
  l'introduction et la page du prescripteur, réduits aux sections que le catalogue montre,
  et le nom de page du gabarit de l'éditeur (TS1014-TERMINOLOGIE-PRESCRIPTEUR).

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/refusee/FicheNegative.tsx`

- Le socle pose la fiche négative sur sa feuille, sous les logos, son titre et sa raison. Le
  composant range un `TexteDeLaFicheNegative` dans les blocs du socle ; il n'écrit aucun
  texte de l'éditeur. Ni cartes ni encadré bleu (TS1014-J05) : ce que l'Assurance Maladie ne
  rembourse pas, puis les règles de la prescription et le « Le saviez-vous ? ». Les blocs ne
  changent jamais d'ordre.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/refusee/page.tsx`

- La page porte l'issue `ISSUE_NON_ELIGIBLE`, avec le titre du prescripteur, sa phrase
  d'introduction et la feuille du patient. Une fiche négative ne restitue aucune portion du
  trajet. Le titre du prescripteur dit le refus, en rouge foncé (TS1014-J05).

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/r2.tsx`

- R2 reçoit le `ResultatR2` que le métier calcule (`core/models/eligibilite/r2/r2.service.ts`)
  et en fait la page composée par le socle. Un cas, une page ; un cas ajouté au métier sans
  page ne compile pas.
- Trois cas ont une page (`layouts/`) : acceptée et refusée, une fiche patient ; orientée,
  la page du prescripteur. Les trois autres n'ont que leur phrase. Celles de l'éditeur sont
  dans le résultat ; celles qu'écrit l'écran (questionnaire incomplet, textes non chargés)
  sont ici.
- La page est une promesse quand le résultat a besoin des textes de l'éditeur ; elle ne
  rejette pas, un échec de chargement étant une page comme une autre. Sans issue, les règles
  n'ont pas pu conclure. Sans mode, elles n'ont pas pu choisir le transport, et rien n'est à
  compléter. Un chargement en échec donne un titre et une phrase, sans rien inventer, et
  rien ne le suit.

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/documents.ts`

- Pour chaque support, `documents.ts` dit où chaque entrée du DTO s'écrit dans le gabarit
  (`s3138g/`, `s3139h/`, `s3141/`). Ce que vaut chaque entrée est du métier, que le socle
  rejoint par la même clé.
- Le compilateur vérifie à chaque clé que les deux parlent du même DTO : une entrée ajoutée
  au métier casse le cerfa tant qu'elle n'a pas dit où s'écrire ; un endroit sans valeur ne
  compile pas, ni un support sans cerfa.

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/r3.tsx`

- R3 affiche le texte du document que la préconisation complète et les endroits où
  s'écrivent ses valeurs. Ce que R3 dit (choix du document, valeurs, titre, bouton depuis
  R2) est du métier (`core/models/eligibilite/r3/r3.service.ts`). Le socle pose les boutons
  d'impression et de téléchargement, puis l'aperçu.
- Les gabarits sont ceux de `formulaires/` de la v10.1.3, à l'octet près
  (`PROVENANCE_FORMULAIRES.json`). Les trois se remplissent : le S3141 (`s3141/`), la PMT
  (`s3138g/`) et la DAP (`s3139h/`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/rubriques/texte-medical.ts`

- Le texte médical de la PMT et de la DAP a son nom sur le cerfa, et l'écran en dit ce
  qu'il faut quand le prescripteur le relit en fin de P3 ; sa valeur est du métier
  (`core/models/eligibilite/r3/rubriques/texte-medical.rubrique.ts`).
- C'est un texte strict : il tient dans sa cellule à 9 pt, ou « Suivant » attend. Les trois
  phrases sont celles de l'éditeur (carte « Relire et modifier les éléments d'ordre médical
  en fin de P3 »).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/rubriques/urgence.ts`

- L'urgence sur la PMT et la DAP a son nom et la façon dont la précision s'écrit sur le
  cerfa ; sa valeur est du métier (`urgence.rubrique.ts` et
  `precision-de-l-urgence.rubrique.ts`).
- La précision est un texte strict (T06, R04) : sur une ligne, en 8 pt, ou le prescripteur
  la raccourcit en Q3.5, dont le compteur retient « Suivant ». Le gabarit de la PMT n'a pas
  de champ pour elle : elle s'y dessine.
- Le nom de la précision à l'écran et les mots qui la décrivent viennent de l'éditeur
  (`editeur-urgence.mjs`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3138g/s3138g.ts`

- La PMT côté écran est le gabarit S3138g (Cerfa 11574*07) de la prescription médicale de
  transport. Ses deux volets, pages 3 et 4, sont portés ensemble par chaque champ natif ; le
  texte médical et le centre de référence n'ont de champ que page 3, le volet médical : rien
  de médical ne s'écrit page 4.
- Les noms des champs et leurs états d'export sont ceux du gabarit
  (`MAPPING_ACROFORM_GABARITS.json`). Chaque case suit son libellé imprimé.
- Ce que le remplissage laisse vide : bénéficiaire hors son adresse, organisme, assuré,
  prescripteur, structure (aucune source fiable) ; `raison sociale VSL`, `adresse VSL`,
  `fait à`, `date1`, `n° ident` (au transporteur, page 4) ; `Engagement maternité`
  (« hors remplissage » pour l'éditeur).
- « autres (précisez) : » tient sur une ligne par volet : une seconde passerait sur le titre
  de la rubrique suivante. La place est celle que l'éditeur mesure, 220 points moins un point
  de marge de chaque côté (`urgence-document.mjs`).
- Les identifiants de `champs-typographiques.json` (ANA22-03) y sont ceux du document : les
  deux parties d'une extrémité sont son adresse native.

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3139h/s3139h.ts`

- La DAP côté écran est le gabarit S3139h (Cerfa 11575*08) de la demande d'accord préalable ;
  elle sert aussi à la demande d'examen d'un transport à l'étranger. Ses trois volets, pages
  2, 3 et 4, sont portés ensemble par chaque champ natif ; le texte médical et le centre de
  référence n'ont de champ que page 2, le volet médical.
- Les noms des champs et leurs états d'export sont ceux du gabarit. Une case partagée par
  des cellules qui peuvent se cocher ensemble est dessinée (`drawnBox`). Chaque case suit son
  libellé imprimé, et deux champs l'inversent : `rap acc` (`Oui`/`non`) désigne « non »/« oui
  » de l'accident causé par un tiers ; `sit` (`non`/`ald`) désigne « ALD exonérante »/« ALD
  non exonérante ».
- Ce que le remplissage laisse vide : bénéficiaire hors son adresse, organisme, assuré,
  prescripteur, structure (aucune source fiable) ; `acc`, `ac ad`, `motif`, `date avis`,
  `date avis ad` (à la caisse, pages 2 et 3) ; `raison soc`, `adresse`, `num ident`, `fait à`,
  `date fait` (au transporteur, page 4).
- Un widget sans état d'export valide voit sa marque dessinée.
- Les identifiants de `champs-typographiques.json` (ANA22-03) y sont ceux du document : les
  deux parties d'une extrémité sont son adresse native.

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3141/s3141.ts`

- Le S3141 côté écran est le gabarit de la prescription de transport d'une permission de
  sortie, pour un patient de moins de 20 ans (Cerfa 3141). Les noms des champs et leurs
  états d'export sont ceux du gabarit (`MAPPING_ACROFORM_GABARITS.json`).
- Ce que le remplissage laisse vide : bénéficiaire hors son adresse, assuré, prescripteur,
  structure (aucune source fiable) ; `adresse`, `dat fait le`, `fait lieu`, `num ident
  transport`, `pério traj`, `raison sociale` (« hors remplissage » pour l'éditeur) ; toute
  rubrique médicale (le S3141 n'en a pas, COR-10).
- La case de l'accident causé par un tiers suit le libellé imprimé, pas l'état d'export : le
  gabarit imprime « non » puis « oui », mais nomme `Oui` la case de gauche et `non` celle de
  droite. Suivre les états cocherait « non » pour un accident causé par un tiers. L'éditeur
  renomme plutôt les états dans sa copie (`remplir-tiers-s3141.mjs`) ; le cerfa sort aplati,
  et seule la case visible compte.
- Les identifiants de `champs-typographiques.json` (ANA22-03) y sont ceux du document : les
  deux parties d'une extrémité sont son adresse native.

## `apps/simulateur-eligibilite/front/models/fake/bon-de-commande.ts`

- Le gabarit du bon de commande range les trois accompagnements sous un même nom de champ,
  `acc` : comme les cases groupées de la DAP, ils se marquent par un dessin. Les instructions
  sont un texte strict, relu sous la dernière question du complément : s'il ne tient pas, le
  client le raccourcit avant le bon. Le nom du client n'a pas de champ : il se dessine dans
  son cadre.

## `apps/simulateur-eligibilite/front/models/fake/r2.tsx`

- La façon de servir de la commande est retenue : la grande tasse ou le verre glacé s'ils sont
  demandés, la tasse sinon. Une commande vide n'a pas choisi sa façon de servir.
- Une cible indéfinie n'est pas une décision : elle ne s'affiche ni comme un « oui », ni
  comme un « non ».

## `apps/simulateur-eligibilite/front/container.ts`

- Le choix du prescripteur se demande au CMS dès la création de Matomo et du journal, qui
  le partagent ensuite.
- Matomo ne mesure qu'en build de production, ou en local sur demande (`configFromEnv`). Il
  ne charge `matomo.js` qu'une fois le suivi accepté.

## `apps/simulateur-eligibilite/front/main.tsx`

- C'est le seul fichier qui importe à la fois le socle et un modèle, et le seul qui les
  nomme. Un modèle se charge à la demande : le premier pendant l'écran de rattachement, ce
  qui le laisse hors du chunk d'entrée.
- Le thème est clair par défaut ; c'est celui de la page qui embarque l'app, qui le transmet
  dès qu'on le lui demande puis à chaque changement.
- Le premier modèle s'ouvre au démarrage. À plusieurs, on peut en changer depuis les
  developer tools, donc en local seulement.

## `apps/simulateur-eligibilite/vite.config.ts`

- La version livrée est celle que `package.json` déclare, celle que porte le tag
  `simulateur-eligibilite@<version>` et vers laquelle renvoie le pied de page. Aucun repli :
  une version fausse vaudrait moins qu'un build qui s'arrête, et `package.json` est là par
  construction.
- Le pied de page affiche la version livrée et le commit déployé, figés à la construction :
  le navigateur n'a aucun moyen de les découvrir.
- En dev, l'API (référentiel et contexte) est servie par le backend Express sur le port
  3000 ; Vite proxifie `/api` pour reproduire le same-origin de la production.
- `enableIframePageLoading` est activé parce que happy-dom 21 ne charge plus la page d'une
  iframe sans qu'on le demande. Les tests du dialogue avec la page hôte créent une iframe
  vide et ne chargent rien du réseau.
- Le délai de test est porté à 30 s : les parcours à l'écran prennent plusieurs secondes, et
  davantage sur une machine chargée, alors que les 5 s par défaut les faisaient échouer au
  hasard.
- `isolate: false` fait partager leurs modules aux fichiers d'un même worker : le moteur des
  règles et le graphe de décision ne se reconstruisent pas à chaque fichier. En échange,
  chaque test défait ce qu'il pose hors de lui (horloge, stockage, adresse de la page).
- En local, `maxWorkers: 3` évite qu'un worker par thread ne fige le poste et ralentisse
  chaque test. La CI garde le défaut de Vitest.
- `SOURCE_VERSION`, posé par Scalingo, est la seule source fiable en production, où le dépôt
  n'est pas forcément présent. En local et en CI, `git` répond ; ailleurs, le commit vaut
  `inconnu` plutôt qu'une fausse valeur.

## `apps/simulateur-eligibilite/playwright.config.ts`

- Les parcours en navigateur réel (`pnpm test:navigateur`) font tourner le simulateur
  construit, servi par son serveur et embarqué en iframe dans une page d'une autre origine,
  sous Chromium et WebKit. Vitest et happy-dom éprouvent la logique à l'écran, mais ne disent
  rien de ce qu'un vrai navigateur refuse à une iframe : c'est ce que ces parcours vérifient,
  et rien d'autre.
- Aucune reprise n'est configurée : un parcours qui échoue une fois sur deux est un défaut.
- `pnpm test:navigateur` construit le front avant de lancer ces parcours.

## `apps/simulateur-eligibilite/tooling/generer-modules-docs.ts`

- Les index se chargent par Vite : ceux de l'écran réexportent des composants React, que
  Node seul ne sait pas lire. Le DSFR s'importe par dossier (`./fr`), ce que Node refuse
  aussi : Vite le lit.

## `apps/simulateur-eligibilite/tooling/module-ecarts.ts`

- Un import au fond d'un module compte pour le module le plus haut qui le contient sans
  contenir celui-ci.
- L'index est exclu de la détection des dépendances : il importe la classe du voisin pour
  la nommer dans `uses`, ce qui ne prouve pas que le module en dépend.
- Une notion propre du module dépendant d'un sous-module est un fichier à lui, hors de son
  index, qui exporte une classe et importe ce sous-module.

## `apps/simulateur-eligibilite/tooling/module-readme.ts`

- Le schéma d'un module le représente comme une grande boîte : ses sous-modules et ses
  notions propres dedans, les modules voisins et les paquets dont il dépend dehors. Un
  module sans rien dedans est une boîte simple.

## `apps/simulateur-eligibilite/tooling/modules-docs.ts`

- L'inventaire des modules se fait d'après la classe `Module` que chaque `index.ts` déclare
  (ADR-0043). Ce fichier n'écrit rien : `generer-modules-docs.ts` écrit, et un test compare.
- Les modules se rangent par leur classe, parce que c'est par elle qu'un module en nomme un
  autre. La classe de base se charge par la même porte que les index, sans quoi `instanceof`
  comparerait deux copies du même fichier.
- Le schéma laisse de côté une référence à une classe qui n'est pas un module déclaré ;
  `ecartsDe` la signale.

## `apps/simulateur-eligibilite/tooling/module-sources.ts`

- `@scope/nom/sous-chemin` et `nom/sous-chemin` désignent le paquet seul.

## `apps/simulateur-eligibilite/tooling/regles-publicodes.ts`

- Les règles passent du YAML de l'éditeur (`rules/regles.publicodes`) à un JSON
  (`rules/regles.json`) importé tel quel par le navigateur et Node : aucun analyseur YAML ne
  part dans le bundle, et le métier se charge hors de Vite.
- Il écrit aussi le graphe de décision (`rules/regles.graphe.json`) : ce que vaut chaque
  règle pour chaque façon dont ses faits valent oui, non ou rien. Un nœud par ligne, pour
  qu'une livraison se lise dans le diff.
- Les deux JSON sont versionnés : le typecheck, les tests et le serveur les trouvent sans
  étape préalable. Un test vérifie qu'ils disent les mêmes règles que le YAML
  (`tests/model/regles-a-jour.test.ts`), et `pnpm regles` les recalcule après une livraison.

## `apps/simulateur-eligibilite/tooling/verifier-bundle.ts`

- Les marqueurs cherchés dans le chunk d'entrée y révèlent ce qui devait se charger à la
  demande : `pdf-lib` (~400 ko, import dynamique), `modern-screenshot` (la feuille à remettre
  pour son PDF, l'écran des seeds, un developer tool, les modèles chargés pendant le
  rattachement), l'énoncé d'une question (présent seulement dans le modèle de démonstration),
  un nom de fait (seulement dans les règles du modèle de l'éditeur) et le schéma des textes
  de R2 (seulement dans leur catalogue). Un import statique mal placé les ferait télécharger
  à chaque prescripteur sans rien casser.
- Le marqueur des seeds est le premier identifiant de chaque catalogue, un par modèle. Un
  libellé ne convient pas : « Seeds » est aussi le texte du bouton d'`App`, présent à bon
  droit dans le chunk d'entrée, alors qu'un identifiant de seed n'existe que dans un
  catalogue. Le lire ici évite de pointer une seed supprimée.
