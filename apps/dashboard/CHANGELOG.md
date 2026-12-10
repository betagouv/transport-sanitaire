# Journal des versions

Ce qui change d'une version à l'autre. Le titre renvoie à la release GitHub ;
chaque ligne renvoie à son commit et commence par un verbe, comme le sujet du
commit lui-même.

## [0.3.4](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.3.4), 10 décembre 2026

Depuis la 0.3.3, le tableau de bord lit le nouveau format du journal des parcours, qu'écrit la version 1.5.0 du simulateur.

### TL;DR

- Les événements au nouveau format sont comptés au lieu d'être écartés comme incompatibles.

### 🐛 Corrections

- [8d8e50d](https://github.com/betagouv/transport-sanitaire/commit/8d8e50d) : lit les entrées du journal au schéma 5, à côté du schéma 4, et leur garde leur rang.

### ♻️ Sous le capot

- [a449ac0](https://github.com/betagouv/transport-sanitaire/commit/a449ac0) : retire les commentaires du code et en interdit de nouveaux, sans changer ce que montre le tableau de bord.

### ✅ Tests

- [029e1f8](https://github.com/betagouv/transport-sanitaire/commit/029e1f8) : nomme les tests par leur sujet plutôt que par un numéro de version.

## [0.3.3](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.3.3), 4 décembre 2026

Depuis la 0.3.2, les tableaux d’activité présentent les établissements et services dans l’ordre du staging, y compris lorsqu’une simulation est reçue en retard.

### TL;DR

- Un établissement ou un service manquant est nommé dans sa colonne. Le tri manuel reste appliqué avant la pagination.
- Les infobulles de répartition, de parcours et de rétention précisent le nombre et la part. Les pourcentages sans base et la mention de couverture partielle reprennent la présentation du staging.

### 🐛 Corrections

- [0d5c09d](https://github.com/betagouv/transport-sanitaire/commit/0d5c09d4fd6efa254aacb8920fc09a8193ac5896) : restitue l’ordre du journal et les libellés vérifiés en comparant les six onglets sur trois périodes. Validateurs de données, calculs du cycle de vie et regroupement des abandons par questionnaire conservés.

## [0.3.2](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.3.2), 4 décembre 2026

Depuis la 0.3.1, les six onglets reprennent les tableaux, les graphiques et les libellés validés sur le staging.

### TL;DR

- Chaque tableau de données permet de trier les lignes par colonne. Les parts sont représentées par des barres et les libellés reprennent ceux du staging.
- Les légendes présentent les totaux de la période. Le tableau des abandons distingue les questionnaires différents.

### 🐛 Corrections

- [9d8ae0d](https://github.com/betagouv/transport-sanitaire/commit/9d8ae0d55d0283250cf25faf1a3941a71ce62a92) : restitue les sous-titres, les proportions et les totaux à côté des graphiques, et trie toute la sélection sur la valeur affichée.

## [0.3.1](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.3.1), 4 décembre 2026

Les fenêtres de gestion des accès et les états de connexion retrouvent les dimensions et les styles du staging de référence, en clair et en sombre.

### TL;DR

- Rétablit les champs pleine largeur dans les fenêtres de création et de changement de mot de passe.
- Aligne le panneau Paramètres et les écrans de connexion sur ordinateur et mobile.

### 🐛 Corrections

- [5f1f374](https://github.com/betagouv/transport-sanitaire/commit/5f1f3745f605001cdc3c9e378f087fefd719e44f) : applique les bordures, les espacements et la typographie prévus aux formulaires et à leurs états.

## [0.3.0](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.3.0), 4 décembre 2026

Les propriétaires et les lecteurs disposent de parcours de connexion et de paramètres adaptés à leur rôle. Les sélections multiples et la mesure des documents affichés reprennent le comportement validé sur le staging.

### TL;DR

- Permet au propriétaire de créer, rechercher, réinitialiser et retirer les accès lecteurs depuis une page dédiée.
- Affiche toutes les cases cochées par défaut et permet d’exclure une seule option ou de vider une sélection.
- Compte et représente dans la courbe les simulations avec une PMT, une DAP ou une PMT enfant affichée et toujours valide.

### ✨ Nouveautés

- [092bf4c](https://github.com/betagouv/transport-sanitaire/commit/092bf4ca115dc2a76de7f7663b415d1fbfcd7771) : réunit les actions de compte dans les paramètres, simplifie la sélection dans les filtres et rapporte les prescriptions affichées à toutes les simulations initiées.

## [0.2.7](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.7), 4 décembre 2026

Les aides des indicateurs s’ouvrent avec un exemple correspondant à la sélection en cours, même lorsque les cartes se chargent à des vitesses différentes.

### TL;DR

- Rend le bouton d’information disponible dès que son indicateur a reçu les données de la sélection.

### 🐛 Corrections

- [36826ab](https://github.com/betagouv/transport-sanitaire/commit/36826ab289aa3a57c0d013e8553828a9d43dd7d2) : évite de conserver un message de chargement dans l’exemple de lecture après un clic rapide ou un changement de filtre.

## [0.2.6](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.6), 4 décembre 2026

Les boutons d’information expliquent les indicateurs des six pages avec les fiches du staging et des exemples calculés sur la sélection affichée.

### TL;DR

- Affiche la définition, la formule, l’interprétation et un exemple de lecture pour chaque indicateur doté d’une aide.
- Détaille les colonnes et les états des tableaux. Distingue les aides Éligibilité et Prescription dans la répartition des modes de transport.

### 🐛 Corrections

- [b66344b](https://github.com/betagouv/transport-sanitaire/commit/b66344b25df3304630947afcd28fd0ea570e2e36) : remplace les résumés techniques par les 52 aides validées et relie leurs exemples aux données et aux filtres du bloc.

## [0.2.5](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.5), 3 décembre 2026

Le bandeau des six pages distingue les simulations initiées sur la sélection et les parcours incomplets exclus depuis le début du journal.

### TL;DR

- Affiche le même nombre de parcours incomplets lorsqu’on change les dates, l’établissement, le service ou la version à heure de mise à jour identique.

### 🐛 Corrections

- [0961200](https://github.com/betagouv/transport-sanitaire/commit/0961200f665823ccbdb9cc756f32c973b32cb699) : compte une seule fois les parcours dont le démarrage ou un événement manque et conserve la disponibilité propre aux indicateurs de la sélection.

## [0.2.4](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.4), 3 décembre 2026

Les cartes et les courbes conservent les simulations exploitables lorsqu’une partie de la période est mal couverte.

### TL;DR

- Signale les jours partiellement couverts et préserve les observations de la période. Une absence de collecte reste indéterminée.
- Distingue deux services de même identifiant dans des établissements différents.
- Conserve les motifs observés et situe la première action des établissements dans l’historique disponible.
- Affiche les motifs relevés, les modes de chaque groupe observé et les résultats confirmés par établissement.

### 🐛 Corrections

- [2e76ece](https://github.com/betagouv/transport-sanitaire/commit/2e76ece) : isole les parcours inexploitables, vérifie les heures écoulées et applique le filtre Service au couple établissement–service.
- [75c1075](https://github.com/betagouv/transport-sanitaire/commit/75c1075) : restitue les motifs renseignés et la rétention des établissements sur les parcours exploitables, avec les limites de lecture de chaque mesure.
- [4d86872](https://github.com/betagouv/transport-sanitaire/commit/4d86872) : sélectionne les lignes de tableaux correspondant aux observations et applique les filtres par issue ou document aux courbes des modes.

## [0.2.3](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.3), 3 décembre 2026

Le dashboard peut calculer une période qui contient des parcours pour lesquels le journal fournit un nom d’établissement ou de service.

### TL;DR

- Rétablit les chiffres et les courbes en présence de libellés de rattachement et conserve ces libellés dans les filtres.
- Permet de sélectionner les deux dates d’une période personnalisée.

### 🐛 Corrections

- [db1c61d](https://github.com/betagouv/transport-sanitaire/commit/db1c61d) : réserve les libellés aux filtres pour que la validation d’un événement accepte les parcours concernés, y compris pour la rétention, et maintient le calendrier ouvert pendant la sélection.

## [0.2.2](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.2), 3 décembre 2026

Les cartes et les courbes s’appuient sur les parcours exploitables du journal. Les six onglets reprennent les composants visuels du dashboard de référence.

### TL;DR

- Affiche les chiffres et les courbes sur les parcours exploitables et indique le nombre de parcours incomplets écartés sur la sélection.
- Reprend les styles, les filtres, la navigation et la disposition des indicateurs de la référence sur ordinateur et mobile.

### 🐛 Corrections

- [2aa9ded](https://github.com/betagouv/transport-sanitaire/commit/2aa9ded) : calcule les mesures sur les parcours exploitables et restitue les cartes, courbes et répartitions avec les composants de référence.

## [0.2.1](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.1), 3 décembre 2026

Cette version corrige la présentation des indicateurs et des graphiques du dashboard depuis la 0.2.0.

### TL;DR

- La page Simulations présente les trois cartes validées, puis la courbe avec ses libellés et les valeurs au survol ou au clavier.
- La page Véhicules réunit les répartitions à l’éligibilité et à la prescription. Le calendrier et la courbe de rétention retrouvent leur présentation de référence.

### 🐛 Corrections

- [1eca50b](https://github.com/betagouv/transport-sanitaire/commit/1eca50b) : permet de lire les trois compteurs de simulations, de suivre leur évolution et de comparer les modes de transport sur les deux bases de calcul.

## [0.2.0](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.2.0), 3 décembre 2026

Un établissement ou un service retiré du référentiel garde son nom dans le
tableau de bord. Un commit depuis la 0.1.0.

### TL;DR

- Un établissement ou un service que le référentiel ne connaît plus s'affiche sous le dernier nom gardé au journal, et non plus sous son id.
- Ce nom vient du journal du simulateur, qui l'écrit à partir de sa version 1.4.0 : les parcours antérieurs d'un établissement retiré gardent leur id.

### ✨ Nouveautés

- [5bc088d](https://github.com/betagouv/transport-sanitaire/commit/5bc088d) : affiche pour un établissement ou un service le nom du référentiel quand il connaît l'id, sinon le dernier nom que le journal lui donne, sinon l'id.

## [0.1.0](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.1.0), 3 décembre 2026

La première version livrée du tableau de bord. Elle remplace la page vide qui
servait à éprouver le déploiement d'une seconde app, et rassemble les 11 commits
de l'app depuis sa création.

### TL;DR

- Le tableau de bord restitue en six pages les parcours du simulateur, lus dans son journal.
- L'accès est réservé à des comptes nominatifs, que le propriétaire crée et retire depuis le tableau de bord.
- Le navigateur ne reçoit que des agrégats : les identifiants de simulation et le jeton du journal restent sur le serveur.
- C'est la première app mise en production par son tag, sans redéployer le simulateur.

### ✨ Nouveautés

- [727cddd](https://github.com/betagouv/transport-sanitaire/commit/727cddd) : ajoute un tableau de bord minimal, une page vide servie à part du simulateur, pour éprouver le déploiement d'une seconde app.
- [bde106b](https://github.com/betagouv/transport-sanitaire/commit/bde106b) : lit le journal du simulateur depuis le serveur, page après page ; une commande vérifie l'accès au journal sans rien en afficher d'autre que des effectifs.
- [9725170](https://github.com/betagouv/transport-sanitaire/commit/9725170) : publie les six pages du tableau de bord et réserve leur accès à des comptes nominatifs, gardés avec leurs sessions dans PostgreSQL ; un indicateur dont la source ne couvre qu'une partie affiche ce qui est observé, avec sa limite.

### 🐛 Corrections

- [ce6f9d5](https://github.com/betagouv/transport-sanitaire/commit/ce6f9d5) : répond sur `data.transportsanitaire.beta.gouv.fr`, qui recevait une erreur 403.
- [66c6e4e](https://github.com/betagouv/transport-sanitaire/commit/66c6e4e) : répond sur tous les sous-domaines de `transportsanitaire.beta.gouv.fr`, pour que l'adresse du tableau de bord puisse changer sans retoucher l'app.
- [1b138ed](https://github.com/betagouv/transport-sanitaire/commit/1b138ed) : se connecte à PostgreSQL dans le mode que Scalingo demande, et garde ses connexions après une coupure : les comptes et les retraits d'accès survivent à un redémarrage.

### ♻️ Sous le capot

- [8dff9a1](https://github.com/betagouv/transport-sanitaire/commit/8dff9a1) : fait vérifier l'app par la CI, avec son lint, son contrôle des types et son build.
- [cc3b7c0](https://github.com/betagouv/transport-sanitaire/commit/cc3b7c0) : fait échouer le lint sur tout avertissement Biome.
- [6510955](https://github.com/betagouv/transport-sanitaire/commit/6510955) : déploie la production par le tag `dashboard@X.Y.Z`, à la publication de sa release ; `main` ne déploie plus que la préprod.

### 📝 Documentation

- [7ab8fa8](https://github.com/betagouv/transport-sanitaire/commit/7ab8fa8) : décrit dans le README pourquoi l'app existe et comment `DEPLOY_APP` choisit l'app servie.
- [61d0836](https://github.com/betagouv/transport-sanitaire/commit/61d0836) : note que `DEPLOY_APP=dashboard` est bien posée sur l'app Scalingo du tableau de bord.
