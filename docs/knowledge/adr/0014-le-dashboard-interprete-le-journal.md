# ADR-0014 - Le dashboard interprète le journal

> Statut : **décidé** · 2026-12-10

> **Mise à jour 2026-12-15, le simulateur date la première simulation au
> référentiel.** La décision est précisée : le serveur du simulateur lit son
> journal pour une seule chose, écrire dans le référentiel la date de première
> simulation de chaque établissement diffusé. C'est un enrichissement du
> référentiel de diffusion, pas une qualification pour les indicateurs : il ne
> calcule aucun indicateur, n'applique aucune règle de clôture, n'écrit rien dans
> le journal et ne qualifie aucune simulation. La qualification pour les
> indicateurs reste au dashboard, qui lit cette date comme une donnée du
> référentiel, au même titre que la date de diffusion. Toute autre interprétation
> du journal hors du dashboard reste refusée en revue.

**Contexte.** Le simulateur écrit un journal d'événements bruts : un affichage,
un geste, une clôture, datés et versionnés. Ses indicateurs se calculent à
partir de ce journal, et un même chiffre ne doit pas dépendre de l'endroit qui
l'interprète. La règle R12, qui lit qu'une simulation est close après 30 minutes
sans geste et rouverte par le geste suivant, demande l'historique complet d'une
simulation : clôtures annulées, dernière activité, reprise. Le tableau de bord
de l'éditeur est livré par nous, et Loïc n'a ni paquet ni mise à jour à
recevoir.

**Décision.** Le journal remonte des données brutes : ni l'API du journal ni le
simulateur ne qualifient une simulation. Le serveur du dashboard les interprète,
R12 comprise, en une seule implémentation, écrite selon les conventions du
dashboard. Le seuil et son identifiant vivent dans un fichier de configuration à
côté du code, `apps/dashboard/server/journal/regle-r12.json` ; changer le seuil
change l'identifiant (`R12/2`, `R12/3`…), et le résultat du calcul porte la
règle qu'il applique. Chaque app teste ce qu'elle fait : le simulateur ce qu'il
émet, le dashboard son calcul sur des événements écrits, conformes au schéma
qu'il garde. Un calcul ou un schéma livré par l'éditeur ne se recopie plus : il
se compare.

**Pourquoi.** Une règle calculée à deux endroits finit par diverger, et le
chiffre du dashboard ne se réconcilierait plus avec la recette. Le journal reste
le même contrat fermé, que l'éditeur fait foi : y ajouter une qualification
sortirait de son schéma. Le seuil dans un fichier identifié rend un changement
de délai visible dans la recette et dans le résultat du calcul, sans toucher au
journal.

**Écarté.**

| Option | Pourquoi non |
|---|---|
| Un paquet partagé du monorepo pour le schéma | le besoin n'a jamais été exprimé, et le risque est faible : le dashboard garde son schéma |
| Un journal témoin partagé entre les apps | vérifier que la donnée part est trop défensif ; la surveillance du simulateur y répond dans un autre chantier |
| Le calcul R12 dans l'API du journal | le journal ne qualifie rien : l'API rendrait une lecture, pas des données brutes |
| Recopier le réducteur de l'éditeur comme oracle des tests | un calcul livré ne dit pas ce qu'on attend ; les valeurs attendues viennent du plan de marquage |

**Conséquences.**

- L'ADR-0042 du simulateur est complété : son réducteur n'est plus l'oracle des
  tests.
- La revue vérifie qu'aucune interprétation du journal n'apparaît hors du
  serveur du dashboard.
- Changer le seuil de R12 demande une PR, qui change l'identifiant de la règle,
  puis une livraison du dashboard.
- Le correctif de l'historique ne change aucun chiffre affiché : les agrégats
  publiés lisent le statut courant, pas l'historique.
