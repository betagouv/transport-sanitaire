# ADR-0012 - La production se déploie par le tag d'une app

> Statut : **décidé** · 2026-12-03 · Remplace le déploiement de la production depuis `main` et la branche `staging`

**Contexte.** Deux apps sont en production, le simulateur et le dashboard.
Scalingo les déployait toutes deux depuis `main`, et une livraison se terminait
par la fusion de `staging` dans `main`. Livrer le simulateur mettait donc aussi
en production les commits du dashboard que personne n'avait encore recettés, et
l'inverse, alors qu'une livraison ne concerne qu'une app.

**Décision.** La production ne suit plus aucune branche. La publication de la
release d'un tag `<app>@X.Y.Z` lance le workflow `mise-en-production`, qui
demande à Scalingo de déployer ce tag sur l'app de production nommée par le
tag, et sur elle seule. Le déploiement automatique de Scalingo est coupé en
production.

`staging` disparaît. `main` est la seule branche longue : tout travail y arrive
par une PR (GIT-009), et Scalingo la déploie en préprod à chaque fusion.

**Pourquoi le tag.** Il existait déjà, il est propre à chaque app, et il
désigne un commit précis : la version en production se lit dans la liste des
releases, et revenir en arrière, c'est redéployer le tag précédent. Une branche
de production par app aurait découplé tout autant, au prix d'une branche longue
de plus par app et d'un ruleset pour chacune.

**Conséquences.**

- La livraison perd la fusion de `staging` dans `main`, et le rapatriement de
  `main` qui la précédait parfois.
- Le dépôt porte un secret de plus, `SCALINGO_API_TOKEN`, et trois variables :
  `SCALINGO_REGION` et le nom de l'app Scalingo de production de chaque app.
- Une app de production de plus demande une ligne dans le `case` du workflow
  et sa variable.
- Un correctif urgent se tague sur une branche tirée du tag en production,
  quand `main` porte du travail qui n'est pas prêt (GIT-009). Le workflow
  n'exige donc pas que le commit du tag soit dans `main`, seulement que sa CI
  soit verte.
- Un commit fusionné dans `main` n'est en production qu'à la livraison
  suivante de son app.
