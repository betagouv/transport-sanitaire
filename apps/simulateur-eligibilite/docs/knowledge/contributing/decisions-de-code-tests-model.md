# Décisions de code — tests du modèle

Ce que ces tests ne disent ni par leur nom ni par leur code. Les identifiants
d'un cas (`D27`, `TS1018-01`) sont ceux de l'éditeur : c'est sous ce nom qu'un
désaccord se remonte. Le cadre du livrable est dans
[`livrable-de-l-editeur.md`](../../domain/livrable-de-l-editeur.md).

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/oracle.test.ts

Écart connu : D27 suit R31 (v10.2.1), l'étranger sans motif va vers la caisse,
alors que l'oracle du paquet attend encore `ISSUE_DAP_ETRANGER_A_EXAMINER`.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiche-accord-prealable.test.tsx

Les aperçus PDF de l'éditeur font foi ; ses aperçus HTML sont réécrits par un
script et ne fixent pas le contrat.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/trace-du-resultat.test.ts

L'oracle de la v10.1.0 (`exemples-traces-dix-issues.json`) donne à toutes ses
traces `permissionRepeated: null` et `segments.ground: true` : valeurs de ses
fixtures, non des réponses.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/s3141-rempli.test.ts

La reprise en Q3.6 de l'éditeur (`DOC-S3141-REPRISE-TIERS-20261113`) n'a rien à
rattraper : Q1.3 se pose dans tous les parcours avant le verrou.
