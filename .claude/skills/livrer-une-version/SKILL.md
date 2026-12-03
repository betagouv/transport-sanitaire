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
| la configuration de l'app sur Scalingo | le `README.md` de l'app |
| le déploiement lui-même | `.github/workflows/mise-en-production.yml` |

## Les quatre valeurs d'une livraison

La marche est la même pour toute app livrée. Seules quatre valeurs changent,
et les commandes de ce skill les lisent dans des variables :

| Variable | Ce qu'elle porte | Simulateur | Dashboard |
|---|---|---|---|
| `APP` | le dossier sous `apps/`, et le préfixe du tag | `simulateur-eligibilite` | `dashboard` |
| `SCOPE` | le scope des commits (GIT-003) | `simulateur` | `dashboard` |
| `VERSION` | la version livrée | `1.4.0` | `0.2.0` |
| `PRECEDENTE` | la version livrée juste avant | `1.3.1` | `0.1.0` |

```bash
APP=dashboard
SCOPE=dashboard
VERSION=0.2.0
PRECEDENTE=0.1.0
```

Repose-les dans chaque nouveau shell : elles ne survivent pas d'une commande
lancée à part à la suivante. Écris-les toujours avec leurs accolades,
`${VERSION}` : sous zsh, `$SHA:a` lit `:a` comme un modificateur de chemin.

`git tag -l "${APP}@*"` liste les versions déjà livrées. Une app sans aucun tag
en est à sa première livraison : son périmètre est toute son histoire, et les
commandes qui citent `${APP}@${PRECEDENTE}..origin/main` s'écrivent
`origin/main` seul.

## 1. Recetter en préprod

`main` est déployée en préprod à chaque fusion. Ce qui va être livré s'y essaie
avant d'écrire la livraison : le tag emmène en production tout ce que `main`
porte pour l'app.

Une app sans préprod ne peut pas être recettée ainsi : dis-le au relecteur
avant de continuer, et écris-le dans le corps du commit de livraison.

## 2. Lister le périmètre

```bash
git fetch origin --tags
git log --oneline "${APP}@${PRECEDENTE}..origin/main" -- "apps/${APP}"
```

Lis le corps de chaque commit : c'est de lui que vient la ligne du journal.

## 3. Proposer le numéro

Propose-le au relecteur, avec sa raison, et attends sa réponse.

## 4. Écrire la livraison

```bash
tsp branch "chore/livre-${APP}-${VERSION}"
cd "apps/${APP}"
pnpm version "${VERSION}" --no-git-tag-version
```

`--no-git-tag-version` empêche pnpm de commiter et de poser le tag lui-même :
le tag vient plus tard, sur le commit de `main`.

Écris ensuite l'entrée en haut de `CHANGELOG.md`, puis compte. Les deux nombres
doivent être égaux :

```bash
git log --oneline "${APP}@${PRECEDENTE}..origin/main" -- "apps/${APP}" | wc -l
awk '/^## \[/{n++} n==1' CHANGELOG.md | grep -c '^- \[[0-9a-f]\{7\}\]'
```

Le `pnpm-lock.yaml` ne doit pas bouger : il ne porte pas le numéro des apps. S'il
bouge, regarde pourquoi avant de commiter.

Avant de commiter : [`travailler-dans-le-depot.md`](../../../docs/knowledge/contributing/travailler-dans-le-depot.md#vérifier), section « Vérifier ».

```bash
git add CHANGELOG.md package.json
git commit -m "chore(${SCOPE}): livre la version ${VERSION}"   # corps : GIT-005, GIT-006
tsp pr
```

Si `main` reçoit un commit de l'app pendant que la PR est ouverte, ajoute-le
au journal et refais le compte.

La PR ne se fusionne qu'une fois la CI verte : `gh pr checks --watch`. `main`
refuse de toute façon une PR dont un check manque. La fusion reste le geste du
relecteur.

## 5. Poser le tag et la release

Une fois la PR fusionnée, le tag se pose sur le commit qu'elle a laissé sur
`main` :

```bash
git fetch origin
SHA=$(git log origin/main -1 --format=%H --grep="livre la version ${VERSION}" -- "apps/${APP}")
git tag -a "${APP}@${VERSION}" "${SHA}" -m "${APP} ${VERSION}" -m "<le TL;DR>"
git push origin "${APP}@${VERSION}"
```

**Publier la release déploie la production.** Attends d'abord la CI du commit
de `main` : le workflow de mise en production refuse un commit dont la CI n'est
pas verte.

```bash
gh run watch --exit-status "$(gh run list --workflow CI --branch main --commit "${SHA}" --json databaseId --jq '.[0].databaseId')"
```

Le corps de la release est l'entrée du journal, sans son titre :

```bash
git show "${SHA}:apps/${APP}/CHANGELOG.md" |
  awk '/^## \[/{n++} n==1' | tail -n +2 |
  gh release create "${APP}@${VERSION}" \
    --title "${APP} ${VERSION}" --verify-tag --notes-file -
```

`gh auth status` dit si tu es connecté.

## 6. Mettre en production

Une fois la release publiée, suis le déploiement :

```bash
gh run watch --exit-status "$(gh run list --workflow mise-en-production.yml --limit 1 --json databaseId --jq '.[0].databaseId')"
```

S'il échoue, le journal du run dit pourquoi. Une fois la cause levée, relance-le
sans refaire la release :

```bash
gh workflow run mise-en-production.yml -f tag="${APP}@${VERSION}"
```

Seule l'app du tag est déployée : aucun accès à Scalingo n'est nécessaire, le
workflow porte le sien. Une fois le déploiement passé, ouvre l'app en
production et vérifie qu'elle sert la nouvelle version :

| App | Ce qu'on regarde |
|---|---|
| simulateur | le pied de page annonce la version et le sha déployé, et le lien de la version ouvre la release |
| dashboard | la page de connexion répond, et une session ouverte affiche les pages |

Revenir en arrière, c'est relancer le workflow avec le tag précédent :

```bash
gh workflow run mise-en-production.yml -f tag="${APP}@${PRECEDENTE}"
```
