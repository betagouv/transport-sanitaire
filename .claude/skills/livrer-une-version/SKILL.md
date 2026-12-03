---
name: livrer-une-version
description: Livrer une version d'une app : numéro, entrée de CHANGELOG, montée du package.json par une PR vers main, tag `<app>@<version>`, release GitHub, dont la publication déploie l'app en production. À charger dès qu'il s'agit de livrer, publier, étiqueter ou « sortir une version ».
---

# Livrer une version

Ce skill ne porte aucune connaissance : tout est dans la documentation du
dépôt. Lis-la avant d'agir, puis suis-la.

| Ce qu'il faut savoir | Où |
|---|---|
| ce qu'une livraison produit, le numéro, le format du journal, du tag et de la release | [`docs/knowledge/contributing/livraisons.md`](../../../docs/knowledge/contributing/livraisons.md) |
| **la marche à suivre**, commande par commande | même page, section « Livrer, pas à pas » |
| la branche, la PR vers `main`, le message de commit | [`docs/knowledge/contributing/regles-git.md`](../../../docs/knowledge/contributing/regles-git.md) (GIT-003 à GIT-009) |
| pourquoi la production se déploie par le tag d'une app | [`docs/knowledge/adr/0012-la-production-se-deploie-par-le-tag-d-une-app.md`](../../../docs/knowledge/adr/0012-la-production-se-deploie-par-le-tag-d-une-app.md) |
| la configuration de l'app sur Scalingo | le `README.md` de l'app |

Suis les six étapes de « Livrer, pas à pas » dans l'ordre. Deux d'entre elles
attendent le relecteur : le numéro de version, puis la fusion de la PR de
livraison.
