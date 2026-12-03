# Livrer une version

> Ce qu'une livraison produit, et les règles de son journal, de son tag et de
> sa release. La marche à suivre est dans le skill `livrer-une-version`.

## Une livraison ne concerne qu'une app

Le workspace pnpm met en commun l'installation des dépendances, pas les
versions. Il n'y a pas de tag global : chaque app porte sa version dans son
`package.json` et suit son propre cycle.

C'est la livraison qui appelle un journal, pas la présence d'un `package.json`.
Le simulateur et le dashboard sont livrés : ce sont les deux apps en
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

`main` part en préprod à chaque fusion : Scalingo y déploie les apps de
recette, sans action manuelle. **La production ne suit aucune branche.** Elle se
déploie par le tag d'une app, et ne déploie que cette app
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
