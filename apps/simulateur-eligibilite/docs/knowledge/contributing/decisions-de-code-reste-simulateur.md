# Décisions de code — reste du simulateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/server/configuration.adapter.ts`

- `JOURNAL_READ_TOKEN` doit compter au moins 32 caractères pour ne pas se deviner ;
  `openssl rand -hex 32` en produit un.
- `APP` est posé par Scalingo : il distingue la production de la préproduction dans le
  journal sans ajouter de variable.
- `CONTAINER_VERSION` est posé par Scalingo ; une valeur qui n'a pas la forme d'un commit
  vaut `inconnu` plutôt qu'une valeur fausse.
- `NODE_ENV=production`, posé par Scalingo, est le seul signal qui distingue un
  déploiement d'un poste de développement.

## `apps/simulateur-eligibilite/server/app.ts`

- Les tests construisent `creerApp` sur le snapshot et un journal en mémoire, sans mock :
  le conteneur est leur seule couture.
- Une route inconnue sous `/api` rend un 404 JSON ; sans quoi le repli SPA servirait
  `index.html`.

## `apps/simulateur-eligibilite/server/api-guard.middleware.ts`

- L'app est publique et anonyme : un script refait ce que fait le navigateur. La garde
  rend donc l'abus coûteux et borne ses dégâts plutôt que de prétendre filtrer les
  clients.
- Un POST venu d'une autre origine est refusé ; sans en-tête `Origin` (script, `curl`),
  il passe et seule la limite de débit le borne.
- Les limites d'écriture restent larges parce qu'un hôpital met beaucoup de postes
  derrière une seule IP.
- La sonde du signe de vie lit le journal à chaque appel : dix appels par minute, de quoi
  faire tourner deux sondes et un essai à la main. La lecture du journal a sa propre
  limite (120/min), parce qu'un tableau de bord qui rattrape l'historique enchaîne les
  pages.
- Scalingo place un routeur devant l'app : `trust proxy` vaut 1, l'IP du client étant la
  dernière que le routeur ajoute à `X-Forwarded-For`.

## `apps/simulateur-eligibilite/server/server.ts`

- Une configuration invalide en production est une erreur d'exploitation : le serveur sort
  sur le message, sans trace de pile, avec un code non nul, pour que la plateforme voie
  l'échec du déploiement.

## `apps/simulateur-eligibilite/server/grist/grist-api.client.ts`

- Le client ne connaît pas le métier : les noms de tables et de colonnes lui sont passés
  par les adaptateurs.
- Un appel a un délai maximal de 10 s : Grist répond d'ordinaire en moins d'une seconde,
  et dix secondes laissent passer un document chargé tout en rendant la main avant que le
  navigateur n'abandonne.
- `cellText` traite une cellule comme du texte parce que Grist renvoie des nombres ou des
  chaînes selon le type de la colonne.

## `apps/simulateur-eligibilite/server/postgres/postgres.client.ts`

- Les adaptateurs ne voient que `Sql`, une requête paramétrée que PGlite, la base des
  tests, respecte aussi ; seul ce fichier importe `pg`.
- Scalingo pose `sslmode=prefer` dans l'URL. `pg` 8 le lit comme `verify-full` et
  refuserait le certificat de l'addon ; `uselibpqcompat=true` rétablit le sens de libpq :
  connexion chiffrée, sans vérifier le certificat, dans le réseau de Scalingo.

## `apps/simulateur-eligibilite/server/rattachement/referentiel-grist.adapter.ts`

- `etabId` et `serviceId` sont des `Id2`, mais une colonne de référence stocke le rowId
  Grist : il faut convertir l'`Id2` en rowId avant de filtrer.

## `apps/simulateur-eligibilite/server/journal/cached-referentiel.adapter.ts`

- Dix minutes bornent la durée pendant laquelle un id retiré reste reconnu, ou un nom
  corrigé reste l'ancien.

## `apps/simulateur-eligibilite/server/journal/check-alive.usecase.ts`

- La sonde lit aussi le signe de vie de l'heure précédente : au début d'une heure, celui
  de l'heure en cours n'est pas encore écrit.

## `apps/simulateur-eligibilite/server/journal/journal.controller.ts`

- Un journal qui ne répond pas répond 503, comme un signe de vie qui manque : la sonde
  alerte dans les deux cas.

## `apps/simulateur-eligibilite/server/journal/journal-reading.controller.ts`

- Le jeton est comparé par empreintes SHA-256 de taille fixe, pour que la comparaison
  prenne le même temps qu'il soit proche ou non.

## `apps/simulateur-eligibilite/server/journal/postgres-journal.adapter.ts`

