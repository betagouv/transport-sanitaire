# Les règles de commit

> Les 8 règles `GIT-*`. Les conventions du dépôt sont dans
> [`travailler-dans-le-depot.md`](travailler-dans-le-depot.md), les règles de code dans
> [`regles-de-code.md`](regles-de-code.md).

**8 règles**, mêmes conventions que les `QUAL-*`. Cite l'identifiant plutôt que de
reformuler la règle.

| Id | Règle | Garde |
|---|---|---|
| ~~GIT-001~~ | ~~Travailler sur `main` par défaut~~ | retirée le 2026-10-09, remplacée par GIT-009 |
| ~~GIT-002~~ | ~~Une branche pour le structurant qu'aucun drapeau ne masque~~ | retirée le 2026-10-09, GIT-009 met tout travail sur une branche |
| GIT-003 | Conventional Commits, scope entre parenthèses | hook `commit-msg` |
| GIT-004 | Sujet en français, 3ᵉ personne de l'indicatif présent | aucune |
| GIT-005 | Corps argumenté : ce qui change, et surtout pourquoi | aucune |
| GIT-006 | Terminer par l'état de vérification | aucune |
| GIT-007 | Aucune métadonnée d'IA | hook `commit-msg` |
| GIT-008 | Relire le diff et le message avant de commiter sur `datahub` | aucune |
| GIT-009 | Toujours passer par une branche, fusionnée par PR vers `main` | hook `pre-commit`, rulesets GitHub |
| GIT-010 | Étiqueter `incident-prod` la PR qui corrige un problème vu en production | aucune |

GIT-003 et GIT-007 sont gardées par [`.githooks/commit-msg`](../../../.githooks/commit-msg),
GIT-009 par [`.githooks/pre-commit`](../../../.githooks/pre-commit). Le `prepare`
du `package.json` racine les installe à chaque `pnpm install`, en pointant
`core.hooksPath` sur `.githooks/`. Les cinq autres règles sont du jugement, et
restent à la relecture.

---

### GIT-003 - Conventional Commits, scope entre parenthèses

> Raison : le type dit d'un coup d'œil si le commit change le produit. Le journal
> des versions groupe ses lignes par type, et se construit à partir de là.

Le scope va entre parenthèses (`simulateur`, `datahub`, `identification`)
quand le changement est circonscrit à une app. Un changement qui traverse le
dépôt n'en porte pas.

**Exemples**

```
✅ OK
docs(simulateur): refait les liens de commit du journal après la réécriture
build: passe le dépôt en workspace pnpm
```

```
❌ KO
Mise à jour du journal des versions
update simulateur
```

*Gardé par* `.githooks/commit-msg`. Il laisse passer les sujets que git écrit
lui-même : `Merge`, `Revert`, `fixup!`, `squash!`.

---

### GIT-004 - Sujet en français, 3ᵉ personne de l'indicatif présent

> Raison : le sujet décrit ce que le commit fait au dépôt, pas ce qu'on demande à
> quelqu'un. L'impératif s'adresse à un lecteur, l'infinitif ne s'adresse à
> personne.

Même règle pour les lignes du journal des versions, qui décrivent un commit.

**Exemples**

```
✅ OK
coupe aux jointures du sens
plafonne les fonctions à 30 lignes
rend les invariants d'architecture exécutables
```

```
❌ KO
couper aux jointures du sens          (infinitif)
Plafonnez les fonctions à 30 lignes   (impératif)
make architecture invariants runnable (anglais)
```

*Aucune garde.* C'est du jugement, pas de la forme.

---

### GIT-005 - Corps argumenté : ce qui change, et surtout pourquoi

> Raison : le diff dit déjà ce qui change. Le corps sert à ce qu'il ne dit pas :
> pourquoi, et ce qu'on a écarté. Un renommage non nommé ne se retrouve plus.

Nommer les renommages un par un. Argumenté ne veut pas dire littéraire : des
phrases normales.

Ne pas dépasser deux paragraphes.

**Exemples**

```
✅ OK
pnpm ne résout pas les dépendances fantômes, ce qui a révélé une déclaration
manquante : l'ancienne app `glossaire-notion` compilait avec `types: ["node"]` sans avoir
jamais listé `@types/node`, que le hoisting npm lui fournissait. La dépendance
est déclarée.
```

```
❌ KO
Corrige un problème de dépendances.
```

*Aucune garde.* C'est du jugement, pas de la forme.

---

### GIT-006 - Terminer par l'état de vérification

> Raison : un message muet sur ce qui a été passé laisse croire que tout l'a été.
> L'état de vérification rend le commit relisible sans avoir à le rejouer.

**Exemples**

```
✅ OK
Vérification : 414 tests verts, bundle et aperçu CERFA inchangés.
```

```
❌ KO
Tout fonctionne.
```

*Aucune garde.* C'est du jugement, pas de la forme.

---

### GIT-007 - Aucune métadonnée d'IA

> Raison : un message de commit dit ce qui change et pourquoi. Par qui n'apprend
> rien à qui relit l'historique, et ces noms changent bien plus vite que le
> dépôt.

Nulle part, trailers compris. Ni le nom d'un outil, ni celui d'un modèle, ni un
numéro de version, ni un lien de session.

**Exemples**

