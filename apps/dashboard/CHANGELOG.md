# Journal des versions

Ce qui change d'une version à l'autre. Le titre renvoie à la release GitHub ;
chaque ligne renvoie à son commit et commence par un verbe, comme le sujet du
commit lui-même.

## [0.4.2](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.4.2), 31 décembre 2026

Depuis la 0.4.1, le tableau de bord distingue les erreurs HTTP 503 qui surviennent avant et après la validation de la session.

### TL;DR

- Le serveur mesure la durée de la requête dès son arrivée. Avant validation de la session, il ne consigne que le statut et la durée en cas de réponse 503.
- Après validation, le serveur peut aussi indiquer le code du bloc concerné. Les chiffres affichés et la relance manuelle restent inchangés.

### 🐛 Corrections

- [d07d8f3](https://github.com/betagouv/transport-sanitaire/commit/d07d8f3acf730f9a35e6fdfec95abc83cc07d481) étend le suivi des erreurs 503 aux autres blocs du tableau de bord, même quand la courbe se charge correctement.

## [0.4.1](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.4.1), 31 décembre 2026

Depuis la 0.4.0, le tableau de bord évite des calculs répétés lors du chargement des courbes de parcours et de fiches patient.

### TL;DR

- Afficher les demandes d’impression ou de téléchargement avec les motifs de transport demande moins de calculs. Les indicateurs restent identiques.
- Pour faciliter le diagnostic des échecs, des interruptions et des réponses de 10 secondes ou plus, le serveur enregistre uniquement le code du bloc, le statut et la durée.

### 🐛 Corrections

- [7ec0c04](https://github.com/betagouv/transport-sanitaire/commit/7ec0c04ed88fcf4c36c7bd197901a48e355db04a) réutilise les étapes et les résultats déjà calculés pour tracer les courbes et évite de relire le journal quand les motifs sont regroupés.

## [0.4.0](https://github.com/betagouv/transport-sanitaire/releases/tag/dashboard%400.4.0), 31 décembre 2026

Depuis la 0.3.4, le tableau de bord accélère le chargement des courbes et précise le calcul des simulations, de l’adoption et des abandons.

### TL;DR

- Le filtre Établissement permet de conserver ou de retirer séparément les simulations sans établissement renseigné.
- Le graphique « Évolution dans le temps » évite de recalculer tous les parcours pour chaque jour affiché.
- Les taux d’adoption utilisent les dates de déploiement et tiennent compte des établissements et services choisis.
- Le détail des abandons distingue les résultats invalidés sans remplacement et les reprises après une pause.

### ✨ Nouveautés

- [6839533](https://github.com/betagouv/transport-sanitaire/commit/6839533db25b26fbe8b5c95a76d0357e66bfbac3) limite la base des taux d’adoption aux établissements et services sélectionnés. Les filtres de version et d’intention conservent cette base.
- [7002205](https://github.com/betagouv/transport-sanitaire/commit/7002205c52b1ed1a4c516fca7a1deb4619b2278c) affiche une ligne à zéro pour chaque établissement déployé sans activité dans les tableaux d’usage et de résultats quand la liste datée est disponible.
- [d367bd8](https://github.com/betagouv/transport-sanitaire/commit/d367bd8f92856be0cec12030715ec4cd8b566842) calcule l’adoption à partir des dates de déploiement. La catégorie « Libéral / Assurance Maladie / Autre » reste dans les volumes globaux et sort des mesures par établissement.
- [cf081d9](https://github.com/betagouv/transport-sanitaire/commit/cf081d9f8232661e0605446ba889ec29d49eb353) indique sous les abandons par question combien de simulations se sont terminées après l’invalidation d’un résultat sans remplacement.
- [ce277c8](https://github.com/betagouv/transport-sanitaire/commit/ce277c8ed2d13cdeaf1a189d9b93f9aa93d133b2) permet de comparer les clôtures et les reprises après 10, 15 ou 30 minutes d’inactivité sur les mêmes parcours, sans modifier le délai appliqué aux indicateurs.

### 🐛 Corrections

- [33133e9](https://github.com/betagouv/transport-sanitaire/commit/33133e997f12051054a4c54a3af34131ce73027b) conserve les simulations sans établissement quand on décoche une autre catégorie. La courbe réutilise les parcours de la sélection pour accélérer le chargement des longues périodes.
- [425499e](https://github.com/betagouv/transport-sanitaire/commit/425499e1946401f37c695c62f574c9261d062362) respecte les versions choisies même si le filtre d’intention ne retient aucun parcours. Le nombre d’abandons après invalidation reste indisponible sur la 10.2.2 et vaut alors zéro sur la 10.2.3.
- [8c0654d](https://github.com/betagouv/transport-sanitaire/commit/8c0654d018adb929baa92fda73bfe1ef5d64bbbd) conserve le résultat à la première clôture tant que l’utilisateur n’a pas repris sa simulation, même si une seconde clôture arrive.
- [3de0861](https://github.com/betagouv/transport-sanitaire/commit/3de0861d638f7f32485c1068aa67f76e03a3bc7f) tient compte des invalidations survenues avant la clôture, même reçues plus tard. Le détail des abandons distingue les versions qui permettent ce calcul.
- [b30c123](https://github.com/betagouv/transport-sanitaire/commit/b30c123ee80a1ba5a3e7878aa2c0194206739220) emploie le singulier dans l’exemple de lecture quand un seul établissement a utilisé le simulateur.
- [9ca2a44](https://github.com/betagouv/transport-sanitaire/commit/9ca2a44dae696b7776dca825a16c7fadb7d22541) distingue dans la légende de la courbe une liste de déploiements indisponible d’une sélection sans établissement déployé.
- [b1ffbde](https://github.com/betagouv/transport-sanitaire/commit/b1ffbde536693fcd34fd25b34dc8bfd9ea4bf7f9) affiche sous le nombre d’établissements actifs le total des établissements déployés et le pourcentage correspondant sur les trois cartes d’adoption.
- [1959e46](https://github.com/betagouv/transport-sanitaire/commit/1959e46deccb7929ef645c5e2bf7e6a26d1a3a75) vide la base d’adoption quand aucun établissement ne correspond au service demandé.
- [4c4f605](https://github.com/betagouv/transport-sanitaire/commit/4c4f605d60cad78efab3c1e503e5e970c39f3e1d) retrouve les établissements liés à un identifiant de service pour appliquer le même filtre aux deux termes du taux d’adoption.
- [f4e8aea](https://github.com/betagouv/transport-sanitaire/commit/f4e8aea60e231865ac0b3ba64eecaacdcf111bcf) réserve l’avertissement sur les dates de déploiement aux tableaux pour lesquels la liste manque réellement.
- [889e311](https://github.com/betagouv/transport-sanitaire/commit/889e31128b9c7c62283f8748e54da4dd9a87c383) rétablit les contrôles de style et les tests en navigateur après la mise à jour des outils de vérification.
- [8c7666f](https://github.com/betagouv/transport-sanitaire/commit/8c7666f29503a91630211aba4aec47f24151382c) réserve la comparaison des délais d’inactivité aux parcours complets dont le format, le contrat et le modèle sont pris en charge.
- [72cee69](https://github.com/betagouv/transport-sanitaire/commit/72cee69db48f2d658cb49cfd8f6782c4cffa300d) évite de compter une pause lorsque l’utilisateur agit à l’instant exact où le délai d’inactivité expire.
- [4c80153](https://github.com/betagouv/transport-sanitaire/commit/4c80153e062d0f6eafb1b96973433863196f1eb7) compte une seule pause lorsque le journal confirme une clôture déjà déduite du temps écoulé.
- [e577d10](https://github.com/betagouv/transport-sanitaire/commit/e577d10695cdb9d2c2dca212b0f71693644cb9e7) retrouve dans l’historique les pauses suivies d’une reprise, même si la lecture du journal intervient après le retour de l’utilisateur.

### ♻️ Sous le capot

- [4095301](https://github.com/betagouv/transport-sanitaire/commit/40953013dde14f86468c54db0b3a736c9136361b) actualise les dépendances partagées, dont le moteur de base de données utilisé par les tests du dashboard.
- [5c7d7ec](https://github.com/betagouv/transport-sanitaire/commit/5c7d7ec92f36ee72e28d987b563d6a791e11b424) regroupe sous un nom explicite les vérifications de la période et des paramètres demandés pour chaque bloc.

### ✅ Tests

- [bb556f4](https://github.com/betagouv/transport-sanitaire/commit/bb556f465cafb0a6419a61178f848c970200b1f1) contrôle que la réponse du serveur fournit le nombre d’abandons après invalidation et la version de son calcul.
- [f1fef2e](https://github.com/betagouv/transport-sanitaire/commit/f1fef2ebf73fcb2b444feadec2922c45eafbce3d) vérifie la prise en compte des saisies libres et des rattachements absents dans les volumes globaux, les filtres de service et l’adoption.
- [066f33f](https://github.com/betagouv/transport-sanitaire/commit/066f33f5a678aff9ec620a407387225417319467) vérifie depuis l’API que le taux d’adoption conserve la sélection d’établissements et de services.
- [8c6db54](https://github.com/betagouv/transport-sanitaire/commit/8c6db54b599512a2525d523bb21535e2e6a5333a) contrôle la nouvelle lecture de la liste des déploiements une minute après un échec.
- [cc0ce88](https://github.com/betagouv/transport-sanitaire/commit/cc0ce88d042da21d4c5abbe3d935e4cfcb252582) vérifie plus finement les changements de mois, les filtres par service, la dernière question atteinte et les documents invalidés.
- [37d015a](https://github.com/betagouv/transport-sanitaire/commit/37d015af8bced92683b6538354d1c6e56177c8fb) rejoue les cas du plan de marquage sur des parcours fictifs, des premières tentatives aux résultats, aux documents et aux clics.

### 📝 Documentation

- [0733305](https://github.com/betagouv/transport-sanitaire/commit/073330548d8dfc14a43d4699003610fc502b3457) précise dans l’aide quels établissements entrent dans le taux d’adoption et à partir de quelle date.
- [eeebbc5](https://github.com/betagouv/transport-sanitaire/commit/eeebbc5da1c274df7d834e015b75e8f9d1c11ca5) explique que la liste datée permet de présenter les établissements déployés même en l’absence d’activité.
- [9d5a93a](https://github.com/betagouv/transport-sanitaire/commit/9d5a93ae3139bc0598eb521cb5f4f4a11743cdfa) précise comment le serveur du dashboard interprète les événements bruts et où consulter le délai d’inactivité retenu.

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
