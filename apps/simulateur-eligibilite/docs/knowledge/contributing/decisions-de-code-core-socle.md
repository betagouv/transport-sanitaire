# Décisions de code — `core/socle`

Les choix que le code de `apps/simulateur-eligibilite/core/socle` ne dit pas seul.
Chaque section porte le chemin d'un fichier source ; les décisions qui tiennent à
plusieurs fichiers sont dans la section du premier cité.

Les ADR de l'app couvrent déjà le calcul de pertinence (ADR-0035), la simulation
comme agrégat du parcours (ADR-0038), la correction d'une réponse par l'alerte
(ADR-0041), la description d'un module par son `index.ts` (ADR-0043) et le fait
qu'un adaptateur publicodes n'entre pas par l'index de son module
(`regles-d-architecture.md`). Ces choix ne sont pas repris ici.

## `core/socle/decision-engine/`

`publicodes-decision-engine.adapter.ts` — publicodes refuse `undefined`, et une
clé absente laisse indéfini ce qui en dépend ; changer de situation efface ce
qu'il avait calculé, d'où le moteur gardé et le cache par situation. Une chaîne
passe au moteur entre apostrophes ; un nombre ou un booléen reste inchangé.

`publicodes-graph-compiler.adapter.ts` — « et » et « ou » suivent publicodes : un
fait absent les laisse indéfinis tant que rien ne conclut, et `null` vaut « non »
dans « et ». Une référence à `$SITUATION` ne vaut rien : seuls les faits en
reçoivent.

## `core/socle/questionnaire-engine/answers/`

`given-answers.vo.ts` — la carte des réponses vit dans une weak map, hors de la
classe : un champ privé TypeScript se lirait encore par `given["answers"]`.

## `core/socle/questionnaire-engine/question/declared/question.vo.ts`

Trois déclarations ajoutent un geste du socle : `.dropsItsAnchorWhenUnanswered()`
fait retirer la case de la parente quand la sous-question reste sans réponse à
« Suivant », `.clearable()` rend un choix unique effaçable, et
`.trackedAsItsAnchor()` suit la sous-question sous l'identifiant de sa parente.
Une sous-question tenue par ce retrait ne se dit pas facultative à l'écran :
l'absence de « (facultatif) » se déduit de `dropsItsAnchorWhenUnanswered`, sans
réglage à part.

`answered-questionnaire.vo.ts` — `settle` applique ces retraits au début de
`commit` et de `restore`, puis ne garde que ce qui s'applique ; le brouillon
d'une page et « Suivant » passent aussi par `settle`. Une parente vidée reste
sans réponse : son obligation joue, « Aucune » n'est jamais cochée.

## `core/socle/simulation/text-edits.vo.ts`

`accept` garde le texte composé au moment de la retouche, `type` le texte saisi
de l'identité : `basisOf` rend cette base pour comparer une mention avant et
après un changement de niveau.

## `core/socle/questionnaire-engine/question/asked/question.vo.ts`

La question posée est faite pour passer en JSON telle qu'une API la donnera :
elle ne porte aucune fonction, et `askedQuestion` la relit.

## `core/socle/questionnaire-engine/question/question.types.ts`

`ReadByObject` existe parce que les types d'un modèle se tirent de ses propres
déclarations, qui ne peuvent donc pas les lire : elles lisent les questions par
leur objet. `askedIn` est une méthode pour que TypeScript compare ses paramètres
dans les deux sens.