- Une création de tables qui échoue est retentée à la requête suivante.

## `apps/simulateur-eligibilite/server/journal/report-alive.usecase.ts`

- Une heure sans signe de vie ressort « indisponible », pas « zéro » ; si le journal
  n'écrit plus, le signe de vie manque aussi.

## `apps/simulateur-eligibilite/shared/rattachement-saisi.vo.ts`

- `serviceEstAutre` est renseigné par le front, seul à connaître le libellé de l'entrée
  « Autre » : la complétude peut exiger `serviceLibre` sans relire Grist.

## `apps/simulateur-eligibilite/shared/analytics/analytics-event.constants.ts`

- `SCHEMA_VERSION` est la version de nos compléments au contrat ; la 5 ouvre les types et
  champs que 10.2.2 connaissait déjà (`question_hidden`, `page_validated`,
  `navigation_clicked`, `simulation_resumed`, `lifecycle_version`, `inactivity_ms`).

## `apps/simulateur-eligibilite/shared/analytics/contract-rule.vo.ts`

- Les règles croisées reprennent les 26 conditions (`allOf`) du schéma de l'éditeur, dans
  son ordre et sous son numéro.

## `apps/simulateur-eligibilite/shared/analytics/typographic-fields.constants.ts`

- La liste est recopiée de `analytics/champs-typographiques.json` de la v10.2.2, sous la
  forme `<support>.<champ>`.

## `apps/simulateur-eligibilite/shared/rattachement-du-referentiel.vo.ts`

- Une saisie libre non enregistrée garde l'établissement des listes s'il y en a un, jamais
  l'id de l'entrée « Autre ».

## `apps/simulateur-eligibilite/front/models/eligibilite/avis.ts`

- L'adresse et le libellé de l'avis reprennent le questionnaire Grist de l'équipe, du
  § 2.3 de `REFERENTIEL/03` (v10.1.4, COR-13 de la v10.1.3).

## `apps/simulateur-eligibilite/front/models/eligibilite/index.ts`

- `printLabel` et `downloadLabel` sont ceux de `CONTRAT_RENDU_DOCUMENTAIRE.json`.

## `apps/simulateur-eligibilite/front/models/eligibilite/indicateur-ald.ts`

- Q1.3.b, le lien du soin avec l'ALD, est un sous-champ de Q1.3 et n'ajoute aucune question
  (REFERENTIEL/03, QST-ALD-LIEN-001).

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/illustrations-des-modes.service.ts`

- Les dessins des trois modes viennent des gabarits de l'éditeur (v10.1.2), allégés en
  WebP. Le catalogue les range dans cet ordre : véhicule personnel ou transports en commun,
  VSL ou taxi conventionné, ambulance.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/page-de-la-fiche.tsx`

- Le texte de l'avis se termine par une espace, pour que le courriel le suive.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/textes-de-l-editeur.service.ts`

- La promesse est la même à chaque appel, pour qu'un composant la lise avec `use()` sans la
  recréer. Elle ne rejette jamais : un échec est oublié, pour que l'affichage suivant
  retente le chargement.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/acceptee/FichePositive.tsx`

- Les étapes de la partie terrestre sont à part des consignes de l'accord préalable (R01),
  et les blocs d'une étape ne changent jamais d'ordre.

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/orientee/page.tsx`

- Les cinq issues orientées n'ont pas de fiche patient ; leur page porte le nom de page du
  gabarit de l'éditeur (TS1014-TERMINOLOGIE-PRESCRIPTEUR).

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/refusee/FicheNegative.tsx`

- Ni cartes ni encadré bleu (TS1014-J05) : ce que l'Assurance Maladie ne rembourse pas,
  puis les règles de la prescription et le « Le saviez-vous ? ».

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/refusee/page.tsx`

- Une fiche négative ne restitue aucune portion du trajet ; son titre de prescripteur dit
  le refus, en rouge foncé (TS1014-J05).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/r3.tsx`

- Les gabarits sont ceux de `formulaires/` de la v10.1.3, à l'octet près
  (`PROVENANCE_FORMULAIRES.json`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/rubriques/texte-medical.ts`

- Les trois phrases de relecture sont celles de l'éditeur (carte « Relire et modifier les
  éléments d'ordre médical en fin de P3 »).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/rubriques/urgence.ts`

- La précision est un texte strict (T06, R04) : sur une ligne, en 8 pt, ou le prescripteur
  la raccourcit en Q3.5, dont le compteur retient « Suivant ». Le gabarit de la PMT n'a pas
  de champ pour elle : elle s'y dessine.
