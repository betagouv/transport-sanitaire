---
name: livrer-une-version
description: Livrer une version d'une app : numéro, entrée de CHANGELOG, montée du package.json par une PR vers main, tag `<app>@<version>`, release GitHub, dont la publication déploie l'app en production. À charger dès qu'il s'agit de livrer, publier, étiqueter ou « sortir une version ».
---

# Livrer une version

Ce skill ne porte que la marche à suivre. Les règles sont ailleurs :

| Ce qu'il faut savoir | Où |
|---|---|
| ce qu'une livraison produit, l'ordre de mise en production, le numéro, le format du journal, du tag et de la release | [`docs/knowledge/contributing/livraisons.md`](../../../docs/knowledge/contributing/livraisons.md) |
| la branche, la PR vers `main`, le message de commit | [`docs/knowledge/contributing/regles-git.md`](../../../docs/knowledge/contributing/regles-git.md) (GIT-003 à GIT-009) |
| le déploiement sur Scalingo | `apps/simulateur-eligibilite/README.md` § « Déployer », `.github/workflows/mise-en-production.yml` |

Les exemples livrent `simulateur-eligibilite@0.5.0`, après la `0.4.0`.

## 1. Recetter en préprod

`main` est déployée en préprod à chaque fusion. Ce qui va être livré s'y essaie
avant d'écrire la livraison : le tag emmène en production tout ce que `main`
porte pour l'app.

## 2. Lister le périmètre

```bash
git fetch origin --tags
git log --oneline simulateur-eligibilite@0.4.0..origin/main -- apps/simulateur-eligibilite
```

Lis le corps de chaque commit : c'est de lui que vient la ligne du journal.

## 3. Proposer le numéro

Propose-le au relecteur, avec sa raison, et attends sa réponse.

## 4. Écrire la livraison

```bash
tsp branch chore/livre-simulateur-0.5.0
cd apps/simulateur-eligibilite
pnpm version 0.5.0 --no-git-tag-version
```

`--no-git-tag-version` empêche pnpm de commiter et de poser le tag lui-même :
le tag vient plus tard, sur le commit de `main`.

Écris ensuite l'entrée en haut de `CHANGELOG.md`, puis compte. Les deux nombres
doivent être égaux :

```bash
git log --oneline simulateur-eligibilite@0.4.0..origin/main -- apps/simulateur-eligibilite | wc -l
awk '/^## \[/{n++} n==1' CHANGELOG.md | grep -c '^- \[[0-9a-f]\{7\}\]'
```

Le `pnpm-lock.yaml` ne doit pas bouger : il ne porte pas le numéro des apps. S'il
bouge, regarde pourquoi avant de commiter.

Avant de commiter : [`travailler-dans-le-depot.md`](../../../docs/knowledge/contributing/travailler-dans-le-depot.md#vérifier), section « Vérifier ».

```bash
git commit -am "chore(simulateur): livre la version 0.5.0"   # corps : GIT-005, GIT-006
tsp pr
```

Si `main` reçoit un commit de l'app pendant que la PR est ouverte, ajoute-le
au journal et refais le compte.

La PR ne se fusionne qu'une fois la CI verte : `gh pr checks --watch`. `main`
refuse de toute façon une PR dont un check manque.

## 5. Poser le tag et la release

Une fois la PR fusionnée, le tag se pose sur le commit qu'elle a laissé sur
`main` :

```bash
git fetch origin
SHA=$(git log origin/main -1 --format=%H --grep='livre la version 0.5.0')
git tag -a simulateur-eligibilite@0.5.0 "$SHA" -m "<titre, puis le TL;DR>"
git push origin simulateur-eligibilite@0.5.0
```

**Publier la release déploie la production.** Attends d'abord la CI du commit
de `main` : le workflow de mise en production refuse un commit dont la CI n'est
pas verte.

```bash
gh run watch --exit-status "$(gh run list --workflow CI --branch main --commit "${SHA}" --json databaseId --jq '.[0].databaseId')"
```

Le corps de la release est l'entrée du journal, sans son titre :

```bash
git show "${SHA}:apps/simulateur-eligibilite/CHANGELOG.md" |
  awk '/^## \[/{n++} n==1' | tail -n +2 |
  gh release create simulateur-eligibilite@0.5.0 \
    --title "simulateur-eligibilite 0.5.0" --verify-tag --notes-file -
gh release view simulateur-eligibilite@0.5.0 --web
```

Les accolades de `${SHA}` comptent : sous zsh, `$SHA:a` lit `:a` comme un
modificateur de chemin, et la release part vide. `gh auth status` dit si tu es
connecté.

## 6. Mettre en production

Une fois la release publiée, suis le déploiement :

```bash
gh run watch --exit-status "$(gh run list --workflow mise-en-production.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
```

S'il échoue, le journal du run dit pourquoi. Une fois la cause levée, relance-le
sans refaire la release :

```bash
gh workflow run mise-en-production.yml -f tag=simulateur-eligibilite@0.5.0
```

Seule l'app du tag est déployée. Une fois le déploiement passé, ouvre le
simulateur en production : le pied de page annonce `0.5.0` et le sha déployé,
et le lien de la version ouvre la release.
