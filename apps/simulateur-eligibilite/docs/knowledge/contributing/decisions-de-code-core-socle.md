# Décisions de code — `core/socle`

Les choix que le code de `apps/simulateur-eligibilite/core/socle` ne dit pas seul.
Chaque section porte le chemin d'un fichier source ; les décisions qui tiennent à
plusieurs fichiers sont dans la section du premier cité.

Les ADR de l'app couvrent déjà le calcul de pertinence (ADR-0035), la simulation
comme agrégat du parcours (ADR-0038), la correction d'une réponse par l'alerte
(ADR-0041), la description d'un module par son `index.ts` (ADR-0043) et le fait
qu'un adaptateur publicodes n'entre pas par l'index de son module
(`regles-d-architecture.md`). Ces choix ne sont pas repris ici.

## `core/socle/cerfa/cerfa-dto.service.ts`

`readingOf` réunit ce que lisent les entrées du mapping en une seule lecture :
c'est ce qui fait peser le choix du document quand la préconisation retient ce
cerfa.

## `core/socle/decision-engine/`

`decision-graph/decision-graph.vo.ts` — dans le JSON, les nœuds sont rangés chacun
après ceux vers lesquels il mène, et aucun ne teste un fait dont la règle ne
dépend pas.

`fait-catalogue.service.ts` — `assuming` suppose un fait à « oui » : une garde
lit ainsi une règle de l'éditeur qui attend la fin d'une partie.

`publicodes-decision-engine.adapter.ts` — les cibles sont mises en cache par
situation, 64 au plus : une lecture du questionnaire redemande les mêmes sur les
mêmes faits, et publicodes ne les recalcule pas. Le moteur est créé au premier
calcul puis gardé, et changer de situation efface ce qu'il avait calculé. Seuls
les faits établis partent aux règles : publicodes refuse `undefined`, et une clé
absente laisse indéfini ce qui en dépend.

`publicodes-graph-compiler.adapter.ts` — une référence à `$SITUATION` ne vaut
rien : seuls les faits en reçoivent. « et » et « ou » suivent le sens de
publicodes : un fait absent les laisse indéfinis tant que rien ne conclut, et
`null` vaut « non » dans « et ».

## `core/socle/questionnaire-engine/answers/`

`given-answers.vo.ts` — la carte des réponses est tenue hors de la classe, dans
une weak map : un champ, même privé, resterait lisible par `given["answers"]`.

## `core/socle/questionnaire-engine/conditions/`

`guard-reading.service.ts` — une question suivante arrête tout, même si la
condition est fausse : sans cela, l'erreur ne se verrait que dans certains
parcours.

`local-date-time.vo.ts` — les heures sont celles du patient, sans fuseau : on les
compte comme un instant UTC pour qu'un changement d'heure ne décale rien.

`reads.vo.ts` — ce que lit la fiche positive ne compte que pour une issue
positive : une branche ne pèse que quand la cible vaut l'une de ses valeurs.

`reading.vo.ts` — `onBranch` se calcule toujours : c'est celui qui l'affiche qui
choisit la branche, mais la cible compte toujours.

## `core/socle/questionnaire-engine/page-commit.service.ts`

Deux adresses sont la même quel que soit l'ordre de leurs champs : une seed ne
les range pas forcément comme l'écran.

## `core/socle/questionnaire-engine/question/asked/answer-problem.vo.ts`

Les phrases livrées par l'éditeur — un blocage, une incompatibilité, une
incohérence — restent dans le problème telles quelles : une API doit pouvoir les
donner.

## `core/socle/questionnaire-engine/question/asked/choices.vo.ts`

Le contrôle d'incompatibilité existe pour une réponse venue d'ailleurs que de
l'écran, comme une seed : l'écran, lui, ne laisse pas cocher deux réponses
incompatibles.

## `core/socle/questionnaire-engine/question/asked/inputs.vo.ts`

Les bornes d'une date s'écrivent au format ISO, comme la réponse : l'ordre des
textes est alors celui des dates. La validation d'une date passe par
`setUTCFullYear`, qui garde les années à deux chiffres que le navigateur donne en
cours de saisie (`0020`).

## `core/socle/questionnaire-engine/question/asked/question.vo.ts`

La question posée ne porte aucune fonction : elle passe en JSON, telle qu'une API
la donnera, et `askedQuestion` la relit.

## `core/socle/questionnaire-engine/question/declared/possible-answer.vo.ts`

`offersRestart` dit qu'une nouvelle simulation seule en sort : aucune correction
ne lève ce blocage. Une réponse hors de l'ordre se règle encore, et peut servir de
réponse exclusive : l'ordre ne retire rien.

## `core/socle/questionnaire-engine/question/declared/question.vo.ts`

`alwaysAsked` se pose même si sa réponse ne change rien : une question que rien ne
lit attend ainsi la décision de l'éditeur.

## `core/socle/questionnaire-engine/question/question.types.ts`

`ReadByObject` existe parce que le type `Questions` d'un modèle se tire de ses
propres déclarations : elles ne peuvent pas le lire, et lisent donc les questions
par leur objet. `askedIn` est écrite en méthode pour que TypeScript compare ses
paramètres dans les deux sens, et laisse le moteur de questionnaire recevoir les
questions typées d'un modèle.

## `core/socle/questionnaire-engine/question/dependency.vo.ts`

`dependsOn` peut ne porter que sur certaines réponses possibles : cocher un
accident en plus ne change rien, cocher une autre séance efface la réponse. La
dépendance réduit la réponse à ces réponses possibles, et rien de coché parmi
elles vaut une liste vide, qui diffère donc de la réponse entière. Sans
`dependsOn`, une adresse déjà saisie survit à un changement de mode et se relit
dans le nouveau.

## `core/socle/relevance/relevance-graph.vo.ts`

Fermer une lecture hors de ses branches puis la restreindre aux faits figés donne
le même graphe que restreindre puis fermer : une section se ferme donc une fois
pour toutes.

## `core/socle/relevance/askability.service.ts`

Une garde qui lit un fait imposé par la décision, ou un fait qu'aucune lecture ne
déclare, ne permet pas de dire la question morte : elle reste vivante.

## `core/socle/simulation/questionnaire-reading.service.ts`

Répondre à une question d'après le verrou, c'est l'avoir franchi : les réponses
mènent alors au cerfa daté du jour donné, ou au complément.

## `core/socle/simulation/simulation-stage.vo.ts`

Le jour du cerfa reste figé tant que le complément n'est pas validé à nouveau.

## `core/socle/simulation/text-edits.vo.ts`

Une entrée réécrite est un nom que le résultat choisit : le socle ne sait pas ce
qu'elle désigne. Le brouillon garde la saisie telle quelle, sauf qu'un retour CRLF
devient LF, pour que la mesure et l'écriture voient le même texte (spec médicale
§ 7).

## `core/socle/model.types.ts`

Une question de `measured` s'écrit telle quelle dans un texte strict du document
et sa saisie a un compteur mesuré sur le document ; sans elle, aucun compteur.

`startLabel` à `null` veut dire que cette préconisation ne complète rien ; il ne
se pose pas non plus tant que le complément n'a ni page ni document. `pendingTitle`
tient le titre tant que le document n'est pas prêt — pendant sa génération, après
un échec, ou quand un texte reste à réécrire — et, sans lui, `title` vaut.
