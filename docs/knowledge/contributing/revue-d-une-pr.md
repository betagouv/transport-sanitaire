# Faire la revue d'une PR

> Ce qu'une revue produit et dans quel ordre elle se mène : rassembler, lancer
> l'app, revue fonctionnelle, revue technique, verdict.

La revue aide le relecteur à décider : fusionner, faire corriger, ou poser une
question. Elle est **fonctionnelle d'abord, technique ensuite**. Elle suit la
section « Écrire » de [`travailler-dans-le-depot.md`](travailler-dans-le-depot.md#écrire).

Les règles qu'elle contrôle sont dans ce dossier, dans
le recueil de l'app, et dans les décisions que la PR cite. Pour l'aspect des
pages : [`livrable-de-l-editeur.md`](../../../apps/simulateur-eligibilite/docs/knowledge/domain/livrable-de-l-editeur.md#les-maquettes-font-foi).

## Ce qu'elle produit

| Quoi | Où |
|---|---|
| La revue complète | `tmp/<version>/revue-<n>.md` (non suivi), sur le gabarit plus bas |
| L'app à la tête de la PR | un worktree `revue-<n>`, hors du checkout principal, et l'app ouverte dans un navigateur |
| Un résumé de quelques lignes | dans la conversation, avec le lien vers le fichier |
| Le verdict en commentaire de PR | seulement si le relecteur le demande, et toujours quand la revue est [une étape d'un chantier](#quand-la-revue-est-une-étape-dun-chantier) |

`<version>` est celle du modèle à la tête de la PR (`rules/VERSION`). Le
rangement de `tmp/` est dans
[`livrable-de-l-editeur.md`](../../../apps/simulateur-eligibilite/docs/knowledge/domain/livrable-de-l-editeur.md)
§ « Le dossier d'une version ».

Le type de la PR vient de son titre. Les points clés fonctionnels et le cahier
de tests ne se font que pour un `feat`.

## 1. Rassembler

```
git fetch origin
gh pr view <pr> --json title,body,baseRefName,headRefName,headRefOid,mergeable,statusCheckRollup
git diff --stat origin/<base>...origin/<head>
```

- Lire le corps de la PR : le lien du ticket Notion, « ce qui n'est pas fait »,
  « comment valider », la pile (« empilée sur … »).
- Lire le ticket Notion s'il y en a un : le contexte, ce qui vient avant et
  après, la ligne de la liste à cocher que la PR clôt.
- **Relire la tête de la PR (`origin/<head>`), jamais la branche locale.**
- Repérer la maquette de chaque page touchée : celle que le ticket cite, sinon
  celle du livrable.

## 2. Lancer l'app

Le faire tôt : l'étape 3 en a besoin.

```
W=<dossier des worktrees>/revue-<n>
git worktree add --detach "$W" origin/<head>
cp apps/<app>/.env "$W/apps/<app>/.env"   # si l'app en a un
cd "$W" && pnpm install --frozen-lockfile
pnpm --filter <app> dev
```

Le chemin d'accès aux outils de l'app est dans son `apps/<app>/README.md` : le
dire en tête du cahier.

## 3. Revue fonctionnelle

1. **Points clés** (`feat`) : ce qui change pour l'utilisateur, en 3 à 6 puces.
2. **Écarts au ticket** : chaque point attendu, fait, pas fait ou écart assumé,
   avec sa raison. Ajouter ce que la PR dit ne pas faire.
3. **Maquettes** : chaque page de la PR face à sa maquette, dans le
   navigateur, sur ordinateur puis sur mobile. Un écart qu'aucune décision
   n'acte est un bloquant. Sans maquette, le dire.
4. **Couverture** : un tableau de ce que les tests couvrent déjà
   (`grep -n "describe(\|it(" <tests du diff>`). Puis vérifier à l'écran ce qui
   se vérifie vite, et dire ce qui n'est pas couvert.
5. **Cahier de tests** (`feat`) : seulement ce que ni les tests ni l'agent n'ont
   vu (aspect, textes, enchaînement). Le chemin nominal d'abord, dix minutes au
   plus. Un parcours par titre, avec sa durée, une case par vérification :

```
### 2. Une seed, de bout en bout, 2 min

- [ ] **« Précédent » jusqu'à la page de la permission** → les dates de la seed sont dans les champs.
```

## 4. Revue technique

1. **Points clés d'implémentation** : les fichiers et fonctions qui portent le
   changement, avec des liens `fichier:ligne`.
2. **Conformité** : le diff contre les règles et les décisions citées plus haut.
   Aucune interprétation du journal n'apparaît hors du serveur du dashboard : le
   journal remonte des données brutes, le dashboard les interprète (ADR-0014).
3. **Vérification** : la CI dit si `verifier` passe. Ne rien relancer en local.

## 5. Verdict

Trois listes, chaque point avec son `fichier:ligne` ou son étape du cahier :

- **Bloquants** : à corriger avant la fusion ;
- **À corriger** : peut suivre dans une autre PR ;
- **Remarques** : rien d'obligatoire.

Le poster (`gh pr comment`) seulement sur demande du relecteur.

## Quand la revue est une étape d'un chantier

Dans [`mener-un-chantier.md`](mener-un-chantier.md), la revue se partage entre
deux rôles. Celui qui décide de fusionner est le porteur.

| Partie de cette page | Chemin long | Chemin court |
|---|---|---|
| 1. Rassembler | le TL, puis le testeur | le testeur |
| 2. Lancer l'app | le testeur | le testeur |
| 3. Revue fonctionnelle : écarts au ticket | le TL | le testeur |
| 3. Revue fonctionnelle : points clés, maquettes, couverture, cahier de tests | le testeur | le testeur |
| 4. Revue technique | le TL | le testeur |
| 5. Verdict | chacun le sien | un seul |

- Le verdict se poste toujours en commentaire de PR, sans attendre de demande.
- Un verdict sans aucun point se réduit à `LGTM`.
- Le testeur ajoute à son commentaire l'état de chaque critère d'acceptation du
  ticket : satisfait, non satisfait, ou non vérifiable.
- Le TL n'écrit pas de fichier de revue : son commentaire suffit. Le testeur
  écrit le fichier, sur le gabarit ci-dessous.

## Gabarit de `tmp/<version>/revue-<n>.md`

```markdown
# Revue de #<n> : <titre court>

PR : <url> (base `<base>`, CI verte) · Ticket : <url Notion, ou « aucun »>

## Contexte
## TL;DR
## Fonctionnel

### Points clés
### Écarts au ticket
### Maquettes
### Couverture

Vérifié à l'écran : … · Pas couvert : …

### Cahier de tests

App : http://localhost:<port> · Pour entrer : …

## Technique

### Points clés d'implémentation
### Conformité

## Verdict
```
