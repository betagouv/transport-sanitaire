# Dashboard Transport sanitaire

Le serveur Express présente les six pages du dashboard aux comptes autorisés.
L’application lit le journal du simulateur côté serveur. Les réponses aux filtres
contiennent des agrégats. Les identifiants de simulation et le jeton du journal
restent côté serveur.

## Commandes

| Commande | Fonction |
|---|---|
| `pnpm --filter dashboard dev` | démarre Vite pour travailler sur l’interface |
| `pnpm --filter dashboard build` | construit l’interface dans `dist/` |
| `pnpm --filter dashboard start` | sert l’interface et ses API sur `PORT` |
| `pnpm --filter dashboard journal:verifier` | vérifie l’accès au journal en lisant une page depuis le serveur |
| `pnpm --filter dashboard seuils:comparer --as-of <date ISO>` | compare les seuils d’inactivité de 10, 15 et 30 minutes sur le journal, sans sortie par simulation |
| `pnpm --filter dashboard compte:empreinte` | prépare le premier compte à partir d’une entrée standard masquée |
| `pnpm --filter dashboard test` | vérifie l’accès, la lecture et les calculs avec les témoins locaux |
| `pnpm --filter dashboard verifier` | lance Biome, le contrôle des types, les tests et le build |

## Configuration de l’application

Le dashboard est hébergé en production. La recette locale utilise des données
de test. Après publication de la release du tag « dashboard@X.Y.Z », vérifier
le rendu et les volumes sur le domaine officiel avec un compte autorisé.
Le dashboard ne dispose pas de préproduction. Le Procfile et les scripts
racine sélectionnent cette app avec `DEPLOY_APP=dashboard`.
Voir la [procédure de livraison](../../docs/knowledge/contributing/livraisons.md).

| Variable serveur | Usage |
|---|---|
| `DATABASE_URL` ou `SCALINGO_POSTGRESQL_URL` | Connexion PostgreSQL autorisée à créer les tables `dashboard_*`. Utiliser une base ou un schéma réservé au dashboard. |
| `JOURNAL_READ_TOKEN` | Secret de lecture du simulateur : le journal et la liste datée des établissements déployés. Le front ne le reçoit jamais. |
| `DASHBOARD_OWNER_EMAIL` | Adresse du propriétaire qui gère les accès. |
| `DASHBOARD_OWNER_PASSWORD_HASH` | Empreinte du mot de passe du premier compte, utilisée à l’initialisation. |
| `DASHBOARD_ORIGIN` | Origine HTTPS autorisée pour les requêtes du navigateur. Valeur par défaut : `https://data.transportsanitaire.beta.gouv.fr`. |
| `DASHBOARD_JOURNAL_ENVIRONMENT` | Environnement producteur à restituer. Par défaut : `simulateur-transports-sanitaires-production`. |

Préparer l’empreinte sur un poste de confiance. Exemple pour Bash dans
`apps/dashboard` avec Node 24. Le mot de passe n’apparaît ni dans l’historique
du shell ni à l’écran.

```bash
read -r -s -p 'Mot de passe du premier compte : ' dashboard_secret
printf '\n' >&2
printf '%s' "$dashboard_secret" | node server/acces/preparer-proprietaire.mjs
unset dashboard_secret
```

Placer l’empreinte dans les variables du serveur. L’initialisation insère le
propriétaire une seule fois. La ligne appartient ensuite à PostgreSQL.
Une réinitialisation depuis le dashboard ferme les sessions du compte. Le retrait
révoque immédiatement son accès. Le propriétaire crée et gère les lecteurs sans
SMTP. Une session expire après 30 minutes sans activité ou après huit heures.

## Journal, filtres et recette

Le serveur lit les pages dans l’ordre. Le cache des événements et leur curseur
restent en mémoire. Un redémarrage relit le journal du simulateur. Une lecture
interrompue conserve le dernier jeu complet. La dernière page est rejouable.
Le tableau de bord ignore les tests et sépare les environnements. PostgreSQL conserve les comptes et les sessions du dashboard. Attendre la fin de la première lecture
pour recetter les données. Un échec du journal laisse la gestion des comptes
accessible. Une seule instance web est prévue pour les périodes figées en mémoire.

Le serveur calcule le cycle d’une simulation à la lecture du journal. Une
simulation sans geste pendant 30 minutes se lit close, et le geste suivant
annule cette clôture en la gardant dans l’historique. Le seuil et l’identifiant
de la règle sont dans `server/journal/regle-r12.json`. Rien de cette
interprétation ne sort du dashboard : ni l’API du journal ni le simulateur ne
qualifient une simulation (ADR-0014). Le script `seuils:comparer` rejoue ce
calcul aux seuils de 10, 15 et 30 minutes sur le journal, à une date d’arrêt
obligatoire, et ne rend que des agrégats, sans ligne par simulation. Il garde
les seuls parcours que le dashboard qualifie, et sépare le début de la
couverture de celui des parcours analysés.

Les six pages reprennent le catalogue de 67 mesures. Une mesure non raccordée
ou sans couverture vérifiée est affichée comme indisponible. Les taux gardent
leur dénominateur, y compris si celui-ci est nul. La liste datée des
établissements déployés se lit sur la route du simulateur, sous le jeton du
journal : sans elle, les taux d’adoption restent indisponibles. Les preuves de
validation de page pour P09 restent à raccorder avant l’ouverture complète. Les
témoins utilisent exclusivement des parcours fictifs. L’empreinte, la liste des
comptes et les données de production ne font pas partie du dépôt.

### Recette des six pages

Avec les réglages initiaux du navigateur, les 67 blocs restituent au moins une
valeur chiffrée sur les parcours fictifs contenant un historique antérieur à
la période. Sur cette sélection, 55 blocs ont une couverture complète et 12
une couverture partielle : ID07, ID08, A01 à A03, A08, A09, A11, A16 et P07 à
P09. La rétention A10 indique depuis quelle date la première action est observable dans le journal. Une interruption de collecte signale une couverture partielle.
Le nombre d’établissements observés reste affiché lorsque la liste datée
nécessaire au taux d’adoption manque. Dès qu’elle se lit, A01 à A03 prennent
pour base les établissements déployés dans la période, y compris sans usage,
parmi ceux que retient la barre de filtres, et le parent technique des cadres
hors établissement sort de toute la page. Les tableaux A08, A09, A11 et A16
ne signalent le référentiel daté indisponible que si la liste ne se lit pas.
Quand elle se lit, A08 et A16 donnent une ligne à zéro, sans service, à chaque
établissement déployé de la base d’adoption qui n’a aucune simulation dans la
période. Les
expositions aux questions sont restituées même si l’abandon ne peut pas être
attribué à une page.

Après déploiement, vérifier que la session anonyme renvoie HTTP 401, puis
ouvrir les six pages avec un compte du dashboard. Vérifier la période, le
volume des simulations et les limites de couverture sur le journal réel.