```
✅ OK
docs: interdit toute métadonnée d'IA dans les messages de commit

La règle précédente imposait un trailer et se contentait d'interdire le nom du
modèle à l'intérieur. C'était le mauvais partage.
```

```
❌ KO : les trailers, sous n'importe quel nom
docs: interdit toute métadonnée d'IA dans les messages de commit

Co-Authored-By: <un modèle>
Claude-Session: <une URL de session>
```

*Gardé par* `.githooks/commit-msg`. Il refuse les trailers qui nomment un
assistant (`Co-Authored-By`, `Claude-Session`), l'adresse `noreply@anthropic.com`,
les liens de session et les « Generated with ». Un chemin comme `.claude/skills`
dans le corps passe.

---

### GIT-008 - Relire le diff et le message avant de commiter sur `datahub`

> Raison : le monorepo est public, les données et l'identité des fournisseurs ne
> le sont pas. Un nom de fournisseur fuite par un commentaire, un nom de
> variable, un fichier de test ou le message lui-même.

Relire les deux, pas seulement le diff. Voir
[« Confidentialité » du README de datahub](../../../apps/datahub/README.md#confidentialité).

**Exemples**

```
✅ OK : le message ne nomme qu'un rôle
feat(datahub): rattache la plateforme au niveau GHT par mapping manuel
```

```
❌ KO : le message nomme le fournisseur
feat(datahub): rattache les GHT de <nom du fournisseur> par mapping manuel
```

*Aucune garde.* `gitleaks` scanne les secrets, pas les noms de fournisseurs. La
liste des fournisseurs ne peut pas vivre dans un dépôt public, ce qui est la
raison même de la règle.

---

### GIT-009 - Toujours passer par une branche, fusionnée par PR vers `main`

> Raison : un commit posé sur `main` part en préprod sans relecture, et le
> prochain tag l'emmène en production. La PR vers `main` est le seul endroit où
> le diff se relit et où la CI tourne avant la fusion.

Tout travail part d'une branche tirée de `main`, même un correctif d'une
ligne. Il rejoint `main` par une PR. On ne commite jamais directement sur
`main`. `main` est la seule branche longue : la production ne suit pas une
branche, mais le tag d'une app
([`livraisons.md`](livraisons.md#ce-qui-part-en-production)).

La branche s'appelle `<type>/<slug>`, sans préfixe d'outil (`claude/`) ni suffixe
aléatoire. On la renomme avant d'ouvrir la PR : renommer la tête d'une PR
ouverte la ferme.

**Exception datée du 21 décembre 2026 — v10.2.4.** Jusqu'à la PR finale de
`feat/modele-10-2-4` vers `main`, les PR des cinq cartes de la v10.2.4 visent
cette branche d'intégration, qui reçoit `main` par fusion, jamais par rebase.
Cette exception tombe avec la PR finale. `tsp pr` vise `main` : une PR des cinq
cartes s'ouvre avec `gh pr create --base feat/modele-10-2-4`.

**Exemples**

```bash
# ✅ OK : une branche tirée de main, qui finira en PR vers main
tsp branch fix/libelle-article-80
tsp pr
```

```bash
# ❌ KO : le correctif est commité directement sur main
git switch main
git commit -m "fix(simulateur): corrige le libellé de l'article 80"
```

**Le correctif urgent.** Quand `main` porte du travail qui n'est pas prêt pour
la production, le correctif part du tag en production, et non de `main` :

```bash
git switch --create fix/libelle-article-80 simulateur-eligibilite@1.3.1
```

Sa PR vise `main`, comme toute PR : la CI y tourne sur le commit de la branche.
La version corrective se tague sur ce commit, avant la fusion, puis la PR est
fusionnée pour que `main` porte le correctif, son numéro et son journal.

*Gardé par* `.githooks/pre-commit`. Il refuse tout commit sur `main`.
`tsp pr` impose `main` comme cible.

Le hook ne garde que le poste. Un ruleset GitHub garde le distant :

| Branche | Ce que le ruleset refuse |
|---|---|
| `main` | un push sans PR, une PR dont un job de la CI n'est pas vert, le push forcé, la suppression |

---

### GIT-010 - Étiqueter `incident-prod` la PR qui corrige un problème vu en production

> Raison : sans l'étiquette, rien ne distingue une correction faite avant la
> livraison d'une correction d'un problème que les utilisateurs ont rencontré.
> La part des livraisons qui cassent la production et le temps qu'il faut pour
> la rétablir ne se mesurent plus.

Le problème a été vu en production : par un utilisateur, en recette de
production ou par la surveillance. Un défaut trouvé en préprod, ou en revue,
n'est pas un incident : sa PR n'a pas l'étiquette.

La PR cite le ticket Notion du problème, comme toute PR. La date de création du
ticket dit quand le problème a été vu ; la livraison qui emmène la PR en
production dit quand il est réparé. Le correctif urgent suit GIT-009 et porte
aussi l'étiquette.

**Exemples**

```bash
# ✅ OK : le problème a été vu en production, la PR porte l'étiquette
tsp pr
gh pr edit --add-label incident-prod
```

```bash
# ❌ KO : le problème a été vu en préprod, la PR n'a pas à porter l'étiquette
gh pr edit --add-label incident-prod
```

*Aucune garde.* Savoir où le problème a été vu est du jugement.
