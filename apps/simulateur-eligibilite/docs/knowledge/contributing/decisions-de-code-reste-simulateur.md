# Décisions de code — reste du simulateur

Ce que ni un nom ni un test ne peuvent porter : une contrainte de l'éditeur, de la
plateforme, d'un navigateur ou d'un paquet. Une section par fichier source d'origine.

## `apps/simulateur-eligibilite/server/configuration.adapter.ts`

- Scalingo pose `APP` et `CONTAINER_VERSION`, qui distinguent production et préproduction
  dans le journal, et `NODE_ENV=production`, seul signal d'un déploiement.

## `apps/simulateur-eligibilite/server/api-guard.middleware.ts`

- Les limites d'écriture restent larges parce qu'un hôpital met beaucoup de postes derrière
  une même IP. La sonde dispose de dix appels par minute, pour deux sondes et un essai à la
  main ; la lecture, de 120, parce qu'un tableau de bord qui rattrape l'historique enchaîne
  les pages.
- La lecture des diffusions dispose de dix appels par minute, comme la sonde : le dashboard
  garde la liste en cache 30 minutes, une minute après un échec, et n'appelle donc qu'une fois
  par minute au plus ; le reste laisse relancer le dashboard et essayer à la main.
- Scalingo place un routeur devant l'app : `trust proxy` vaut 1, l'IP du client étant la
  dernière que le routeur ajoute à `X-Forwarded-For`.

## `apps/simulateur-eligibilite/server/grist/grist-api.client.ts`

- Un appel a un délai maximal de 10 s : Grist répond d'ordinaire en moins d'une seconde, et
  dix secondes laissent passer un document chargé tout en rendant la main avant que le
  navigateur n'abandonne.

## `apps/simulateur-eligibilite/server/postgres/postgres.client.ts`

- Scalingo pose `sslmode=prefer` dans l'URL. `pg` 8 le lit comme `verify-full` et
  refuserait le certificat de l'addon ; `uselibpqcompat=true` rétablit le sens de libpq :
  connexion chiffrée, sans vérifier le certificat, dans le réseau de Scalingo.

## `apps/simulateur-eligibilite/server/journal/jeton-de-lecture.vo.ts`

- Le jeton est comparé par empreintes SHA-256 de taille fixe, pour que la comparaison prenne
  le même temps qu'il soit proche ou non.

## `apps/simulateur-eligibilite/shared/analytics/analytics-event.constants.ts`

- `SCHEMA_VERSION` est la version de nos compléments au contrat, indépendante de celle de
  l'éditeur ; la 5 ouvre les types et champs que 10.2.2 connaissait déjà (`question_hidden`,
  `page_validated`, `navigation_clicked`, `simulation_resumed`, `lifecycle_version`,
  `inactivity_ms`).

## `apps/simulateur-eligibilite/shared/analytics/contract-rule.vo.ts`

- Les règles croisées reprennent les 26 conditions (`allOf`) du schéma de l'éditeur, dans son
  ordre et sous son numéro.

## `apps/simulateur-eligibilite/shared/analytics/typographic-fields.constants.ts`

- La liste est recopiée de `analytics/champs-typographiques.json` de l'éditeur, sous la forme
  `<support>.<champ>`.

## `apps/simulateur-eligibilite/front/models/eligibilite/avis.ts`

- L'adresse et le libellé de l'avis reprennent le questionnaire Grist de l'équipe, du § 2.3
  de `REFERENTIEL/03` (v10.1.4, COR-13 de la v10.1.3).

## `apps/simulateur-eligibilite/front/models/eligibilite/index.ts`

- `printLabel` et `downloadLabel` sont ceux de `CONTRAT_RENDU_DOCUMENTAIRE.json`.

## `apps/simulateur-eligibilite/front/models/eligibilite/indicateur-ald.ts`

- Q1.3.b, le lien du soin avec l'ALD, est un sous-champ de Q1.3 et n'ajoute aucune question
  (REFERENTIEL/03, QST-ALD-LIEN-001).

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/components/illustrations-des-modes.service.ts`

- Les dessins des trois modes viennent des gabarits de l'éditeur (v10.1.2), allégés en WebP.


## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/refusee/FicheNegative.tsx`

