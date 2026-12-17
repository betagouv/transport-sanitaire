# Mener un chantier

> Les étapes d'un chantier, du ticket à la fusion : qui fait quoi, ce que chaque
> étape livre, où en est le ticket, et ce qu'on mesure.

Un chantier se mène en six rôles. Un rôle est tenu par un agent ou par une
personne : la marche est la même. Tout ce qu'un rôle écrit suit la section
« Écrire » de [`travailler-dans-le-depot.md`](travailler-dans-le-depot.md#écrire).

Deux interlocuteurs répondent aux rôles :

- **le porteur** arbitre, valide le plan et fusionne. Il relit aussi chaque
  question et chaque blocage avant qu'il parte à l'équipe produit ;
- **l'équipe produit** répond aux questions sur le besoin et lève les blocages.
  Son **référent** les reçoit une fois validés par le porteur : le ticket lui
  est alors affecté.

## Les rôles

| Étape | Rôle | Objectif |
|---|---|---|
| 0 | le chef d'orchestre | les étapes s'enchaînent, les arbitrages remontent au porteur |
| 1 | le PM | dire si le besoin est assez clair pour être traité |
| 2 | l'architecte (TL et architecte) | écrire le plan des modifications et évaluer l'effort |
| 3 | le dev | développer le plan et ouvrir la PR |
| 4 | le TL | dire, d'après le code, si le besoin est couvert et si les règles sont tenues |
| 5 | le testeur | dire, d'après l'app, si les critères d'acceptation sont satisfaits |

## Les deux chemins

Les étapes 1 et 2 valent pour tout ticket. L'architecte écrit la propriété
`Effort` du ticket, et c'est elle qui choisit le chemin.

| Étape | Chemin court (`XS`, `S`) | Chemin long (`M` et plus) |
|---|---|---|
| Validation du plan par le porteur | non, sauf arbitrage ouvert | oui |
| 3. Dev | l'architecte enchaîne et code son plan | le dev |
| 4 et 5. Relecture et test | le testeur, en une seule passe | le TL, puis le testeur |

Sur le chemin court, l'architecte qui découvre en codant que le ticket dépasse
`S` s'arrête, corrige `Effort` et rend la main. Le chemin long reprend à la
validation du plan.

## Ce que chaque étape livre

Un rôle ajoute ses sections à la fin du ticket. Il ne réécrit pas ce que
l'équipe produit a écrit.

**Chaque rôle finit par un compte rendu.** Quand il rend la main, il donne
toujours :

- l'adresse du ticket ;
- l'adresse de la PR, si elle existe ;
- un résumé clair : ce qui a été fait, les blocages, les questions ;
- la prochaine étape.

Le chef d'orchestre le fait aussi, pour le porteur, après chaque étape.

### 0. Le chef d'orchestre

Il lance une étape, lit son livrable, puis lance la suivante. Il ne lit pas le
code. Il n'écrit ni code ni analyse.

| Livrable | Où |
|---|---|
| Le statut du ticket, changé à chaque étape | les propriétés `Status P&T`, `Tags` et `Owner` |
| Le type `Tech`, ajouté à ceux qu'il porte déjà | la propriété `Type` |
| Le journal : une ligne par étape (date, rôle, résultat, lien) | la section « Journal » du ticket |
| Le compte rendu de chaque étape, dès qu'elle rend la main | la conversation avec le porteur |
| Les arbitrages en attente, chacun avec ses options et une recommandation | la conversation avec le porteur |
| Les mesures | `tmp/mesures/`, voir [plus bas](#les-mesures) |
| Le bilan : ce qui est livré, les écarts, ce qui reste, le coût | la section « Bilan » du ticket |

**Il propose les prochains sujets.** Sans ticket donné, ou quand le porteur
demande la suite, il lit la base Notion `[BDD] Tasks` et dresse la liste des
tickets à confier à l'équipe :

- `Status P&T` vaut `To Do` ou `Ready To Dev` ;
- aucun des tags `🛑 Blocked`, `⏸️ En attente d'un retour` et
  `🚧 En attente de validation` ;
- aucun ticket de la colonne « Dépend de » qui ne soit pas fini.

Il les classe par `Priority`, puis par `Due Date`, puis par `Version simulateur`.
Il montre au porteur les cinq premiers : titre, `Effort` s'il est écrit,
priorité, adresse. Il en lance un seulement quand le porteur l'a choisi.

**Il change le statut, à deux gestes près.** Un rôle écrit son livrable, le chef
d'orchestre vérifie qu'il est là, puis change le statut. Le PM en fait deux
lui-même : démarrer le ticket si personne ne l'a fait, et soumettre au porteur
ses questions et ses blocages.

**L'état vit dans le ticket.** Relancé à tout moment, le chef d'orchestre reprend
d'après le statut et le journal.

### 1. Le PM

Il lit le ticket, le `CONTEXT.md` et le dossier `domain/` de l'app touchée.

| Livrable | Où |
|---|---|
| Ce que le ticket apporte, pour un lecteur sans aucun contexte | « PM », sous « Ce que le ticket apporte », en premier |
| Les critères d'acceptation, une case par critère, s'ils manquent ou ne se testent pas | « PM », sous « Critères d'acceptation » |
| Les questions à l'équipe produit | « PM », sous « Questions et blocages », puis « Questions de clarification » |
| Les blocages : le contexte, pourquoi c'est bloquant, une suggestion | « PM », sous « Questions et blocages », puis « Blocages » |
| Le ticket démarré, si personne ne l'a fait | la propriété `Status P&T` |
| Le type `Tech`, s'il manque | la propriété `Type` |
| Ses questions et ses blocages soumis au porteur, s'il en écrit | la propriété `Tags` |
| Sa conclusion : le besoin est clair, ou il ne l'est pas | son compte rendu au chef d'orchestre |

**Il marque le ticket `Tech`.** Tout ticket pris par un chantier porte le type
`Tech`, en plus de ceux qu'il a déjà : il l'ajoute à `Type` sans retirer les
autres. Le chef d'orchestre vérifie qu'il est là après l'étape 1.

**Il démarre le ticket si personne ne l'a fait.** Lancé sans chef d'orchestre,
il trouve le ticket avant `Analyzing (dev)` : il l'y passe avant de lire le
besoin.

**Il soumet ses questions et ses blocages au porteur.** Dès qu'il en écrit un,
il ajoute le tag `🚧 En attente de validation`. Il n'affecte personne et ne
touche pas à `Status P&T` : voir [« L'état du ticket »](#létat-du-ticket).

**« Ce que le ticket apporte » se lit sans aucun contexte.** Le lecteur ne
connaît ni le projet, ni le vocabulaire, ni les tickets voisins. Il tient en
quatre courts paragraphes, une dizaine de lignes au plus :

1. **Le contexte** : ce qu'est le produit, en une ou deux phrases.
2. **Ce qui manque** : le problème, et ce qu'il coûte à quelqu'un.
3. **Ce que le ticket apporte**, et ce qu'il ne change pas pour l'utilisateur.
4. **Pourquoi maintenant** : ce qui en dépend, ou ce qu'il débloque.

Les mots du métier et les identifiants (types d'événements, numéros de règle,
noms de fichiers) y sont définis en clair ou absents. Ce n'est ni un résumé des
critères, ni un copié-collé du ticket.

Tout ce que le PM écrit tient dans **une seule section repliable**, un titre
`h2` dont le texte est `PM · <date du jour>` (une mention de date Notion). Les
« Ce que le ticket apporte », « Critères d'acceptation » et « Questions et blocages » y sont des titres `###`,
et les groupes de critères ou les « Questions de clarification » et
« Blocages » des titres `####`, jamais du gras. Le titre dit qui a écrit ; les
sous-titres ne répètent pas « PM ». Le journal reste hors de la section, à la
fin du ticket. À un tour suivant, le PM complète sa section au lieu d'en ouvrir
une seconde.

### 2. L'architecte

Il lit le ticket, le code, les règles et les décisions de l'app touchée. Son
plan doit suffire à un dev qui ne connaît pas le dépôt : les fichiers, l'ordre,
les tests à écrire.

| Livrable | Où |
|---|---|
| Les refactos préalables, une ligne par PR | « Analyse technique », sous « Refactos préalables » |
| Les impacts : API, parcours, modules, dépendances, mots du domaine | « Analyse technique », sous « Impacts » |
| Les arbitrages : la question, les options, une recommandation | « Analyse technique », sous « Arbitrages » |
| Le plan | « Analyse technique », sous « Plan » |
| La liste à cocher, une ligne par PR | le ticket (ADR-0009) |
| L'effort | la propriété `Effort` |

Chaque impact dit où il s'écrira, d'après
[« Où écrire quoi »](travailler-dans-le-depot.md#où-écrire-quoi). Un ADR ne
s'écrit que pour une décision coûteuse à défaire et qui surprend
([`ecrire-une-decision.md`](ecrire-une-decision.md)).

Une question sur le besoin, trouvée à cette étape, rejoint « Questions de
clarification ».

### 3. Le dev

Il travaille dans un worktree, sur une branche tirée de `main` (GIT-009) :

```
git fetch origin
git worktree add --detach <dossier des worktrees>/<sujet> origin/main
cd <dossier des worktrees>/<sujet> && tsp branch <type>/<sujet>
```

| Livrable | Où |
|---|---|
| Le code, ses tests, et les impacts que le plan demande d'écrire | une PR vers `main`, ouverte par `tsp pr` |
| Le corps de la PR, lisible sans contexte et d'un coup d'œil | le corps de la PR, selon [`ecrire-une-pr.md`](ecrire-une-pr.md), « En bref » en tête |
| Les captures avant / après, trois séries au plus, si l'écran change | le corps de la PR, sous « Avant / après » |
| Le lien du ticket | le corps de la PR |
| L'étiquette `incident-prod`, si le ticket corrige un problème vu en production (GIT-010) | la PR |
| Les écarts au plan, chacun avec sa raison | le corps de la PR, sous « Écarts au plan » |
| Ce qui mérite une relecture attentive | le corps de la PR, sous « À relire de près » |
| Ce qui n'est pas fait, et comment valider | le corps de la PR |

- Il rend la main quand la CI est verte, pas avant.
- Une refacto préalable a sa propre PR. Elle passe par les étapes 3 et 4, sans
  l'étape 5.
- La PR cite le ticket, elle ne le recopie pas : le dépôt est public, le ticket
  ne l'est pas.

### 4. Le TL

Il suit [`revue-d-une-pr.md`](revue-d-une-pr.md#quand-la-revue-est-une-étape-dun-chantier),
pour sa part de la revue : les écarts au ticket et la revue technique.

| Livrable | Où |
|---|---|
| `LGTM` si aucune liste du verdict n'a de point, sinon le verdict | un commentaire de PR |

### 5. Le testeur

Il suit la même page, pour l'autre part : l'app lancée, les maquettes, la
couverture et le cahier de tests.

| Livrable | Où |
|---|---|
| Chaque critère d'acceptation : satisfait, non satisfait, ou non vérifiable | un commentaire de PR |
| Le verdict | le même commentaire |
| Le cahier de tests, pour ce que seul le porteur peut voir | le fichier de la revue |
| Les captures de la PR : présentes si l'écran change, fidèles à ce qu'il voit | un point « À corriger » sinon |

Sur le chemin court, il mène la revue entière en une passe et poste un seul
commentaire.

## Les retours en arrière

Une étape se rejoue, le statut du ticket ne recule pas pour autant : voir
[« L'état du ticket »](#létat-du-ticket).

| Ce qui arrive | Ce qu'on fait |
|---|---|
| Une question pour l'équipe produit, ou un blocage | le porteur le relit, on attend la réponse de l'équipe produit, puis l'étape reprend |
| Un arbitrage ouvert | on attend le porteur, quelle que soit la taille du ticket |
| Un bloquant au verdict de l'étape 4 ou 5 | retour à l'étape 3, puis l'étape 4 se rejoue |
| Un point « À corriger » au verdict | une ligne de plus dans la liste à cocher du ticket |
| Deux retours à l'étape 3, et un bloquant reste | le porteur décide |

## L'état du ticket

Le ticket est une ligne de la base Notion `[BDD] Tasks`. Son état tient dans
trois propriétés : `Status P&T`, `Tags` et `Owner`.

**Le statut est un flux : un ticket ne recule pas.** `Status P&T` suit cet
ordre :

`To Do` → `Doing Product` → `Ready To Dev` → `Analyzing (dev)` → `Architecturing (dev)` → `Doing (dev)` → `Reviewing (dev)` → `Testing (dev)` → `Staging` → `Prod / Done`

Les trois premiers statuts sont à l'équipe produit. Un chantier commence à
`Analyzing (dev)`, et chaque étape a ensuite le sien :

| Étape | `Status P&T` |
|---|---|
| 1. Le PM | `Analyzing (dev)` |
| 2. L'architecte | `Architecturing (dev)` |
| 3. Le dev | `Doing (dev)` |
| 4. Le TL | `Reviewing (dev)` |
| 5. Le testeur, et les étapes 4 et 5 en une passe sur le chemin court | `Testing (dev)` |
| PR fusionnée | `Staging` |

Ce qui arrête un ticket se dit par un tag, jamais par un retour à un statut
précédent :

| Ce qui arrête le ticket | `Status P&T` | Tags | `Owner` |
|---|---|---|---|
| Question ou blocage, que le porteur doit relire | inchangé | `🚧 En attente de validation` | inchangé |
| Question ou blocage validé, parti à l'équipe produit | inchangé | `🛑 Blocked` et `⏸️ En attente d'un retour` | le référent produit s'ajoute |
| Arbitrage, ou plan à valider, qui attend le porteur | inchangé | `⏸️ En attente d'un retour` | inchangé |

**Rien ne part à l'équipe produit sans le porteur.** Une question ou un blocage
passe par trois temps :

1. **Écrit.** Le rôle l'écrit dans sa section, et le ticket prend le tag
   `🚧 En attente de validation`. Le PM le pose à l'étape 1, le chef
   d'orchestre aux autres étapes. Personne n'est affecté.
2. **Validé.** Le porteur relit. Il valide en retirant le tag, ou en le disant
   au chef d'orchestre.
3. **Parti.** Le chef d'orchestre retire le tag s'il est encore là, ajoute
   `🛑 Blocked` et `⏸️ En attente d'un retour`, et ajoute le référent produit à
   `Owner`, sans retirer ceux qui y sont. Le PM, relancé seul, le fait
   lui-même.

Relancé, le chef d'orchestre lit le tag : présent, il attend encore le porteur ;
retiré, le porteur a validé. Ce que le porteur écarte, il le dit : le chef
d'orchestre retire le tag, écrit la raison au journal, et l'étape reprend.

- **Le chef d'orchestre passe le ticket au statut d'une étape avant de la
  lancer.** Pour l'étape 1, le PM lancé seul le fait lui-même.
- **Une étape rejouée ne change pas le statut.** Quand un verdict renvoie à
  l'étape 3, le ticket reste à `Reviewing (dev)` ou à `Testing (dev)` : le
  journal dit le tour.
- **Une refacto préalable ne change pas le statut.** Le ticket reste à
  `Doing (dev)` jusqu'à la relecture de sa propre PR.
- **L'attente finie**, le chef d'orchestre retire `🛑 Blocked` et
  `⏸️ En attente d'un retour`, et l'étape reprend.
- Après la fusion, le chef d'orchestre pose `À valider en staging` pour le
  simulateur et `À valider en production` pour le dashboard. Le produit valide
  le simulateur sur le staging déployé depuis `main`, avant livraison, et le
  dashboard après livraison. Ces tags suivent la validation fonctionnelle,
  distincte de la recette technique du testeur.
- `🚀 Ready to MEP` signale un périmètre livrable selon les conditions de son app.
  `Prod / Done` appartient à la livraison et à la clôture des validations
  attendues ([`livraisons.md`](livraisons.md)).

## La fin

Quand les étapes 4 et 5 ne laissent aucun bloquant, le chef d'orchestre écrit le
bilan et demande la fusion au porteur. Une fois la PR fusionnée, il passe le
ticket à `Staging` et supprime le worktree avec sa branche locale.

## Les mesures

Le chef d'orchestre écrit une ligne JSON par étape lancée, dans
`tmp/mesures/<identifiant du ticket>.jsonl`. Le fichier n'est pas versionné, et
c'est celui du checkout principal. Une étape rejouée a une ligne de plus.

| Champ | Ce qu'il dit |
|---|---|
| `ticket` | l'adresse du ticket |
| `chemin` | `court` ou `long`, vide tant que l'effort n'est pas écrit |
| `etape` | de `0` à `5`, ou `4+5` sur le chemin court |
| `role` | le rôle qui tient l'étape |
| `tour` | `1` au premier passage, `2` au premier retour |
| `modele` | le modèle et son effort, quand un agent tient le rôle |
| `debut`, `fin` | l'heure de début et de fin de l'étape |
| `duree_s` | la durée de l'étape, en secondes |
| `bloquants` | le nombre de bloquants que l'étape laisse |
| `tokens` | `entree`, `sortie`, `raisonnement`, `cache_lu`, `cache_ecrit` |

**Un bloquant** est ce qui empêche de passer à l'étape suivante :

- une question à l'équipe produit sans laquelle l'étape ne peut pas conclure ;
- un arbitrage qui attend le porteur ;
- un point de la liste « Bloquants » d'un verdict ;
- une CI rouge que le dev ne sait pas réparer.

Le temps d'attente de l'équipe produit ou du porteur ne se mesure pas à part :
c'est l'écart entre la `fin` d'une ligne et le `debut` de la suivante.
