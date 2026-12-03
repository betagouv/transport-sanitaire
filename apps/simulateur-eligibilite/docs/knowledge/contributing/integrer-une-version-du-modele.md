# Intégrer une version du modèle

> La marche à suivre quand l'éditeur livre une version du modèle d'éligibilité :
> vérifier le paquet, lire son diff, découper, recopier, porter l'oracle,
> répondre à l'éditeur.

Les règles sont ailleurs :

| Ce qu'il faut savoir | Où |
|---|---|
| où ranger le paquet et nos notes, ce que le dépôt garde du paquet, ce qui fait foi, comment répondre à l'éditeur | [`livrable-de-l-editeur.md`](../domain/livrable-de-l-editeur.md) |
| où vit le modèle, ce qu'il a le droit d'importer | [ARCH-001](regles-d-architecture.md) |

Les chemins ci-dessous partent de `apps/simulateur-eligibilite/`, sauf `tmp/`,
qui est à la racine du dépôt. Le livrable se dépose dans
`tmp/<version>/package/`. Ce qu'on écrit sur la version va à côté, dans
`tmp/<version>/`.

Ce que les intégrations passées ont appris est [en bas de page](#précédents),
à lire au besoin.

## 1. Vérifier le paquet

```bash
cd tmp/<version>/package && sha256sum -c --quiet MANIFEST.sha256
```

Lis ensuite, dans cet ordre :

1. `README.md` du paquet ;
2. `GUIDE_DEVELOPPEUR_v<version>.md`, qui dit ce que l'application doit faire ;
3. `CHANGEMENTS_v<version>.json` et `tickets/`, qui disent ce qui a bougé et
   ce que l'éditeur répond à nos tickets.

## 2. Faire le diff

```bash
P=tmp/<précédente>/package V=tmp/<version>/package
M=apps/simulateur-eligibilite/core/models/eligibilite/rules
diff -u $M/regles.publicodes $V/transports-sanitaires.publicodes.v<version>.yaml
diff -u $M/catalogue-resultats.json $V/integration_resultats/catalogue-resultats.json
diff -rq $P $V | grep -v historique/
```

Le premier diff est, au caractère près, ce que la recopie va changer. Le
dernier liste les contrats et les gabarits qui ont bougé.

Pose au diff ces questions, et montre les réponses avant de coder :

| Question | Ce qu'elle touche |
|---|---|
| Quels faits entrent ou sortent ? | `faits/noms.constants.ts`, un fichier `.fait.ts` par fait sous `faits/` |
| Quelles cibles, ou quelles valeurs de cible, changent ? | `cibles/noms.constants.ts`, les fiches de R2 qui lisent `cible_issue_id` |
| Quel contrat réponses/faits change ? | le fichier `.fait.ts` du fait concerné, sous `faits/` |
| Quelles questions, options ou libellés changent ? | `questions/p1/`, `p2/`, `p3/` (`questions/qN-N.question.ts`, un fichier par question, avec ses options) |
| Quels textes de R2 changent ? | les attendus des tests `texte-*` de R2 |
| Quel gabarit de cerfa change ? | `front/models/eligibilite/r3/gabarits/`, et où chaque champ s'écrit dans `front/models/eligibilite/r3/s3138g/`, `s3139h/`, `s3141/` |
| Quelle valeur d'un cerfa change (le mapping) ? | `core/models/eligibilite/r3/s3138g.ts`, `s3139h.ts`, `s3141.ts` et `rubriques/` |

## 3. Découper

Une version s'intègre sous un ticket Notion, découpé en une ligne de sa liste à
cocher par PR. La première est
toujours la recopie : elle casse tout ce qui nomme le modèle, et rien n'est vert
tant qu'elle ne l'est pas. Chaque point du changelog qui change un comportement
mérite ensuite la sienne.

Le retour à l'éditeur est une ligne à part, qui ne bloque rien.

La livraison est un autre geste : [`livraisons.md`](../../../../../docs/knowledge/contributing/livraisons.md).

## 4. Recopier

```bash
V=tmp/<version>/package M=apps/simulateur-eligibilite/core/models/eligibilite/rules
cp $V/transports-sanitaires.publicodes.v<version>.yaml $M/regles.publicodes
cp $V/integration_resultats/catalogue-resultats.json $M/
printf '<version>\n' > $M/VERSION
cp $V/formulaires/*.pdf apps/simulateur-eligibilite/front/models/eligibilite/r3/gabarits/
cd apps/simulateur-eligibilite && pnpm regles
```

Puis mets à jour la version annoncée dans `apps/simulateur-eligibilite/README.md`
(« Entre deux modèles »).

## 5. Lire ce qui tombe

Chaque garde dit une chose précise. Lis son message avant de toucher au code.

| Ce qui échoue | Ce que ça veut dire |
|---|---|
| `tests/model/regles-a-jour.test.ts` | `pnpm regles` n'a pas été relancé |
| `tests/model/eligibilite/r2/catalogue-resultats.test.ts` | le catalogue, `VERSION` et le YAML ne sont pas de la même version, ou une issue n'a pas de texte |
| `tests/model/eligibilite/rules/declarations.test.ts` | un fait, une cible ou une valeur de cible ne sont plus ceux des règles |
| `tests/model/eligibilite/faits/catalogue-des-faits.test.ts` | un fait n'a pas son fichier sous `faits/`, ou l'inverse |
| `tests/model/eligibilite/cibles/oracle.test.ts` | un cas de l'oracle ne donne plus son issue, en faits |
| `tests/model/eligibilite/cibles/oracle-par-reponses.test.ts` | le même, par les réponses du questionnaire |
| `tests/model/conformite.test.ts` | une seed répond à une question disparue, ou ne donne plus ses cibles attendues |
| les tests `texte-*` de R2 | un texte du catalogue a changé : l'attendu le suit, mot pour mot |

## 6. Porter l'oracle

Les cas neufs des tests livrés vont dans `tests/model/eligibilite/cibles/`, sous leur
identifiant chez l'éditeur. En faits d'abord (`oracle.test.ts`, sur
`faits-de-l-oracle.ts`), puis en réponses quand le questionnaire sait les
produire (`oracle-par-reponses.test.ts`). Un cas qui ne se rejoue pas en
réponses le dit dans l'en-tête du fichier, avec sa raison.

Les seeds suivent : [README du simulateur](../../../README.md#tests).

## 7. Vérifier

Voir [`travailler-dans-le-depot.md`](../../../../../docs/knowledge/contributing/travailler-dans-le-depot.md#vérifier).

## 8. Répondre à l'éditeur

Écris le retour au moment où tu constates, pas de mémoire, dans
`tmp/<version>/retour-editeur/`. Sa forme est dans
[`livrable-de-l-editeur.md`](../domain/livrable-de-l-editeur.md)
§ « Répondre à l'éditeur ».

## Précédents

Ce que les intégrations de la v10 ont appris. C'est daté : à relire au besoin,
pas à suivre à la lettre. Le corps de chaque commit dit ce qui a changé et
pourquoi.

### Les commits

| Version | Commits | Ce qu'il faut en retenir |
|---|---|---|
| v10.0.2 | `ffc6e751` (#61), `6b013956` (#62) | le premier modèle de l'éditeur, posé en deux temps : le noyau, puis P0 et P1 |
| v10.1.1 | `22c75b7e`, `48abf421` (#126) | un refactor préalable sort les faits de l'oracle dans un fichier partagé ; la v10.1.0 est sautée, la v10.1.1 la contient |
| v10.1.2 | `b96ebed1` (#181) | le YAML ne bouge pas : seuls `VERSION` et le catalogue changent, et les corrections tiennent à l'écran |
| v10.1.3 | `35ee0b14`, `a80d10bc`, `29efd1e9` (#193), fusionnés par `dbbfc648` (#194) | une PR, un commit par couche : le modèle, R2, les questions de P2 |

### Les leçons

- **Une version peut en contenir une autre.** La v10.1.1 portait la v10.1.0 et
  les réponses de l'éditeur du 15 octobre. On a intégré la plus récente seule.
- **Un YAML identique n'est pas une version vide.** La v10.1.2 ne changeait que
  le catalogue et des libellés. Le diff des contrats et du guide reste à faire.
- **Un défaut du livrable se recopie tel quel**. Le lien
  `contact-cpam.fr` abîmé en v10.1.3 est resté abîmé, en attendant l'éditeur.
- **Le contrat l'emporte sur un texte du catalogue**. En v10.1.3,
  `CONTRAT_RENDU_DOCUMENTAIRE.json` disait le libellé du bouton de complétion,
  et le catalogue en disait un autre.

### Avant la v10

Les intégrations de la v9 vivaient dans une autre arborescence. Leurs
précédents sont dans l'historique du fichier qui les portait :

```bash
git log --oneline -- .claude/skills/implement-publicodes-version/references/precedents.md
```
