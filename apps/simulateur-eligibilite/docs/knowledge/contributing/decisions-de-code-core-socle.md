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

Le métier ne connaît que son DTO. Le mapping dit, entrée par entrée, quelle
lecture donne sa valeur ; ces lectures portent sur les questions validées, les
faits et les cibles figés au verrou, dans le contexte d'un résultat, donc au jour
de la complétion.

Les lectures des entrées comptent pour la pertinence : `readingOf` réunit ce
qu'elles lisent dans une seule lecture, pour que le choix du document pèse quand
la préconisation choisit ce cerfa.

## `core/socle/cerfa/cerfa.types.ts`

Le DTO nomme ses entrées en mots clairs (`longue_distance`). Où chaque entrée
s'écrit dans le PDF est l'affaire de l'écran (`front/socle/cerfa/`) : le métier ne
connaît que les noms, et l'écran doit dire où écrire chacun.

`fields` alimente un champ du gabarit, texte ou case cochée (`true`) ; `drawings`
se dessine là où le gabarit n'a pas de champ ; une entrée absente laisse sa place
vide.

## `core/socle/decision-engine/`

`cible.vo.ts` — une cible vaut une valeur, `null` quand elle ne s'applique pas,
`undefined` quand un fait manque. Ni inconnue ni sans objet ne vaut « non » :
`isNon()` n'est vrai que pour `false`. La valeur reste lisible : la trace
l'affiche, et une cible passe en JSON par sa valeur. Le compilateur suit la sorte
de la cible : `isOui()` et `isNon()` pour une cible « oui ou non », `is(valeur)`
pour une cible à constantes.

`decision-engine.port.ts` — chaque cible peut rester inconnue faute d'un fait dont
elle dépend : ce n'est pas une décision. `lazyCibles` calcule chaque cible à sa
première lecture, pour qu'une garde qui lit une ou deux cibles en route ne paie
pas les autres.

`decision-graph/decision-diagram.service.ts` — les nœuds sont partagés : deux
nœuds identiques n'en font qu'un, et un fait dont les trois réponses mènent au
même nœud ne se teste pas. `of()` refuse un graphe écrit qui n'est pas réduit, et
un test qui ne mène pas à trois nœuds lève une erreur. `apply` combine les
graphes feuille à feuille en testant les faits dans l'ordre, et mémoïse par nom
d'opération : deux combinaisons du même nom sont la même.

`decision-graph/decision-graph.vo.ts` — le graphe se compile une fois depuis les
règles, s'écrit en JSON à côté d'elles, et se lit sans publicodes. Dans le JSON,
les nœuds sont rangés chacun après ceux vers lesquels il mène. Aucun nœud ne teste
un fait dont la règle ne dépend pas. Une feuille sans valeur dit qu'il manque un
fait.

`fait/fait.vo.ts` — un fait est immuable et égal à tout fait de même valeur et de
même provenance. Sa provenance dit la réponse qui le donne, son référentiel, ou
ce qui le met sans objet. Un fait inconnu n'est pas un « non ».

`fait/fait-context.vo.ts` — un fait ne lit ni cible ni jour : les règles calculent
les cibles sur les faits, pas l'inverse. Les méthodes qui les liraient lèvent une
erreur.

`fait/fait-declare.vo.ts` et `fait/regle-de-fait.vo.ts` — les règles s'appliquent
dans l'ordre : la première qui établit le fait l'emporte. `sinon` clôt le fait :
si aucune règle ne l'établit, il reste inconnu, avec la raison donnée. La
provenance cite ce que lit la condition, puis la raison ; une réponse absente se
cite « sans réponse », un fait inconnu « inconnu ». `nonSiEcartee` vaut « non »
quand la case se proposait sans être cochée, et sa raison par défaut le dit.

`fait-catalogue.service.ts` — le catalogue refuse un fait déclaré deux fois,
oublié, ou qui n'est pas du modèle. Il calcule chaque fait à sa première lecture :
une garde qui lit deux faits n'en calcule que deux. Un fait qui se relit lui-même,
par d'autres faits ou par une garde, s'arrête sur une erreur au lieu de boucler.
`assuming` sert à une garde qui suppose un fait à « oui » pour lire une règle de
l'éditeur qui attend la fin d'une partie.

