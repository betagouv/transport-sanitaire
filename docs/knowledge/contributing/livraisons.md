# Livrer une version

> Ce qu'une livraison produit, les règles de son journal, de son tag et de sa
> release, puis [la marche à suivre](#livrer-pas-à-pas), commande par commande.

## Une livraison ne concerne qu'une app

Le workspace pnpm met en commun l'installation des dépendances, pas les
versions. Il n'y a pas de tag global : chaque app porte sa version dans son
`package.json` et suit son propre cycle.

C'est la livraison qui appelle un journal, pas la présence d'un `package.json`.
Le simulateur, le dashboard et adresse sont livrés : ce sont les trois apps en
production. `cli` porte un numéro sans journal ni tag, et `datahub`, en
`0.0.0`, tourne sans être livrée.

## Ce qu'une livraison produit

| Quoi | Où |
|---|---|
| le numéro | `apps/<app>/package.json` |
| ce qu'elle apporte | `apps/<app>/CHANGELOG.md`, la plus récente en haut |
| le commit | `chore(<scope>): livre la version X.Y.Z`, par une PR vers `main` (GIT-009) |
| le tag | annoté, `<app>@X.Y.Z`, sur ce commit |
| la page publique | une release GitHub sur ce tag |

**Les cinq vont ensemble.** Le pied de page du simulateur affiche la version de
son `package.json` et renvoie vers sa release. Un numéro déployé sans release
publiée fait un lien mort en production.

*Gardé par* `tests/socle/app/footer.test.tsx`, pour le lien, et
`gh release create --verify-tag`, pour le tag.

## Ce qui part en production

Scalingo déploie automatiquement `main` sur le staging du simulateur à chaque
fusion. Le dashboard n'a pas de staging. Le staging n'a pas de journal des
parcours : ce qui en dépend se vérifie en production. **La production ne suit
aucune branche.** Elle se déploie par le tag d'une app, et ne déploie que cette app
([ADR-0012](../adr/0012-la-production-se-deploie-par-le-tag-d-une-app.md)).
Une livraison suit donc cet ordre :

1. le commit de livraison rejoint `main` par sa PR ;
2. le tag se pose sur ce commit ;
3. la release se publie sur ce tag ;
4. la publication lance le workflow `mise-en-production`, qui demande à Scalingo
   de déployer le tag sur l'app de production.

Le tag et la release existent avant que la production bouge : le lien du pied
de page marche dès le déploiement.

Avant de déployer, le workflow refuse un tag dont le `package.json` de l'app ne
porte pas la version, et un commit sans CI verte. Lancé à la main avec un tag
(`gh workflow run mise-en-production.yml -f tag=<app>@X.Y.Z`), il redéploie
cette version : c'est le retour arrière.

*Gardé par* `.github/workflows/mise-en-production.yml`.

## Le numéro

Semver. Un `feat` dans le périmètre appelle une mineure, des `fix` seuls un
patch. On reste en `0.x` tant que la surface publique n'est pas figée.

Le numéro est une **décision produit** : on le propose avec sa raison, on ne le
tranche pas seul.

## Le périmètre

Le périmètre d'une version, ce sont les commits de `apps/<app>/` entre le tag
précédent et le commit de livraison. **Chacun apparaît une fois et une seule
dans le journal.** Un commit fusionné dans `main` pendant que la PR de
livraison est ouverte entre dans le périmètre : il faut l'ajouter au journal.

Le journal renvoie à chaque commit par son sha. Les commits cités doivent donc
déjà être sur `origin/main`.

## L'entrée du journal

```markdown
## [0.5.0](https://github.com/betagouv/transport-sanitaire/releases/tag/simulateur-eligibilite%400.5.0), 3 novembre 2026

<Une ou deux phrases : ce que la version rassemble, et depuis quel point.>

### TL;DR

- <Ce qu'un lecteur pressé doit retenir, une ligne par sujet.>

### ✨ Nouveautés

- [1d9e225](https://github.com/betagouv/transport-sanitaire/commit/1d9e225) : rapetisse un texte jusqu'à ce qu'il tienne dans son cadre. …
```

- Le `@` du tag s'écrit `%40` dans le lien du titre : c'est l'adresse sous
  laquelle GitHub sert une release.
- Les sections viennent dans cet ordre, selon le type du commit. Chacune garde
  toujours le même emoji :

  | Type de commit | Titre de section |
  |---|---|
  | `feat` | `### ✨ Nouveautés` |
  | `fix` | `### 🐛 Corrections` |
  | `refactor`, `perf` | `### ♻️ Sous le capot` |
  | `test` | `### ✅ Tests` |
  | `docs` | `### 📝 Documentation` |

  Une section vide ne s'écrit pas. Le TL;DR n'a pas d'emoji : il résume la
  version, il ne groupe pas des commits.
- **Une ligne par commit** : le sha court, puis un verbe à la 3ᵉ personne de
  l'indicatif présent (GIT-004).
- La ligne **ne recopie pas le sujet du commit**. Elle est écrite pour qui lit
  le produit, tirée du corps du commit, et dit ce qui change pour l'utilisateur.

## Le tag et la release

- Le **message du tag** reprend le titre `<app> <version>`, puis le TL;DR. C'est
  ce que montre `git show <tag>`, sans réseau.
- Le **corps de la release** est l'entrée du journal, sans son titre, que GitHub
  affiche déjà. Jamais `--generate-notes` : GitHub y liste les sujets de commit,
  et la version aurait deux textes concurrents.

## Ne pas réécrire l'historique d'une version publiée

Le journal renvoie aux commits par leur sha. Un `rebase`, un `amend` ou un
`filter-branch` les change tous : chaque lien du journal meurt, le tag avec.
Si l'historique doit vraiment être réécrit, on refait les liens du journal et
on replace les tags dans le même geste, avant de pousser.

## Livrer, pas à pas

La marche est la même pour toute app livrée. Chaque étape applique une règle
écrite plus haut ; la branche, la PR et le message de commit suivent
[`regles-git.md`](regles-git.md) (GIT-003 à GIT-009). La configuration d'une
app sur Scalingo est dans son `README.md`.

### Les quatre valeurs d'une livraison

D'une app à l'autre, seules quatre valeurs changent,
et les commandes ci-dessous les lisent dans des variables :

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

### 1. Vérifier le périmètre et les tags Notion

Le tag Git emmène en production tout ce que `main` porte pour l'app. Avant
d'écrire la livraison, recoupe les commits depuis le dernier tag livré avec
leurs tickets dans `[BDD] Tasks`. La recette technique de la PR précède la
validation fonctionnelle par le produit.

| App | Validation fonctionnelle | Tags dans Notion |
|---|---|---|
| Simulateur | En staging, déployé automatiquement depuis `main`. Vérifier que le déploiement contient le périmètre à valider. | `À valider en staging` tant que le produit n'a pas validé. Après son accord consigné dans le ticket (version ou SHA, verdict et écarts éventuels), remplacer ce tag par `🚀 Ready to MEP` si aucun bloquant ne reste. Un ticket en attente de cette validation bloque la livraison de son périmètre. |
| Dashboard | En production, après le déploiement. Avant livraison, vérifier la recette technique en local et identifier qui fera la validation produit. | `À valider en production` dès que le changement est sur `main` et jusqu'à l'accord du produit. Ce tag ne bloque pas la livraison du dashboard. Ajouter `🚀 Ready to MEP` si la recette technique est terminée et qu'aucun bloquant ne reste. |

Un ticket qui touche les deux apps peut porter les deux tags d'attente. Note
dans son journal à quelle app s'appliquent chaque verdict et `🚀 Ready to MEP`.
Le tag de validation du dashboard ne bloque pas la livraison du simulateur,
et l'accord pour une app ne vaut pas pour l'autre. Trace à part les contrôles
techniques qui nécessitent les données ou la configuration de production.

Juste avant de publier la release, relis les tickets pour le SHA qui sera livré,
y compris ceux ajoutés pendant la PR de livraison. Un tag seul ne remplace ni
la preuve de recette ni le verdict produit attendu.

Pour les autres apps, suis les conditions de recette définies dans leur ticket.

### 2. Lister le périmètre

```bash
git fetch origin --tags
git log --oneline "${APP}@${PRECEDENTE}..origin/main" -- "apps/${APP}"
```

Lis le corps de chaque commit : c'est de lui que vient la ligne du journal.

### 3. Proposer le numéro

Propose-le au relecteur, avec sa raison, et attends sa réponse.

### 4. Écrire la livraison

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

Avant de commiter : [`travailler-dans-le-depot.md`](travailler-dans-le-depot.md#vérifier), section « Vérifier ».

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

### 5. Poser le tag et la release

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

### 6. Mettre en production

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
| adresse | la page d'accueil s'affiche et `/api/sante` répond 200 |

Pour le dashboard, transmets au produit le lien, la version déployée et les
scénarios à vérifier. Garde `À valider en production` jusqu'au verdict favorable
consigné dans le ticket. Retire `🚀 Ready to MEP` pour le périmètre déployé.
Si le produit relève un écart, garde le tag d'attente et note le correctif ou
l'arbitrage attendu. Un ticket multi-app reste ouvert tant qu'une validation ou
une livraison de son périmètre manque.

Revenir en arrière, c'est relancer le workflow avec le tag précédent :

```bash
gh workflow run mise-en-production.yml -f tag="${APP}@${PRECEDENTE}"
```
