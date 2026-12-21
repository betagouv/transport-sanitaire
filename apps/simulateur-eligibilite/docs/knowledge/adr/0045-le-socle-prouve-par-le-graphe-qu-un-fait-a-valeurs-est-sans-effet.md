# ADR-0045 - Le socle prouve par le graphe qu'un fait à valeurs est sans effet

> Statut : **décidé** · 2026-12-21

**Contexte.** Le contrat de la v10.2.4 demande de ne poser la question du couple de
lieux d'un HTNM que si elle peut changer la décision : le fait
`fait_htnm_couple_sans_effet_prouve` vaut oui quand toutes les valeurs encore
compatibles du couple mènent à la même issue, au même motif déterminant, au même
financeur, au même document et à la même conduite avant R2. Exécuter les règles
pour chaque valeur ne prouve rien tant que d'autres faits restent inconnus : les
résultats valent tous « pas encore calculable », et cette égalité se lit à tort
comme une preuve. Écrire la preuve dans les règles de l'éditeur la ferait
recopier à chaque fait à valeurs.

**Décision.** Un fait du socle se déclare `unFaitSansEffet(nom, { fait, cibles })` :
il nomme le fait à valeurs et les cibles à comparer, et reste déclaré dans son
fichier (ARCH-006). Le socle le calcule en second temps, après les autres faits :
il fige les faits établis sauf le fait à valeurs et le fait prouvé, restreint les
racines des cibles nommées à chaque valeur du domaine, et vaut oui si chaque cible
mène au même nœud pour toutes les valeurs. Sinon, ou quand le fait à valeurs est
déjà établi, le fait est omis, jamais « non ». Le calcul réutilise le graphe
restreint d'ADR-0035 et garde un cache par jeu de faits figés.

**Conséquences.** La preuve suit le graphe de chaque livraison sans règle écrite à
la main, et vaut pour tout fait à valeurs. Une déclaration qui nomme un fait ou une
cible absents du graphe échoue au calcul, plutôt que de conclure. Comme la preuve se
recalcule quand un fait encore libre change, la pertinence peut laisser la question
se poser tant qu'une autre réponse peut départager les valeurs ; une preuve ne
devient une réponse du patient dans aucun cas.