`publicodes-decision-engine.adapter.ts` — les cibles sont mises en cache par
situation : une lecture du questionnaire redemande les mêmes cibles sur les mêmes
faits, question après question, et publicodes ne les recalcule pas. Seules 64
situations sont gardées, puis tout est oublié : une session n'en voit que
quelques-unes. Compiler les règles coûte, donc le moteur est créé au premier
calcul puis gardé ; changer de situation efface ce qu'il avait calculé. Seuls les
faits établis partent aux règles : publicodes refuse `undefined`, et une clé
absente laisse indéfini ce qui en dépend. Un booléen part comme « oui » ou
« non ».

`publicodes-graph-compiler.adapter.ts` — `pnpm regles` écrit le graphe à côté des
règles, les tests le compilent, et le parcours ne lit que le JSON, sans
publicodes. Une règle sans formule est un fait ; une règle à formule devient un
graphe sur ces faits, qu'elle partage avec les autres. Le compilateur ne traduit
que les mécanismes que les règles emploient et s'arrête net sur un autre : le
graphe dirait sinon autre chose que les règles. Un oracle le compare à publicodes
dans les tests de chaque modèle. Une référence à `$SITUATION` ne vaut rien : seuls
les faits en reçoivent. Pour `variations`, le premier bras dont la condition vaut
« oui » l'emporte ; sans bras qui conclut, la règle ne s'applique pas. « et » et
« ou » suivent le sens de publicodes : un fait absent les laisse indéfinis tant
que rien ne conclut, et `null` (non applicable) vaut « non » dans « et ». Les
nœuds que rien n'atteint sont retirés du graphe écrit, et les autres renumérotés
dans le même ordre.

## `core/socle/questionnaire-engine/answered-questionnaire.vo.ts`

Un questionnaire répondu ne change pas et se calcule une seule fois : ses
accesseurs ne relisent rien. Valider une page donne de nouvelles réponses, qu'on
relit.

`openPage` donne la première page qui attend une réponse, sinon la dernière : une
seed rouvre ainsi sur sa page, avec un « Précédent ».

`commit` efface les réponses des questions devenues inapplicables et celles qui
dépendaient d'une réponse changée, et retire une réponse possible que sa question
ne propose plus. Une question à plusieurs places garde la sienne si une place
d'avant la pose, ou si une place d'après le peut ; une question que seul le
graphe masque la garde aussi.

`restore` relit le brouillon jusqu'à ce qu'il ne change plus : retirer une
réponse possible peut exclure une autre question de la page. `withDraft` fait
tenir le brouillon lieu des réponses de la page, pour qu'une réponse qu'il a
perdue ne revienne pas des réponses validées ; une question posée plus tôt garde
la sienne.

## `core/socle/questionnaire-engine/walk-progress.vo.ts`

`complete` veut dire qu'aucune question posée n'attend sa réponse ; la première
qui attend arrête la validation de toute la suite. Une question est inapplicable
quand ses gardes ne tiennent plus à toutes ses places alors que ce qu'elles lisent
est validé ; une question que le graphe masque, ou qui suit une question en
attente sur une page d'avant, n'en est pas. Une case seule oubliée revient
décochée, pas absente.

## `core/socle/questionnaire-engine/question-walk.service.ts`

Les questions se lisent dans l'ordre : chacune voit celles qui la précèdent et qui
sont validées, jamais la suite, et les incohérences ne voient pas non plus les
réponses des pages suivantes. Seules les pages posées après le verrou reçoivent
les cibles figées ; les autres lisent celles que le modèle calcule sur leurs
faits, même relues après le verrou.

Une question n'est « exclue » que si les pages d'avant n'attendent rien ; sinon
elle est seulement mise de côté pour cette lecture. Les réponses des questions
dont la première place suit la page ne sont pas lues ; celles acquises avant le
verrou, qui n'ont pas de page ici, restent.

## `core/socle/questionnaire-engine/answers/`

