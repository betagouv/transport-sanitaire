# Décisions de code : datahub, cli, dashboard, tooling

Ce que le code de ces apps ne dit pas de lui-même, et qui se perdrait avec ses
commentaires. Le métier de l'ETL est dans
[`apps/datahub/docs/knowledge/domain/etl-part-plateformes.md`](../../../apps/datahub/docs/knowledge/domain/etl-part-plateformes.md),
les livrables dans [`apps/datahub/spec/`](../../../apps/datahub/spec/) : ces pages
font autorité et ne sont pas reprises ici.

## apps/dashboard/libelles-journal.js

- Les identifiants du journal sont stables : ce fichier les traduit en libellés
  fixes.

## apps/dashboard/server/serveur.mjs

- Le dashboard utilise `pg` directement, pour démarrer avec les seules
  dépendances de son workspace.

## apps/dashboard/server/journal/dimensions.mjs

- Le référentiel public ne donne que des libellés actuels ; les dates de
  déploiement viennent de `diffusions.mjs`.

## apps/dashboard/server/journal/diffusions.mjs

- La liste datée des établissements déployés vient de la route de lecture du
  simulateur, sous le jeton du journal : le dashboard ne lit pas Grist et ne
  connaît pas le schéma du référentiel. La route écarte déjà le parent
  technique de la liste.
- La liste est lue une fois par période figée, puis gardée dans la période :
  toutes les cartes d'une même période lisent la même liste.
- La période figée ne garde de la liste que les établissements de la barre de
  filtres, choisis seuls ou par leurs services : la base d'adoption suit la
  sélection, comme le numérateur. Un filtre de version ou d'intention ne
  retire aucun établissement de la base.
- Un identifiant de service seul ne dit pas son établissement : la période
  figée le retrouve par les paires établissement et service du catalogue, que
  le journal a observées.
- Un filtre demandé reste appliqué même s'il ne désigne aucun établissement :
  un service jamais observé, ou une clé de service illisible, vide la base. Sur
  un journal couvert, A01 à A03 valent alors 0 sur 0, « Non calculable ». Le
  filtre se teste sur la liste demandée, jamais sur la liste traduite, qui
  peut être vide.
- Sans liste, un taux d'adoption n'a pas de base : la page affiche le nombre
  d'établissements observés et « Indisponible » pour la base et la part.

## apps/dashboard/server/journal/etablissements-tableaux.mjs

- Quand la liste se lit, A08 et A16 ajoutent une ligne à zéro pour chaque
  établissement de la base d'adoption, donc filtré comme elle, qui n'a aucune
  simulation dans la période. Cette ligne n'a pas de service : la liste datée
  ne date que les établissements. A09 et A11 n'en ont pas, leur base est faite
  d'événements observés.
- Le libellé d'un établissement déployé jamais observé vient du référentiel
  public, lu au moment de figer la période ; le filtre Établissement de la
  barre ne le propose toujours pas.

## apps/dashboard/server/journal/etablissements-mesures.mjs

- Le dashboard écarte lui-même le parent technique `11`, qui porte les cadres
  Libéral, Assurance Maladie et Autre, de toute la page Établissements, pas
  seulement de la liste datée : ses simulations n'y comptent ni au numérateur
  ni à la base. Elles restent dans les volumes globaux.
- `11` est répété ici et dans `etablissements-retention.mjs`, comme dans le
  simulateur : le dashboard n'importe rien du simulateur (QUAL-008).

## apps/dashboard/server/journal/references-issues-vehicules.mjs

- Les couples issue/motif viennent des attentes du modèle et des branches de
  `target_reason_code` des versions 10.2.2 et 10.2.3 ; le journal complète les
  motifs observés.

## apps/dashboard/server/journal/cycle.mjs

- Le cycle d'une simulation se calcule à la lecture du journal, R12 comprise :
  ni l'API du journal ni le simulateur ne qualifient une simulation (ADR-0014).
- Le seuil d'inactivité et son identifiant vivent dans `regle-r12.json`, à côté
  du calcul : changer le seuil change l'identifiant de la règle, et le résultat
  du calcul dit celle qu'il applique.
- Une clôture d'inactivité s'écrit avant l'événement qui la reprend, datée de la
  dernière activité réelle plus le seuil : l'historique garde la clôture
  annulée, la dernière activité qui la précède et la reprise.
- Ce module applique le contrat normatif REFERENTIEL/07, ANALYTICS : ni texte ni
  compteur médical.

## apps/dashboard/server/recette/comparer-les-seuils.mjs

- La comparaison rejoue le même journal au même arrêt avec les seuils de 10, 15
  et 30 minutes, et ne sort que des agrégats : aucune ligne par simulation. La
  date d'arrêt est obligatoire.
- Chaque parcours passe la qualification du dashboard avant les trois calculs :
  schéma lu, contrat, modèle qualifié et séquence complète. Un parcours écarté
  est compté dans la couverture, jamais dans le dénominateur.
- Une pause reprise ne compte que sous un seuil inférieur ou égal à sa durée :
  c'est ce qui rend les trois seuils comparables.
- Le recul part du premier parcours analysé, et la couverture du premier signe
  observé : une journée sans simulation mais avec signe de vie reste couverte.
- Les seuils comparés ne sont pas des règles déployées : `regle-r12.json` reste
  la référence, et changer ce seuil de référence est un arbitrage produit.

## apps/datahub/src/01-extract/adapteurs/xlsx.ts

- Le build ESM de SheetJS ne câble pas `fs` : sans `set_fs` à l'import, toute
  lecture de fichier xlsx échoue.

## apps/datahub/src/03-reconcile/reconcile.ts

- Aucun code du référentiel n'est à la fois juridique et site d'un autre :
  rendre son entité juridique à un code déclaré est sans risque de confusion.

## apps/datahub/src/05-publish/grist.ts

- Les vues Grist référencent la table et les valeurs, pas les rowId : remplacer
  tout le contenu ne casse rien.

## apps/datahub/src/fetch-ght.ts

- Certaines ressources JSON de data.gouv portent un titre en « .xml » (doublons
  mal étiquetés) : le titre doit finir par `.json`.
