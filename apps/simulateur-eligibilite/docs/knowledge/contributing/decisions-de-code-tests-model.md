# Décisions de code — tests du modèle

Ce que ces tests ne disent ni par leur nom ni par leur code. Les identifiants
d'un cas (`D27`, `TS1018-01`) sont ceux de l'éditeur : c'est sous ce nom qu'un
désaccord se remonte. Le cadre du livrable est dans
[`livrable-de-l-editeur.md`](../../domain/livrable-de-l-editeur.md).

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/oracle.test.ts

Écart connu : D27 suit R31 (v10.2.1), l'étranger sans motif va vers la caisse,
alors que l'oracle du paquet attend encore `ISSUE_DAP_ETRANGER_A_EXAMINER`.

## apps/simulateur-eligibilite/tests/model/eligibilite/modele-aux-gabarits-du-disque.ts

Le navigateur de test ne sert pas les assets de l'app : les cerfas lisent leur
gabarit sur le disque, pour que le PDF se génère et que le texte de R3
s'affiche.

## apps/simulateur-eligibilite/tests/model/eligibilite/parcours.test.tsx

Ces tests ne vérifient que l'assemblage : conditions du modèle lues par le
formulaire, brouillon, avance automatique, blocages. Le moteur sans écran et
chaque mécanisme du socle ont leurs propres tests ; un parcours par mécanisme
de P2 suffit, la permission ayant les siens.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiche-accord-prealable.test.tsx

Les aperçus PDF de l'éditeur font foi ; ses aperçus HTML illustrent le contrat
sans le fixer, leur corps étant réécrit par un script.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/trace-du-resultat.test.ts

L'oracle de la v10.1.0 (`exemples-traces-dix-issues.json`) donne à toutes ses
traces `permissionRepeated: null` et `segments.ground: true` : ce sont les
valeurs de ses fixtures, non des réponses. Nos traces ne portent ces clés que
si une réponse les prouve ; la table `CAS` recopie donc l'oracle en nommant
chaque différence.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/s3141-rempli.test.ts

Q1.3 se pose dans tous les parcours avant le verrou : la reprise en Q3.6 de
l'éditeur (`DOC-S3141-REPRISE-TIERS-20261113`) n'a rien à rattraper.