`given-answers.vo.ts` — une question sans réponse n'a rien de coché et n'est
aucune réponse possible, sans être pour autant un « non » : `hasAnswer` le
distingue. La carte des réponses est tenue hors de la classe, dans une weak map :
un champ, même privé, resterait lisible par `given["answers"]`. Le point d'entrée
n'expose pas cette carte au modèle.

`validated-answers.vo.ts` — c'est ce qui sépare un « non » d'un fait inconnu :
une case proposée et non cochée a été refusée, une case jamais montrée ne l'a pas
été. Deux jeux de questions validées se comparent sans dépendre de l'ordre des
clés ni de celui des cases cochées.

## `core/socle/questionnaire-engine/conditions/`

`guard-place.vo.ts` — ce que `answer()` lit dépend de l'endroit : sur sa page,
telles que saisies si elles se posent ; sur les pages d'avant, validées. Une
question qui ne se pose pas n'a pas de réponse, même si elle en garde une d'un
retour en arrière. Une réponse acquise avant le verrou, qui n'a pas de page ici,
se lit telle quelle ; dans un fait, `answer()` lit la réponse validée. Une garde
qui lit sa propre question, ou une question d'après elle, s'arrête sur une erreur
de déclaration ; une incohérence lit sa question et se déclare sur la plus tardive
de celles qu'elle lit.

`guard-reading.service.ts` — le service lit d'avance chaque question que citent
les conditions, les places sous une réponse, les incohérences, les réponses à
revoir et la condition qui rend la réponse obligatoire. Une question suivante
arrête tout, même si la condition est fausse : sans cela, l'erreur ne se verrait
que dans certains parcours.

`local-date-time.vo.ts` — une date s'écrit `AAAA-MM-JJ`, ou `AAAA-MM-JJTHH:mm`
avec l'heure. Les heures sont celles du patient, sans fuseau : on les compte
comme un instant UTC pour qu'un changement d'heure ne décale rien. Le jour à
Paris s'écrit par la locale suédoise, qui donne `AAAA-MM-JJ`. Une date illisible
n'est comparée à rien, et toute comparaison avec elle vaut « non ».

`question-positions.vo.ts` — une question a sa première place, puis des places
suivantes, chacune sur une autre page et du même côté du verrou. « Avant » et
« après » se lisent à la première place. Une question à une place de chaque côté
du verrou est refusée : le verrou fige sa réponse, elle ne se pose plus après lui.

`reads.vo.ts` — ce qui se lit dans une branche ne compte que quand la cible vaut
l'une de ses valeurs : ce que lit la fiche positive ne compte que pour une issue
positive. Les lectures se composent sans doublon.

`reading.vo.ts` — une lecture ne vaut rien seule, elle se lit dans le contexte de
l'endroit. `and` et `or` n'évaluent le second que si le premier ne conclut pas :
ses faits et ses cibles ne se calculent pas pour rien. `onBranch` se calcule
toujours, c'est celui qui l'affiche qui choisit la branche, mais la cible compte
toujours.

`reading.factory.ts` — `answer()` est la seule lecture d'une réponse, et le socle
la choisit selon l'endroit : dans une garde, les questions posées avant elle ;
dans un fait, les questions validées. Une question se lit par son objet, ou par
son id quand le modèle type ses ids.

## `core/socle/questionnaire-engine/page-commit.service.ts`

Les réponses de la page sont remplacées ; seules celles qui dépendaient d'une
réponse changée sont effacées, de proche en proche, et une réponse effacée compte
comme absente pour celles qui en dépendent. Une case seule oubliée repart
décochée (`false`), parce qu'une case décochée sur une page validée vaut « non »,
pas « inconnu ».

Deux adresses sont la même quel que soit l'ordre de leurs champs : une seed ne les
range pas forcément comme l'écran.

## `core/socle/questionnaire-engine/question/address.vo.ts`

Un champ qui ne se demande pas est absent, comme un champ facultatif resté vide.
Une adresse validée n'a plus d'espace en début ni en fin de champ, mais garde les
accents et la casse de la saisie. Une adresse dont il ne reste aucun champ n'est
plus une réponse.