- Le nom de la précision à l'écran et les mots qui la décrivent viennent de l'éditeur
  (`editeur-urgence.mjs`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3138g/s3138g.ts`

- La PMT est le gabarit S3138g (Cerfa 11574*07) ; le texte médical et le centre de
  référence n'ont de champ que page 3, le volet médical.
- « autres (précisez) : » tient sur une ligne par volet : une seconde passerait sur le titre
  de la rubrique suivante. La place est celle que l'éditeur mesure, 220 points moins un
  point de marge de chaque côté (`urgence-document.mjs`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3139h/s3139h.ts`

- La DAP est le gabarit S3139h (Cerfa 11575*08) ; elle sert aussi à la demande d'examen d'un
  transport à l'étranger, et le texte médical n'a de champ que page 2, le volet médical.
- Une case partagée par des cellules qui peuvent se cocher ensemble est dessinée
  (`drawnBox`) ; deux champs inversent leur état d'export, `rap acc` (« Oui »/« non ») et
  `sit` (« non »/« ald »).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3141/s3141.ts`

- Le S3141 est le gabarit de la prescription de transport d'une permission de sortie, pour
  un patient de moins de 20 ans (Cerfa 3141).
- La case du tiers suit le libellé imprimé, pas l'état d'export : le gabarit imprime « non »
  puis « oui », mais nomme `Oui` la case de gauche. L'éditeur renomme les états dans sa
  copie (`remplir-tiers-s3141.mjs`), et le cerfa sort aplati.

## `apps/simulateur-eligibilite/front/models/fake/bon-de-commande.ts`

- Le gabarit range les trois accompagnements sous un même nom de champ, `acc` : comme les
  cases groupées de la DAP, ils se marquent par un dessin. Le nom du client n'a pas de
  champ : il se dessine dans son cadre.

## `apps/simulateur-eligibilite/front/container.ts`

- Le choix du prescripteur est demandé au CMS dès la création de Matomo et du journal, qui
  le partagent ensuite.

## `apps/simulateur-eligibilite/front/main.tsx`

- Le thème est clair par défaut ; c'est celui de la page qui embarque l'app, transmis dès
  qu'on le lui demande puis à chaque changement.

## `apps/simulateur-eligibilite/vite.config.ts`

- Le pied de page affiche la version livrée et le commit déployé, figés à la construction :
  le navigateur n'a aucun moyen de les découvrir.
- En dev, l'API est servie par le backend Express sur le port 3000 ; Vite proxifie `/api`
  pour reproduire le same-origin de la production.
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

- Les parcours en navigateur réel font tourner le simulateur construit, servi par son
  serveur et embarqué en iframe dans une page d'une autre origine, sous Chromium et WebKit :
  ils vérifient ce qu'un vrai navigateur refuse à une iframe, que Vitest et happy-dom ne
  disent pas.
- Aucune reprise n'est configurée : un parcours qui échoue une fois sur deux est un défaut.

## `apps/simulateur-eligibilite/tooling/generer-modules-docs.ts`

- Le DSFR s'importe par dossier (`./fr`), ce que Node refuse aussi : Vite le lit.

## `apps/simulateur-eligibilite/tooling/module-ecarts.ts`

- L'index est exclu de la détection des dépendances : il importe la classe du voisin pour la
  nommer dans `uses`, ce qui ne prouve pas que le module en dépend.

## `apps/simulateur-eligibilite/tooling/modules-docs.ts`

- Les modules se rangent par leur classe, parce que c'est par elle qu'un module en nomme un
  autre. La classe de base se charge par la même porte que les index, sans quoi `instanceof`
  comparerait deux copies du même fichier.

## `apps/simulateur-eligibilite/tooling/regles-publicodes.ts`

- Les règles passent du YAML de l'éditeur à un JSON importé tel quel : aucun analyseur YAML
  ne part dans le bundle, et le métier se charge hors de Vite.
- Il écrit aussi le graphe de décision, un nœud par ligne, pour qu'une livraison se lise
  dans le diff.

## `apps/simulateur-eligibilite/tooling/verifier-bundle.ts`

- Les marqueurs cherchés dans le chunk d'entrée révèlent ce qui devait se charger à la
  demande : `pdf-lib`, `modern-screenshot`, l'énoncé d'une question, un nom de fait et le
  schéma des textes de R2. Un import statique mal placé les ferait télécharger à chaque
  prescripteur sans rien casser.
- Le marqueur des seeds est le premier identifiant de chaque catalogue, un par modèle :
  « Seeds » est aussi le texte du bouton d'`App`, présent à bon droit dans le chunk
  d'entrée, alors qu'un identifiant de seed n'existe que dans un catalogue.
