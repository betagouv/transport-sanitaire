# Écrire le corps d'une PR

> Le corps d'une PR se lit sans contexte, d'un coup d'œil, et montre ce qui
> change à l'écran. Il suit « Écrire » de
> [`travailler-dans-le-depot.md`](travailler-dans-le-depot.md#écrire).

Le lecteur ne connaît ni le projet, ni le vocabulaire, ni le ticket. Les mots du
métier y sont définis en clair, les identifiants (types d'événements, noms de
fichiers) absents : le détail est dans le diff. Ce n'est ni la liste des commits
ni le plan recopié.

## Le modèle

```markdown
## 🎯 En bref
<2 ou 3 lignes : ce qu'est le produit, ce qui change pour l'utilisateur>

## 🖼️ Avant / après
| Avant | Après |
|---|---|
| ![](<adresse>) | ![](<adresse>) |

<une ligne de légende par série>

## ✨ Ce qui change
- <une idée par puce, 3 à 5 puces>

## 👀 À relire de près
## ↩️ Écarts au plan
## 🚧 Reste à faire

🎫 Ticket : <adresse>
```

- **Un emoji ouvre chaque titre de section, pour la couleur.** Toujours le même
  par section, comme ci-dessus. Dans le texte, un emoji de statut au plus par
  puce (✅ fait, ⚠️ attention, 🚧 pas fait) : jamais une rangée d'emoji.
- **Une section sans contenu disparaît.** On n'écrit jamais « Aucun ».
- **La PR peut être longue, si chaque section se lit d'un coup d'œil** : des
  puces et des tableaux, jamais un pavé. Le plus important vient en premier.
- **La PR cite le ticket, elle ne le recopie pas** : le dépôt est public, le
  ticket ne l'est pas.
- **« Avant / après » n'existe que si l'écran change.** Une PR de CLI, de
  datahub ou de refacto n'en a pas.

## Les captures

- **Trois séries au plus**, donc six images. S'il y en a davantage, on garde les
  écrans où le changement se voit le mieux pour l'utilisateur. Une vue mobile
  compte pour une série.
- **« Avant » se prend sur `origin/main`, « après » sur la tête de la branche**,
  avec le même parcours, la même taille de fenêtre et les mêmes données.
- **L'outil est Playwright en headless**, déjà installé dans
  `apps/simulateur-eligibilite`. Le script de prise de vue est jetable : il
  s'écrit hors du dépôt (`mktemp -d`).
- **Seules des données de test apparaissent à l'écran.** Le dépôt est public.

### Où les déposer

Les images vivent sur la branche `captures`, qui ne porte que des images et ne
se fusionne jamais. Un dossier par PR ou par sujet : `<sujet>/avant-1.png`,
`<sujet>/apres-1.png`.

```
git fetch origin captures || git worktree add --orphan -b captures <dossier des worktrees>/captures
```

Si la branche existe déjà : `git worktree add <dossier des worktrees>/captures origin/captures`.
Dépose les images dans ce worktree, commite (`docs(captures): <sujet>`), pousse,
puis cite chaque image par une adresse fixée sur le commit :

```
https://raw.githubusercontent.com/betagouv/transport-sanitaire/<sha>/<sujet>/avant-1.png
```

Supprime le worktree `captures` ensuite.