## `core/socle/questionnaire-engine/question/asked/address.vo.ts`

En France, le code postal fait cinq chiffres et le pays ne se demande pas ; à
l'étranger, le pays est attendu et le code postal est libre, et peut manquer.
C'est la question qui dit le mode, jamais la page. L'adresse est réduite aux
champs qui se demandent ; le pays d'une adresse repassée en France s'y perd.

Des espaces seuls ne sont pas une saisie. Le code postal français se juge sans ses
espaces extrêmes, puisqu'ils seront retirés.

## `core/socle/questionnaire-engine/question/asked/answer-problem.vo.ts`

Ce qui ne va pas dans une saisie se dit par sa nature, et l'écran en écrit le
message. Les phrases livrées par l'éditeur — un blocage, une incompatibilité, une
incohérence — restent dans le problème telles quelles : une API doit pouvoir les
donner. Les bornes d'une date s'écrivent au format ISO, comme la réponse.

## `core/socle/questionnaire-engine/question/asked/choices.vo.ts`

Une réponse ne garde que les réponses possibles qui se proposent, et rien si elle
n'en garde aucune. Le contrôle d'incompatibilité existe pour une réponse venue
d'ailleurs que de l'écran, comme une seed : l'écran, lui, ne laisse pas cocher
deux réponses incompatibles. La première réponse cochée qui bloque donne le
blocage.

## `core/socle/questionnaire-engine/question/asked/common.vo.ts`

Une question posée ne porte que des données : elle passe en JSON telle qu'une API
la donnera. Tant qu'il reste une incohérence, la question n'est pas validée. Une
erreur de format s'affiche seule ; sinon, chaque incohérence avec une autre
réponse a son message. Seule une question à choix peut proposer de faire une
nouvelle simulation.

## `core/socle/questionnaire-engine/question/asked/context.vo.ts`

Le contexte d'une question est le bout du chemin d'une réponse : réponses →
validées → faits → cibles. Le moteur fait les deux premières étapes, dans l'ordre
des questions ; le modèle fait les deux dernières par son `Pipeline`, sans la
complétude que seule la préconisation impose. Faits et cibles ne se calculent
qu'à la première lecture, une fois par contexte.

Sur une page posée après le verrou, les cibles figées l'emportent ; un modèle sans
règles laisse les cibles telles que le verrou les donne.

## `core/socle/questionnaire-engine/question/asked/inputs.vo.ts`

Une saisie blanche de texte manque, et se dit avec la phrase de l'éditeur s'il en
a une. Les bornes d'une date s'écrivent comme la réponse, au format ISO : l'ordre
des textes est alors celui des dates. Une case seule vaut `true` ou `false` :
décochée sur une page validée, elle vaut `false`.

La validation d'une date passe par `setUTCFullYear`, qui garde les années à deux
chiffres que le navigateur donne en cours de saisie (`0020`).

## `core/socle/questionnaire-engine/question/asked/question.vo.ts`

La question déclarée porte des fonctions — ses conditions, ses libellés du
moment. La question posée n'en porte aucune : elle passe en JSON, telle qu'une API
la donnera, et `askedQuestion` la relit.

## `core/socle/questionnaire-engine/question/declared/anchors.vo.ts`

Une place sous une réponse peut ne valoir que tant qu'une condition tient : la
réponse ne compte alors pour la garde de la question qu'avec elle. L'écran choisit,
parmi les places qui valent, celle dont la réponse a été sélectionnée la première.

## `core/socle/questionnaire-engine/question/declared/choices.vo.ts`

Les réponses possibles gardent l'ordre du catalogue de l'éditeur. Une clé qui a
l'air d'un entier est refusée : JavaScript la rangerait avant les autres, et
l'ordre changerait sans rien dire.

Une liste déroulante ne valide rien d'elle-même, sa page garde son bouton. La
réponse exclusive se règle comme les autres : la cocher décoche les autres, et
inversement. Deux réponses incompatibles s'excluent sans toucher au reste, et leur
explication s'affiche.

## `core/socle/questionnaire-engine/question/declared/inconsistencies.vo.ts`