- Ni cartes ni encadré bleu (TS1014-J05) : ce que l'Assurance Maladie ne rembourse pas, puis
  les règles de la prescription et le « Le saviez-vous ? ».

## `apps/simulateur-eligibilite/front/models/eligibilite/r2/layouts/refusee/page.tsx`

- Une fiche négative ne restitue aucune portion du trajet ; son titre de prescripteur dit le
  refus, en rouge foncé (TS1014-J05).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/r3.tsx`

- Les gabarits sont ceux de `formulaires/` de l'éditeur (v10.1.3), repris à l'octet près.

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/rubriques/texte-medical.ts`

- Les trois phrases de relecture sont celles de l'éditeur (carte « Relire et modifier les
  éléments d'ordre médical en fin de P3 »).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/rubriques/urgence.ts`

- La précision est un texte strict (T06, R04) : sur une ligne, en 8 pt, ou le prescripteur la
  raccourcit en Q3.5, dont le compteur retient « Suivant » ; le gabarit de la PMT n'a pas de
  champ pour elle, elle s'y dessine, et son nom comme les mots qui la décrivent viennent de
  l'éditeur (`editeur-urgence.mjs`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3138g/s3138g.ts`

- La PMT est le gabarit S3138g (Cerfa 11574*07) ; le texte médical et le centre de référence
  n'ont de champ que page 3, le volet médical.
- « autres (précisez) : » tient sur une ligne par volet : une seconde passerait sur le titre
  de la rubrique suivante. La place est celle que l'éditeur mesure, 220 points moins un point
  de marge de chaque côté (`urgence-document.mjs`).

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3139h/s3139h.ts`

- La DAP est le gabarit S3139h (Cerfa 11575*08) ; elle sert aussi à la demande d'examen d'un
  transport à l'étranger, et le texte médical n'a de champ que page 2, le volet médical.

## `apps/simulateur-eligibilite/front/models/eligibilite/r3/s3141/s3141.ts`

- Le S3141 est le gabarit de la prescription de transport d'une permission de sortie, pour un
  patient de moins de 20 ans (Cerfa 3141). La case du tiers suit le libellé imprimé, pas
  l'état d'export, parce que le gabarit imprime « non » puis « oui » mais nomme `Oui` la case
  de gauche ; l'éditeur renomme les états dans sa copie (`remplir-tiers-s3141.mjs`).

## `apps/simulateur-eligibilite/vite.config.ts`

- La version livrée et le commit déployé sont figés à la construction : le navigateur n'a
  aucun moyen de les découvrir.
- `enableIframePageLoading` est activé parce que happy-dom 21 ne charge plus la page d'une
  iframe sans qu'on le demande. Les tests du dialogue avec la page hôte créent une iframe
  vide et ne chargent rien du réseau.
- `SOURCE_VERSION`, posé par Scalingo, est la seule source fiable en production, où le dépôt
  n'est pas forcément présent. En local et en CI, `git` répond ; ailleurs, le commit vaut
  `inconnu` plutôt qu'une fausse valeur.

## `apps/simulateur-eligibilite/playwright.config.ts`

- Les parcours en navigateur réel font tourner le simulateur construit, servi par son serveur
  et embarqué en iframe dans une page d'une autre origine, sous Chromium et WebKit : ils
  vérifient ce qu'un vrai navigateur refuse à une iframe, que Vitest et happy-dom ne disent
  pas.
- Aucune reprise n'est configurée : un parcours qui échoue une fois sur deux est un défaut.

## `apps/simulateur-eligibilite/tooling/generer-modules-docs.ts`

- Le DSFR s'importe par dossier (`./fr`), ce que Node refuse aussi : Vite le lit.

## `apps/simulateur-eligibilite/tooling/verifier-bundle.ts`

- Le marqueur des seeds est le premier identifiant de chaque catalogue, un par modèle :
  « Seeds » est aussi le texte du bouton d'`App`, présent à bon droit dans le chunk d'entrée,
  alors qu'un identifiant de seed n'existe que dans un catalogue.
