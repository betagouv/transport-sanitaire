# ADR-0044 - Le socle ne propose qu'une option que le graphe dit utile

> Statut : **décidé** · 2026-12-21

**Contexte.** ADR-0035 fait sauter une question que le graphe dit sans effet. Le
même graphe ne filtrait pas les options d'une question à choix multiples :
Q2.2.1 proposait l'examen prénatal et les situations que les faits du trajet
excluaient déjà. Écrire une garde par option aurait répété une règle que
l'éditeur change à chaque livraison, et n'aurait pas permis de sauter l'écran
quand plus rien n'y change la suite.

**Décision.** Le socle retient l'option lue dans une condition, et la pertinence
dit si une option compte à une place donnée : elle suit les faits et les gardes
qui lisent cette option, ou la question entière, dans le graphe restreint comme
pour une question. Une question qui le demande par `.offersOnlyWhatMatters()`
ne propose qu'une option qui compte, sauf une option déjà cochée et compatible ;
l'exclusive suit les autres. Une option dévoilée qui ne compte pas disparaît
avec son action. La question ne se pose que si l'une de ses options principales
compte, et cette règle remplace pour elle celle de l'incohérence qui la garde. La
compatibilité avec les lieux reste une garde `offeredWhen` écrite dans le
modèle, option par option. Q2.2.1 est la première question à demander ce
filtrage.

**Conséquences.** Une question ne propose plus une option sans vérifier que le
graphe la dit utile, et le filtrage suit chaque livraison de l'éditeur. Le coût
d'une option suit celui d'une question : le graphe restreint et des caches par
question et par option. Une option filtrée n'entre pas dans les valeurs offertes
à la validation et ne compte pas comme un « Non ». Les gardes `offeredWhen`
restent pour ce que le graphe ne dit pas, comme le conflit de lieux.