Une incohérence lit les questions d'avant et celle de sa question ; le socle
vérifie ce qu'elle lit, et le graphe de pertinence s'en sert. Une réponse à revoir
n'est citée qu'une fois, dans l'ordre des incohérences.

## `core/socle/questionnaire-engine/question/declared/inputs.vo.ts`

Chaque saisie n'a que ses réglages : `min` n'existe pas sur un texte. Pour une case
seule, `box` est le texte de la case ; sans lui, le libellé est celui de la case et
il n'y a pas de titre au-dessus.

Sans `dependsOn`, une adresse déjà saisie survit à un changement de mode et se
relit dans le nouveau.

## `core/socle/questionnaire-engine/question/declared/page.vo.ts`

Une condition de page s'ajoute à chacune de ses questions : une page dont aucune
question ne se pose est sautée, sans rien de plus à déclarer. Une question qui
s'affiche sous une réponse d'une autre page s'affiche à son rang. Une question ne
peut pas s'afficher sous une question qui ne la précède pas sur la page.

## `core/socle/questionnaire-engine/question/declared/possible-answer.vo.ts`

Une réponse possible ne change pas : chaque réglage donne une copie. Chaque
`offeredWhen` s'ajoute, et une réponse qui ne se propose plus perd sa condition.
`blocks` arrête le questionnaire sur sa page tant que la réponse reste choisie.
`offersRestart` dit qu'une nouvelle simulation seule en sort : aucune correction ne
lève ce blocage.

L'ordre des réponses possibles ne retire rien : une réponse hors de l'ordre se
règle encore, et peut servir de réponse exclusive. Un saut de ligne dans la
description commence une ligne.

## `core/socle/questionnaire-engine/question/declared/question.vo.ts`

Une question déclarée ne change pas, chaque réglage donne une copie. `appliesWhen`
et `mattersWhile` s'ajoutent aux mêmes conditions : la question se pose quand
toutes tiennent. `alwaysAsked` se pose même si sa réponse ne change rien : une
question que rien ne lit attend ainsi la décision de l'éditeur.

`unlessAskedBefore` est une place suivante : une seule réponse, sous son id, et la
question ne s'y pose que si elle ne s'est pas posée plus tôt. Une incohérence se
déclare sur la plus tardive des questions qu'elle lit. `requiredWhen` rend d'abord
la question facultative, puis obligatoire quand sa condition tient.

## `core/socle/questionnaire-engine/question/question.types.ts`

Une question absente des questions validées n'est pas validée : elle ne se posait
pas, ou elle attend encore sa réponse. `offered` absent veut dire une saisie
libre ; `answer` absent, une question facultative restée sans réponse.

`ReadByObject` existe parce que le type `Questions` d'un modèle se tire de ses
propres déclarations : elles ne peuvent pas le lire, et lisent donc les questions
par leur objet. `askedIn` est écrite en méthode pour que TypeScript compare ses
paramètres dans les deux sens, et laisse le moteur de questionnaire recevoir les
questions typées d'un modèle.

## `core/socle/questionnaire-engine/question/dependency.vo.ts`

`dependsOn` porte sur une question entière, ou seulement sur certaines de ses
réponses possibles : cocher un accident en plus ne change rien, cocher une autre
séance efface la réponse. La dépendance réduit la réponse à ces réponses
possibles, et rien de coché parmi elles vaut une liste vide, qui diffère donc de la
réponse entière.

## `core/socle/questionnaire-engine/question/possible-answer.types.ts`

L'aide d'une réponse possible est un intitulé qui se déplie sur une liste : la
déplier n'est pas répondre.

## `core/socle/questionnaire-engine/question/question-id.vo.ts`

Une question se désigne par son objet ou par son id ; le moteur range les réponses
par id, donc tout ce qui accepte les deux formes passe par cet objet valeur.

## `core/socle/relevance/relevance-graph.vo.ts`

Fermer une lecture hors de ses branches puis la restreindre aux faits figés donne
le même graphe que restreindre puis fermer : une section se ferme donc une fois
pour toutes. Quand chaque branche s'ouvre, la règle garde sa valeur ; sinon elle
vaut la même constante `null`.

