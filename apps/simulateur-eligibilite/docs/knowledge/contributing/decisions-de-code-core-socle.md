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
passe à la situation citée entre apostrophes, comme l'attend publicodes.

`publicodes-graph-compiler.adapter.ts` — « et » et « ou » suivent publicodes : un
fait absent les laisse indéfinis tant que rien ne conclut, et `null` vaut « non »
dans « et ». Une référence à `$SITUATION` ne vaut rien : seuls les faits en
reçoivent.

`publicodes-domaines-des-faits.adapter.ts` — un fait comparé par `=` ou `!=` à une chaîne
constante est un fait à valeurs ; son domaine est l'ensemble trié de ces chaînes.
Le compilateur refuse qu'un même fait soit lu aussi comme un booléen.

`fait-catalogue.service.ts` — un fait déclaré `unFaitSansEffet` se calcule en
second temps : le graphe restreint aux faits établis fixe les cibles nommées à
chaque valeur du domaine, et le fait vaut oui si toutes mènent au même nœud. Sinon,
ou quand le fait à valeurs est établi, il est omis, jamais « non ». Le cache suit
le jeu de faits figés. Voir ADR-0045.

## `core/socle/questionnaire-engine/page-commit.service.ts`

`swapsAnswers` se déclare sur la page qui porte le déclencheur, avec une condition
lue sur les seules réponses. Quand la réponse change entre deux valeurs définies,
les réponses appariées de la page sont déplacées dans le brouillon et celles des
autres pages au moment de valider ; effacer le déclencheur ne déplace rien.

## `core/socle/questionnaire-engine/answers/`

`given-answers.vo.ts` — la carte des réponses vit dans une weak map, hors de la
classe : un champ privé TypeScript se lirait encore par `given["answers"]`.

## `core/socle/questionnaire-engine/question/asked/question.vo.ts`

La question posée est faite pour passer en JSON telle qu'une API la donnera :
elle ne porte aucune fonction, et `askedQuestion` la relit.

## `core/socle/questionnaire-engine/question/question.types.ts`

`ReadByObject` existe parce que les types d'un modèle se tirent de ses propres
déclarations, qui ne peuvent donc pas les lire : elles lisent les questions par
leur objet. `askedIn` est une méthode pour que TypeScript compare ses paramètres
dans les deux sens.