## `core/socle/relevance/askability.service.ts`

Une question inconnue de la carte reste vivante. Une garde qui lit un fait imposé
par la décision, ou un fait qu'aucune lecture ne déclare, ne permet pas de dire la
question morte : elle reste vivante.

## `core/socle/simulation/answer-correction.vo.ts`

Une correction reprend, dans cet ordre : une question devenue nécessaire sur une
page d'avant l'origine, et la correction continue ; sinon la page d'origine si elle
se pose encore, avec son brouillon relu ; sinon la page qui attend une réponse ;
sinon l'étape s'achève.

## `core/socle/simulation/page-refusal.error.ts`

Une page ne se valide qu'entière et cohérente, quel que soit l'appelant : l'écran,
mais aussi un appel direct au moteur. Le refus dit quelles questions sont en faute,
et pourquoi.

## `core/socle/simulation/preconisation.service.ts`

Seules les parties d'avant le verrou font la préconisation. Ses faits lisent aussi
les questions validées : une réponse possible qui ne s'est pas proposée n'a pas été
refusée. Une réponse qu'un retour en arrière a laissée sans objet ne passe pas le
verrou : rien de ce qui suit ne la lit.

## `core/socle/simulation/questionnaire-reading.service.ts`

Les réponses se lisent, avant le verrou, dans les parties qui mènent au premier
résultat ; après, dans toutes les pages, sous les cibles que le verrou a figées.
Répondre à une question d'après le verrou, c'est l'avoir franchi : les réponses
mènent alors au cerfa daté du jour donné, ou au complément.

## `core/socle/simulation/result-context.vo.ts`

Un résultat ne suppose rien : il lit les faits et les cibles de la préconisation
tels qu'ils sont, et `cibleAssuming` lève une erreur. Son jour est celui de la
complétion, à Paris.

## `core/socle/simulation/simulation-stage.vo.ts`

Le jour du cerfa reste figé tant que le complément n'est pas validé à nouveau.
`next` ne change pas d'étape sur le cerfa ; `previous` ramène du cerfa au
complément, du résultat au questionnaire.

## `core/socle/simulation/stage-pages.vo.ts`

On peut aller sans rien répondre de plus jusqu'à la première page qui attend une
réponse, elle comprise. La page courante est la première qui attend, sinon la
dernière.

## `core/socle/simulation/text-edits.vo.ts`

Une entrée de texte réécrit est un nom que le résultat choisit : le socle ne sait
pas ce qu'elle désigne. Un texte validé, même vide, remplace celui que le résultat
composerait. Le brouillon garde la saisie telle quelle, sauf qu'un retour CRLF
devient LF, pour que la mesure et l'écriture voient le même texte (spec médicale
§ 7).

## `core/socle/model.factory.ts`

`#shown` réunit tout ce que lisent les résultats : le premier, le choix du
document, son titre, son titre d'attente, son texte, son libellé de départ, puis
le besoin du prescripteur. C'est cette lecture qui donne à la pertinence les
branches des résultats.

## `core/socle/model.types.ts`

Rien ne s'affiche dans le métier : l'écran du modèle s'y ajoute, et le socle
déroule le parcours sans lire aucune clé du modèle.

Les documents sont indexés par leur clé (le support) : le métier dit ce que vaut
chaque entrée, l'écran dit où elle s'écrit, pour la même clé et le même DTO. Une
question de `measured` s'écrit telle quelle dans un texte strict du document et sa
saisie a un compteur mesuré sur le document ; sans elle, aucun compteur.

`intent` à `null` veut dire qu'on ne sait pas : l'avis n'est pas proposé et le
journal des parcours n'en reçoit rien ; ce qu'il lit compte. `startLabel` à `null`
veut dire que cette préconisation ne complète rien ; il ne se pose pas non plus
tant que le complément n'a ni page ni document. `pendingTitle` tient le titre tant
que le document n'est pas prêt — pendant sa génération, après un échec, ou quand un
texte reste à réécrire — et, sans lui, `title` vaut.
