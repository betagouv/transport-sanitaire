# Décisions de code — tests du modèle

Ce que les tests de `tests/model/` savaient par leurs commentaires, et qui ne se
lit ni dans leur code ni dans les pages existantes. Les identifiants en
capitales (`ANA22-04`, `TS1018-01`, `REC-…`, `QST-…`) sont ceux des contrats,
tickets et recettes de l'éditeur : c'est sous ce nom qu'un désaccord se
remonte. Le cadre général du livrable est dans
[`livrable-de-l-editeur.md`](../../domain/livrable-de-l-editeur.md).

## apps/simulateur-eligibilite/tests/model/conformite.test.ts

Le contrat `Model` est vérifié à la compilation ; ce fichier vérifie ce que les
types ne disent pas (JSON, complétude, cohérence entre parties). Les seeds se
chargent avant les tests parce qu'un `describe` ne peut pas porter d'attente.
Le questionnaire se lit sans cibles ; le complément se lit avec celles du
verrou.

## apps/simulateur-eligibilite/tests/model/eligibilite/avis-a-l-ecran.test.tsx

L'avis de l'éditeur suit COR-13 : en R2 il s'affiche s'il vérifie ou si rien ne
se complète ; en R3 dans les deux cas, une fois le document prêt. Son libellé et
son adresse viennent du § 2.3 de `REFERENTIEL/03` (v10.1.4). Le catalogue des
textes et celui des seeds pèsent environ 900 ko : ils se chargent une fois, hors
du premier test, pour que la première fiche ne les attende pas. Le `h1` n'arrive
qu'avec le résultat, une fois ses textes chargés.

## apps/simulateur-eligibilite/tests/model/eligibilite/ce-que-lisent-les-resultats.test.ts

`R2.lit` est l'union de ce que ses textes déclarent ; R3 lit son texte, son
titre, son bouton, le choix de son document et les entrées de ses cerfas. Une
question lue directement (et non par un fait ou une cible) se pose toujours :
sa réponse s'affiche même quand aucun fait ne la lit.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/composition-du-transport.test.ts

Composition du transport (ANA22-04) : la ligne régulière vient de Q2.3.2, sa
partie terrestre de Q2.3.2.terrestre. Le mode de la composition ne dit que le
mode terrestre.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/exception-inconnue-decisive.test.ts

Correctif v10.1.8 du 13 novembre (REC-CORRECTIF-20261113) : tant qu'une
exception de l'article 80 reste inconnue et qu'aucune n'est établie, la décision
ne se calcule pas ; une exception établie, ou une issue prioritaire, rend les
autres inutiles. La base de faits suit l'oracle de l'éditeur
(`correctif_20261113_b.py`) : transfert de l'article 80, en permission, au
fondement autonome établi.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/faits-de-l-oracle.ts

Un cas part de tous les faits à « non », P1 et P2 complètes ; il n'en change que
quelques-uns. Un fait changé en `undefined` est absent : il n'est pas transmis
aux règles. Aucun profil de code de soin ne prouve à lui seul un motif de
transport.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/finalite-longue-distance.test.ts

Cas du test post-audit de l'éditeur (`tests/post_audit_20261110.mjs`, paquet
v10.1.8). Leur base : tous les faits à « non », P1 et P2 complètes, l'urgence
répondue, plus de 50 et plus de 150 km, finalité inconnue. Chaque cas dit
l'issue et si la finalité reste à demander — c'est ce que porte
`cible_finalite_longue_distance_decisive`.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/frontieres-de-l-oracle.test.ts

Scénarios B01 à B21 de la recette v10.1.3 de l'éditeur
(`tests/release_test_vectors.json`) ; chacun teste la frontière entre deux
issues. Un fait que l'éditeur omet vaut `undefined` (inconnu). L'assertion porte
sur l'issue, le support et le financeur, lus avec `?? null` comme chez
l'éditeur : une cible inconnue et une cible sans objet valent donc toutes deux
`null`. R31 (v10.2.1) : sans motif d'accord préalable, l'étranger va vers la
caisse.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/garde-de-l-urgence.test.ts

États partiels et paires finales de `tests/test_urgence_q234_a.mjs` du paquet.
Un état partiel est ce qu'on sait à la page du trajet (P1, distance, pages
d'avant) : tout le reste est absent, et la garde ne le lit pas comme un « non ».
Les identifiants sont ceux de l'éditeur.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/issue.test.ts

L'issue est un objet valeur : égale à toute issue de même identifiant, lue par
ses méthodes.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/mineur.test.ts

Depuis la réponse de l'éditeur du 15 octobre, le dispositif du mineur ne demande
plus d'ALD : il a sa propre réponse en Q1.3. Une ALD à 100 % établie garde sa
case, et les deux cases ne se cochent jamais ensemble. Cas repris de
`tests/test_publicode_v1002.mjs` et `tests/audit_final_a.mjs`.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/oracle-par-reponses.test.ts

Rejoue par les réponses les cas de `oracle.test.ts` que le questionnaire sait
produire, sans fait forcé ; chaque parcours part d'un brancard à 20 km ou d'un
patient seul. Les cas qui posent des faits que nos questions ne posent pas (ALD
exonérante inconnue, correspondance univoque, régime, exclusion du soin,
reconnaissance du mineur) restent rejoués en faits dans `oracle.test.ts`.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/oracle.test.ts

Cas D01 à D49, frontières et faits inconnus de `tests/test_publicode_v1002.mjs`
(paquet v10.1.1), écrits en faits comme l'éditeur les livre
(`faits-de-l-oracle.ts`), sous les identifiants de l'éditeur. Écarts connus :
D27 suit R31 (v10.2.1, l'étranger sans motif va vers la caisse) alors que
l'oracle du paquet attend encore `ISSUE_DAP_ETRANGER_A_EXAMINER` ; la
convocation évoquée dont une condition décisive ne se vérifie pas vient de
`tests/nouveautes_v1023.mjs` (v10.2.3), qui ne nomme pas ses cas. Le document de
chaque issue est dans `SUPPORTS` ; les autres issues n'en ont pas.

## apps/simulateur-eligibilite/tests/model/eligibilite/cibles/scenarios-de-demonstration.test.ts

128 scénarios tirés des démonstrations de l'éditeur (paquet v10.1.8, correctif
du 13 novembre, `integration_resultats/scenarios-demonstration.json`), un par
issue et mode, ou par variante. Ils partent de la base de l'oracle ; la fixture
ne garde que les faits changés, et `null` y marque un fait omis (inconnu).
L'assertion porte sur les 63 cibles, lues avec `?? null`. Le paquet v10.2.1 n'a
pas régénéré la fixture : on applique aux attendus l'écart R31 de son test du
moteur (`tests/moteur_v1021_a.mjs`). Ni les réponses, ni les précisions, ni la
partie terrestre ne sont comparées : l'éditeur les fixe au départ, nos règles ne
les calculent pas.

## apps/simulateur-eligibilite/tests/model/eligibilite/completer-p3.ts

Mène P3 à R3 comme un prescripteur pressé : chaque champ obligatoire reçoit la
première réponse qui convient (« Non » ou « Aucun » quand la question les
propose), puis la page se valide ; les tests de R3 ne lisent pas ces réponses.
Un lieu se dit domicile quand il le peut (pas de nom à saisir) ; le texte
médical à relire peut rester vide. Une page à une seule question à choix avance
seule. Le départ et l'arrivée doivent avoir des adresses différentes, sans quoi
le trajet n'existerait pas.

## apps/simulateur-eligibilite/tests/model/eligibilite/dependances-declarees.test.ts

Une dépendance entre réponses ne se devine pas : chaque question la déclare par
`dependsOn`. Sans elle, la réponse survit au changement de celle dont elle
dépend et peut finir dans un cerfa. Le test range chaque question dans une
table ; une question ajoutée n'y est pas et l'échec demande de la relire. Les
tables suivent NAV-SOUS-QUESTIONS-20261113. Entre crochets, seules comptent
certaines réponses possibles. Sans dépendance déclarée, la réponse garde son
sens tant que la question se pose : seule une garde qui ne tient plus l'efface.

## apps/simulateur-eligibilite/tests/model/eligibilite/documents-lies.ts

Les trois documents de R3 tels que le socle les remplit : le cerfa de l'écran,
lié aux valeurs du métier pour le même support.

## apps/simulateur-eligibilite/tests/model/eligibilite/domaines.test.ts

Ordre des domaines : P1 dit le mode, P2 l'éligibilité, R2 son résultat, P3
complète le cerfa, R3 le récapitule. Un résultat est dans les deux racines : ce
qu'il dit (lectures, textes, valeurs) au métier, son rendu à l'écran.
L'évaluation des faits impose la complétude de P1 et de P2 (elle lit leurs
pages) ; les faits eux-mêmes ne lisent aucune partie. Chaque cerfa rempli a deux
pieds : ses valeurs au métier (un fichier), ses endroits à l'écran (un dossier),
le fichier se désignant sans son extension. Un cas de R2 relie ses issues et ce
qu'elles lisent au métier à leur page à l'écran ; la racine de R2 assemble ses
cas et ses textes en un `ResultatR2`. Un dossier contient ce qui commence par
son chemin suivi d'un « / » ; un fichier ne contient que lui, avec ou sans
extension.

## apps/simulateur-eligibilite/tests/model/eligibilite/faits/catalogue-des-faits.test.ts

Un fichier `.fait.ts` par fait sous `faits/`, qui porte son nom sans `fait_` ;
tout ce que vaut un fait s'y lit, sans chercher ailleurs. Autour d'eux :
`noms.constants.ts` les nomme, `index.ts` les assemble,
`preconisation.service.ts` les évalue, et `communs.ts` tient ce que plusieurs
lisent.

## apps/simulateur-eligibilite/tests/model/eligibilite/faits/exclusion-du-transport.test.ts

Trois parcours creux de `tests/test_cinq_retours_a.mjs` et
`CONTRAT_NEGATIONS_PROUVEES.json`. Le parcours part de nos faits : brancard,
20 km, Q2.2.1 « Aucune », P2 complète par les réponses. Les quinze autres
parcours creux portent sur des questions et arrivent avec elles.

## apps/simulateur-eligibilite/tests/model/eligibilite/filtrage-par-le-graphe.test.ts

Ces cas sont les critères d'acceptation de l'issue et le second bloc des
situations ; `questions-posees-par-seed.test.ts` liste les questions posées
parcours par parcours. Une permission d'adulte reste possible : la ligne
régulière y établit une exception de l'article 80
(QST-PERMISSION-EXCEPTIONS-20261113). Le second bloc (P2/contextes-soins) se
pose encore quand le premier décide sans la distance : ses soins changent
presque toujours l'issue ou sa raison, et la convocation qu'il signale ouvre
Q2.10. L'HTNM renvoie à la caisse sans la distance ; le SAMSAH change la raison
du résultat.

## apps/simulateur-eligibilite/tests/model/eligibilite/formulaire-du-modele.tsx

Le formulaire de test se monte sans le graphe de décision : il pose tout ce que
le modèle déclare (le filtrage a ses propres tests). `afficherLaPage` rouvre le
questionnaire sur une page avec les réponses qui s'arrêtent avant elle : c'est
un retour depuis le résultat. Le formulaire garde la simulation ; atteindre le
résultat ne l'enlève pas de l'écran.

## apps/simulateur-eligibilite/tests/model/eligibilite/indicateur-ald.test.ts

Le parcours de référence est celui de `SPECIFICATION_ALD_6_QUESTIONS.md` pour un
nouveau patient : le témoin fermé compte quatre pages et cinq questions, et
Q2.2.1 répondue « Aucune » y ajoute une page et une question — la spécification
attend donc cinq pages et six questions de P1 à P2. Le second bloc (Q2.2.1.b) en
ajoute une de chaque : ses soins changent encore l'issue, et la spécification ne
masque pas une question décisive pour tenir la cible. R31 (v10.2.1) : sans motif
d'accord préalable, l'étranger va vers la caisse.

## apps/simulateur-eligibilite/tests/model/eligibilite/inventaire-des-panneaux.test.ts

Inventaire de l'éditeur (`12_INVENTAIRE_PANNEAUX_10_2_1.md`, v10.2.1), ligne à
ligne : une ligne conditionnelle s'affiche sous les réponses qu'elle nomme, une
ligne autonome ou composée à son rang. Aucune question ni place du modèle n'est
hors de l'inventaire, sauf celles de la table `EN_PLUS` (dont la précision du
départ d'une admission en HAD, v10.2.3, réutilisation 01). Le CAMSP et le CMPP
se cochent sur une autre page : pas de place. Pour un lieu, son nom et son
service vont sous la structure de soins ; sa nature, sa précision et son nom
sous un autre lieu ; l'adresse reste hors du panneau.

## apps/simulateur-eligibilite/tests/model/eligibilite/journal-des-questions.test.tsx

Ce que le journal reçoit des pages du modèle : l'id de page qu'il nomme, et une
précision qu'un brouillon révèle, exposée dans le même affichage que sa
question.

## apps/simulateur-eligibilite/tests/model/eligibilite/modele-aux-gabarits-du-disque.ts

Le navigateur de test ne sert pas les assets de l'app : les cerfas du modèle
lisent leur gabarit sur le disque, le PDF se génère et le texte de R3, qui
l'attend, s'affiche. Les supports y sont indexés par le début du nom de leur
fichier.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/accident-cause-par-un-tiers.test.ts

L'accident causé par un tiers et sa date (QST-Q13-TIERS-20261104,
`CONTRAT_Q13_ACCIDENT_TIERS.json`) ne servent qu'aux cerfa : aucune cible ne les
lit. Le jour civil se lit à Paris, comme la borne de la date.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/ald-et-mineur.test.ts

Cas Q1.3 de `tests/audit_final_a.mjs`, sous leur identifiant chez l'éditeur, et
`CONTRAT_Q13_ALD_MINEUR.json`. La preuve clinique de l'éditeur se lit dans P1 :
un critère de Q1.2 (`clinical: [1]`), l'aide nécessaire d'un proche
(`autonomyChoice: 2`), ou un patient qui se déplace seul (`autonomyChoice: 1`).
Trois familles de cas ne se posent pas en Q1.3 : l'incertitude vient du
rattrapage en P2, l'âge incompatible se constate par le validateur, et le
doublon est impossible (une case se coche une fois).

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/cas-particuliers-a-l-ecran.test.tsx

Page P1/3 dans le formulaire : les sous-champs que révèlent l'ALD (Q1.3.b) et la
dialyse (Q1.3.a). Ce sont les cas « ALD statut/lien » et « Deux sous-champs » des
compléments de recette de l'éditeur (v10.1.4) ; les libellés viennent de
`CONTRAT_Q13_LIEN_ALD.json` (TS1018-10).

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/coherence-des-reponses.test.ts

`tests/audit_final_a.mjs`, `validateAnswers` et `reconcileAfterP1` servent
d'oracle. L'éditeur refuse une réponse incohérente sur sa page, avant
« Suivant » ; le socle le fait déjà par `incompatiblePossibleAnswers`, `blocks`,
`appliesWhen` et `offeredWhen`. Les contradictions des pages encore à poser
arrivent avec leurs questions. Le masque de l'éditeur donne le critère n + 1 au
bit n. Le mode ne lit que les faits des critères : il s'évalue une fois par jeu
de faits, comme l'éditeur évalue ses faits fermés, et les règles ne le donnent
qu'une fois P1 complète.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/faits-de-p1.test.ts

Chaque fait de P1 a trois états (« oui », « non », absent, et alors jamais
transmis aux règles). `CONTRAT_REPONSES_FAITS.json` et
`CORRECTIF_FAITS_SANS_REPONSE.md` disent, fait par fait, ce qui donne chaque
état ; une question pas encore validée laisse ses faits absents.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/lien-ald.ts

Q1.3.b (le lien du soin avec l'ALD) se répond dès que la case ALD de Q1.3 est
cochée (QST-ALD-LIEN-001). Les cas d'avant la v10.1.4 parlaient d'un soin « lié à
l'ALD » : ils gardent ce sens par un lien direct.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/mode-de-transport.test.ts

Le catalogue de l'éditeur fait foi pour les questions, `CONTRAT_REPONSES_FAITS`
avec son correctif pour les faits. Le brancard prouve déjà un motif de transport :
la prestation (Q2.1) ne se pose pas, et les situations particulières se posent
toujours en deux pages tant que les soins peuvent changer l'issue. Les cas
`exclusivite-6-7` et `exclusivite-4-11` de la recette N2 : cocher l'une décoche
l'autre.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/panneaux-de-q1-3-a-l-ecran.test.tsx

UI-CHAMPS-CONDITIONNELS-20261110 (TS1018-11) : chaque case qui ouvre une
précision la range dans un panneau juste sous elle, hors de son libellé, et la
liste reprend après ; décochée, elle efface sa précision
(NAV-SOUS-QUESTIONS-20261112). L'aspect, en clair, en sombre et sur mobile, se
compare à l'aperçu de l'éditeur.

## apps/simulateur-eligibilite/tests/model/eligibilite/p1/preference-de-transport-a-l-ecran.test.tsx

Sous-titres des choix de Q1.4 (module 02, textes validés pour la v10.2.4) : sous
chaque titre, gris comme en P0, une phrase par ligne, rattachés au choix pour les
lecteurs d'écran, dans les deux parcours de Q0.1.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/admission-en-had.test.ts

v10.2.3, réutilisation 01 : Q2.13.admission_had ne demande que le départ de
l'établissement ; « Oui » établit l'exception sans Q2.5 ni Q2.6, « Non » ne
déduit rien.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/blocages-de-la-permission.test.ts

`CATALOGUE_COMPLET_QUESTIONS.md` Q2.8 : un message par incohérence, sur la plus
tardive des deux questions, et le blocage de Q2.8.6.b. Le jour 1 est la date
d'hospitalisation (1er octobre) ; le 14e jour est le 14 octobre. Les dates de la
permission sont des dates seules et sa durée se déclare
(DATES-SEULES-20261104).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/branche.test.ts

`CATALOGUE_COMPLET_QUESTIONS.md` Q2.12 à Q2.14, `CONTRAT_REPONSES_FAITS.json` et
`CONTRAT_NEGATIONS_PROUVEES.json`. La reprise Q2.12 de Q2.3 est ici Q2.3.4, à sa
place suivante (ARCH-007). L'examen du 8ᵉ ou 9ᵉ mois et l'hébergement de la
maternité sont deux cases de Q2.2.1 (QST-MAT-SEPARATION) : l'examen coché est le
motif, Q2.14 n'en demande que l'éloignement. Une maternité signalée reste « à
qualifier », mais la permission à la charge du patient suffit à l'issue (point 2,
v10.1.3). Un examen ou un hébergement coché seul fait attendre Q2.14 ; aucune
contradiction si la patiente va à la maternité sans en remplir les conditions.
La consultation prouve la finalité de soins au-delà de 150 km (v10.1.8).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/cadre-du-sejour.test.ts

TS1014-B01, `CONTRAT_CONTEXTES_V1012.json`. Une HAD écarte la permission et
laisse l'article 80 à Q2.6 ; seul un séjour en établissement établit
l'hospitalisation.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/collecte-unique.test.ts

Chaque situation ne se découvre qu'à un endroit (QST-COLLECTE-UNIQUE) : Q2.1 ne
dit que le motif général, les situations se cochent en Q2.2.1 et Q2.2.1.b quel
que soit ce motif. Seule l'entrée en établissement (Q2.1.g) retire le séjour,
sans rappel (TS1012-01). Choisir l'autre motif ne nie rien : seul un bloc validé,
où la case est proposée et non cochée, donne « non ».

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/conflit-de-lieux.test.ts

NAV-LIEUX-CONFLIT-CERTAIN-20261106 : un conflit de lieux certain s'arrête en P2,
l'alerte va à la réponse qui le crée et « Suivant » reste bloqué ; un conflit
qu'un sens lèverait attend P3. NAV-LIEUX-CORRECTION-001 : les liens de l'alerte
sont les réponses d'avant sans lesquelles le conflit ne serait plus certain, un
lien par libellé.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/contextes.test.ts

`CONTRAT_Q221_PROGRESSIF.json`, `CONTRAT_CONTEXTES_DECISIFS.md` et
`CONTRAT_NEGATIONS_PROUVEES.json`. Une situation proposée et écartée vaut
« non » ; une situation qui ne se propose pas garde son fait absent, et la
réponse négative d'un bloc ne répond pas à l'autre. La maternité et l'HTNM se
cochent ensemble depuis la v10.1.8 : le déplacement évalué se demande en
Q2.14.trajet. Le libellé de l'HTNM le dit hors Engagement maternité (point 11,
v10.1.3).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/convocation.test.ts

`CATALOGUE_COMPLET_QUESTIONS.md` Q2.10, `CONTRAT_REPONSES_FAITS.json` et
`CONTRAT_NEGATIONS_PROUVEES.json`. Seule Q2.2.1.b découvre la convocation, quel
que soit le motif de Q2.1 (QST-COLLECTE-UNIQUE). Sans Q2.10.b, ni « oui » ni
« non » : seul « Non » à l'agrément suffit à écarter le motif (cas « Conditions
obligatoires »). Point 6 de la v10.1.3 : la même réponse donne la même
qualification.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/dates-de-la-permission.test.ts

Dates seules (DATES-SEULES-20261104) : les mois et années se retournent, le
changement d'heure compte, les saisies illisibles aussi. Les messages et le
blocage se testent ailleurs. Une durée « au plus 48 heures » est refusée dès que
trois nuits séparent les dates ; le 25 octobre 2026 compte 25 heures (du 24 au
25, 49 heures possibles) et le 29 mars 2026 en compte 23 (du 27 au 30, 47
heures possibles).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/evenement-sans-soin.test.ts

FAIT-EVENEMENT-SANS-SOIN-20261113 (correctif v10.1.8) : une qualification
positive du même trajet l'établit ; il ne vaut « non » que si la permission, la
convocation et l'Engagement maternité sont tous écartés. Un soin ordinaire de
Q2.1 n'écarte rien.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/exceptions-article80.test.ts

Une exception proposée vaut « oui » cochée, « non » sinon ; une exception qui ne
s'est pas proposée prend un prédicat structurel. L'avion ou le bateau pose
l'urgence en Q2.3.4, avant le transfert.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/faits-de-la-prestation.test.ts

`CONTRAT_REPONSES_FAITS.json` et son correctif disent ce qui donne chaque état
(« oui », « non », absent) d'un fait de la page de la prestation.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/faits-de-p2.test.ts

Seule la page du trajet est posée : les autres faits de P2 restent absents
(jamais transmis aux règles).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/fin-de-p2.test.ts

`fait_p2_complete` vaut « oui » quand toutes les pages de P2 qui se posent sont
validées, et reste absent sinon. `negation_precise_v1002` : Q1.3 sans séance et
Q2.1 hors hospitalisation écartent la séance qualifiante ; « déjà hospitalisé »
écarté en Q2.2.1 écarte l'hospitalisation (D41 et D42 de l'oracle).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/finalite-longue-distance.test.ts

TS1018-01 : Q2.3.1.finalite se pose sur la page du trajet, après la série et
avant l'urgence, quand aucune réponse d'avant ne prouve un soin et que sa
réponse change l'issue. Les pages se lisent comme l'écran les lit, filtrage par
le graphe compris.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/maternite-et-htnm.test.ts

TS1018-04 (v10.1.8) : la maternité et un HTNM cochés ensemble en Q2.2.1 ne
disent pas le déplacement évalué ; Q2.14.trajet le demande, et deux déplacements
font deux simulations.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/pages-de-p2-a-l-ecran.test.tsx

Cas « Distance/ligne » et « Conditions obligatoires » des compléments de recette
de l'éditeur (v10.1.4). SQ-28 : des dates valides une à une mais qui se
contredisent laissent « Suivant » actif et le message vient au clic, sans
quitter la page.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/partie-terrestre.test.ts

Q2.3.2.terrestre (v10.2.1, R02 et R03) : sous la case cochée et seulement alors,
effacée quand on décoche, lue par R2 mais jamais prise pour « non » par défaut.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/permission-adulte.test.ts

Q2.7 = 3 (QST-PERMISSION-ADULTE-20261106, v10.1.8) relève de l'article 80 et
pose les exceptions encore inconnues (QST-PERMISSION-EXCEPTIONS-20261113) ; une
exception inconnue empêche de décider (correctif du 13 novembre). Comme le test de
l'éditeur (`post_audit_20261110.mjs`), sept réponses possibles : ni la 2, que le
séjour écarte, ni le Centre 15, qui exige un transfert.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/permission.test.ts

`CONTRAT_REPONSES_FAITS.json`, `CONTRAT_SAISIES_ET_PAGES.md` et
`TSREF-20261015-05`. Les deux confirmations (Q2.7.a, Q2.8.4) n'ont plus « Je ne
peux pas le vérifier ». Une facturation non établie garde le fait inconnu : un
« non » rendrait la permission ordinaire et l'hospitalisation ouvrirait une PMT.
Du 14 au 16 octobre, les dates ne contredisent ni « Oui » ni « Non ». Recette de
production du 19 novembre 2026 : la consultation de Q2.1 et l'hospitalisation
ouvraient une PMT à une facturation non confirmée.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/prestation.test.ts

Q2.1 se saute quand P1 prouve déjà un motif de transport. Les séances, le CAMSP,
la convocation, la permission et la maternité ne se découvrent qu'à un autre
endroit (QST-COLLECTE-UNIQUE) ; « autre motif » ne nie aucune situation cumulable
(QST-Q21-AUTRE-MOTIF). Toute dialyse déclarée compte, sans attendre Q1.3.a
(TS1014-L04).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/recette-des-contextes.test.tsx

Recette des deux pages des situations particulières livrée avec la v10.1.6
(`Recette_Q221_pages_v10.1.6.json`, REC-Q221-PAGES-1016), sous l'identifiant de
chaque cas chez l'éditeur ; elle éprouve NAV-Q221-PROGRESSIF-001 (premier bloc
et ses précisions sur une page, second sur la suivante, une validation chacune).
Les pages portent le nom de l'éditeur, `P2/contextes-situations` et
`P2/contextes-soins`, parce que le journal les envoie. Trois familles de cas ne
s'appliquent pas : « second-seul » et « aucun » (Q2.2.1 se pose sur tout
parcours), « analytics » (éprouvé dans `journal-des-questions.test.tsx`), et
« incompatible » (maternité et HTNM se cochent ensemble depuis la v10.1.8, et
Q2.14.trajet précise le déplacement évalué).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/reponses-de-la-branche.ts

`MATERNITE` : patient seul dont l'hébergement de la maternité est coché en
Q2.2.1, les deux groupes de Q2.14 se posent. `EXAMEN` : l'examen coché en Q2.2.1
est le motif, seul l'éloignement se pose. `BRANCARD_20_KM` : le brancard prouve
le motif, 20 km, aucune situation — l'issue la plus courte de P2, sans page de
branche. `posees` donne les ids de la page de branche dans son ordre.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/reponses-de-la-convocation.ts

Seule Q2.2.1.b dit la convocation. Q2.10 = 6 demande l'agrément et
l'appareillage.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/reponses-de-la-permission.ts

`PATIENT_SEUL` est en permission pendant un séjour en établissement : seule
Q2.2.1.a la dit, ni le transfert ni les exceptions ne se posent. `MINEUR` est
admissible : hospitalisé le 1er octobre, première permission le 14e jour, du 14
au 15, d'au plus 48 heures, autorisée, sans autre permission.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/reponses-du-transfert.ts

`SEJOUR` est un déplacement pendant l'hospitalisation : brancard, séjour coché,
permission écartée. `URGENCES` est un patient seul d'un transfert depuis les
urgences : le séjour est écarté.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/retour-penitentiaire.test.ts

Réponse possible 10 de Q2.2.1 (TS1012-04, `CONTRAT_CONTEXTES_V1012.json` du
paquet v10.1.2, points 33 et 34 de la v10.1.3,
`CONTRAT_ORIENTATION_ADMINISTRATIVE.json`). Ce qui établit l'indication
médicale est notre lecture. Une séance du déplacement compte (TS1015-08) ; ni une
ALD sans lien ni une dialyse qui n'est pas une hémodialyse. Un « Non » resté de
Q2.2.1.indication qui contredit la séance de P1 ne compte pas : la question ne
se pose plus, et le trajet reste dans le circuit de prescription.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/sens-avant-r2.test.ts

QST-LIEUX-CONFLIT-CERTAIN-20261106 et Q2.13 détail 8 : quand les lieux de P2 ne
se contredisent que dans un sens et qu'aucune réponse ne l'établit,
Q2.13.sens se pose sur la page de branche ; un sens qui crée le conflit s'arrête
en P2. Cinq conflits ne devenaient certains que par le filtre de Q3.1.2. Les
permissions ne disent aucun sens, même chacune un aller-retour
(QST-PERMISSION-REPETITION-SENS-20261112) : sur une sortie, le sens se pose comme
pour une seule.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/trajet.test.ts

La série se révèle sur la même page, sous la distance, avec ou sans la ligne
régulière ; la ligne se cumule avec la distance sans la remplacer (cas
« Distance/ligne »). L'urgence suit la garde de l'éditeur,
`cible_question_urgence_a_afficher`.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/transfert.test.ts

Q2.5. Une admission en HAD ouvre directement Q2.6 : ce n'est pas une permission.
`CONTRAT_REPONSES_FAITS.json`, `CONTRAT_NEGATIONS_PROUVEES.json` et le scénario
`article80-bilan-complet` de `tests/test_cinq_retours_a.mjs`.

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/urgence-a-deux-places.test.ts

Q2.3.4 a deux places, la page du trajet puis celle de la branche (ARCH-007) :
elle se pose à la première où sa garde tient, sous une seule réponse, et une
correction qui la déplace la garde répondue. `LONGUE` : la consultation prouve
la finalité de soins ; sans elle, l'examen seul n'ouvre pas l'accord préalable
au-delà de 150 km (v10.1.8).

## apps/simulateur-eligibilite/tests/model/eligibilite/p2/urgence-sous-ses-declencheurs.test.tsx

NAV-PANNEAUX-20261116 : Q2.3.4 s'affiche dans le panneau du premier de ses
déclencheurs devenu effectif — la tranche de distance ou la case de la ligne
régulière — et y reste quand l'autre le devient ; retiré, il la laisse passer
sous l'autre, sa réponse gardée. En avion ou en bateau de ligne, c'est la ligne
qui ouvre l'accord préalable.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/compteur-de-l-urgence.test.tsx

T06, R04 : la précision de l'urgence se mesure dès la saisie, sur le cerfa où
elle s'écrira, en 8 pt sur une ligne. Le compteur dit « saisis / maximum
caractères » ; trop longue, elle a le message de l'éditeur et retient
« Suivant » ; blanche, elle se dit avec la phrase de l'éditeur.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/evenements-et-exoneration.test.ts

Q3.6 et Q3.7 se posent selon les cibles figées au verrou
(`CATALOGUE_COMPLET_QUESTIONS.md`, `mapping_documents.json` pour l'AT/MP et
l'exonération). L'accident causé par un tiers se recueille en Q1.3.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/lieux-des-contextes.test.ts

Matrice des lieux de `CATALOGUE_COMPLET_QUESTIONS.md`, lue dans le sens du
document puis reportée sur les trois catégories
(QST-LIEUX-TROIS-CATEGORIES-20261105).

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/lieux-des-sejours.test.ts

Rôles de QST-LIEUX-001 (`REFERENTIEL/02`). Le lieu de vie d'une permission n'est
pas présumé domicile, une séance ne présume pas l'hôpital, et deux rôles qui se
contredisent se refusent. Le sens vient de Q3.1.2, pas de Q2.8.5. L'USLD de Q2.6
peut être l'établissement du séjour, une structure de soins comme lui. Une
dialyse cochée en partie 1 fixe le centre de dialyse comme lieu de soins : il
contredit le lieu de vie d'une permission, à l'aller comme au retour, et
l'hôpital d'une admission en HAD.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/lieux-du-trajet.test.ts

Chaque lieu se range dans l'une des trois catégories, ce que P2 établit se
rappelle sans se redemander, et les adresses se contrôlent sans toucher à R2
(QST-LIEUX-TROIS-CATEGORIES-20261105, `CATALOGUE_COMPLET_QUESTIONS.md` Q2.13).
La maternité de Q3.8 a une adresse mais n'est pas un lieu du trajet.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/nature-d-un-autre-lieu.test.ts

DOC-LIEUX-TROIS-CATEGORIES-20261105, `CONTRAT_LIEUX_CERFA.json` : la nature d'un
autre lieu se choisit sur une DAP, se saisit sinon, et ne se redemande jamais
quand P2 la prouve.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/page-de-la-maternite.test.ts

Q3.8, dernière page de P3 : ce que la DAP d'un Engagement maternité reporte et
que le trajet ne dit pas (`CONTRAT_Q38_MATERNITE_DOCUMENT.json`). Le HTNM d'une
DAP qui est l'arrivée garde le nom de Q3.3, qui devient obligatoire (TS1016-05,
TS1018-04).

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/panneaux-des-lieux.test.tsx

`12_INVENTAIRE_PANNEAUX_10_2_1.md` : le nombre de trajets va sous le sens choisi,
les champs d'un lieu sous sa catégorie, l'adresse hors du panneau. Une catégorie
que P2 fixe ne se choisit pas : ses champs se posent à leur rang, sans choix
coché.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/questions-des-lieux.ts

Les aides lisent les questions posées des pages Q3.2 et Q3.3, avec une PMT comme
support par défaut.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/relecture-du-texte-medical.test.tsx

Le champ « Éléments d'ordre médical » vient sous les dernières questions,
prérempli du texte composé, avec la phrase de l'éditeur et le compteur mesuré
sur le gabarit. Trop long, « Suivant » attend ; raccourci, il s'écrit tel quel
sur le volet médical du document.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/soin-et-urgence.test.ts

`CATALOGUE_COMPLET_QUESTIONS.md` Q3.4, Q3.4.a et Q3.5,
`CONTRAT_CONTEXTES_V1012.json` (`centreReference`). Q3.4 ne demande que les
précisions qui manquent et rappelle le soin au-dessus de la première
(TXT-PARCOURS-COMPLETION-20261116). Les cibles sont celles du verrou : `figees`
les donne, `reponses` les complète.

## apps/simulateur-eligibilite/tests/model/eligibilite/p3/trajet-du-document.test.ts

Q3.1 se pose selon le support figé au verrou (`CATALOGUE_COMPLET_QUESTIONS.md`,
TS1001-03). Q2.8.5 ne dit aucun sens : il se demande, puis le nombre mensuel ;
un sens qualifié avant R2 ne se redemande pas. Une permission toutes les deux
semaines en permet trois au plus dans un mois.

## apps/simulateur-eligibilite/tests/model/eligibilite/parcours-de-la-permission.test.tsx

Le parcours du mineur remplit une vingtaine de champs : sous la charge de la
suite entière, il dépasse les 5 s par défaut (d'où 15 s). Une exception encore
inconnue empêche de décider (correctif du 13 novembre) : ni l'admission sans
séjour ni le Centre 15 ne se proposent. `enPermission` : autre motif, séjour en
établissement, seule Q2.2.1.a dit la permission, puis aucun soin et 50 km ou
moins, jusqu'à Q2.7.

## apps/simulateur-eligibilite/tests/model/eligibilite/parcours.test.tsx

Ces tests vérifient l'assemblage (conditions du modèle lues par le formulaire,
brouillon, avance automatique, blocages) ; les autres tests du modèle appellent
le moteur sans écran et ceux du socle éprouvent chaque mécanisme sur des pages
écrites pour eux. Ils sont peu nombreux à dessein : un parcours par mécanisme de
P2, la permission ayant les siens.

## apps/simulateur-eligibilite/tests/model/eligibilite/questions-posees-par-seed.test.ts

Une question qui apparaît ou disparaît ici change le parcours : elle se justifie
par ce que montre le résultat. Le complément d'une DAP ou d'une PMT enchaîne le
patient, les lieux, le centre de référence, puis la distance et l'urgence quand
elles comptent ; le nombre de trajets attend le sens, qu'aucune seed ne donne.
Repères des seeds : la permission vient du séjour en établissement, qui ouvre
aussi l'exonération du ticket modérateur ; autre motif à plus de 150 km, la
finalité se demande après la série et « Oui » seul ouvre l'urgence (TS1018-01) ;
ni soin ni séjour, l'arrivée se dit par sa catégorie, sans Q3.7 ; un patient
seul en véhicule personnel a Q1.4 plutôt que Q1.2, et la caisse précise le cadre
financier de sa permission ; l'Engagement maternité finit P3 par Q3.8 ; sans
issue ni document, la distance ne se pose pas ; un conflit de lieux certain
arrête la seed sur les situations particulières ; la HAD n'ouvre pas la
permission, Q2.6 qualifie l'article 80 (TS1014-B01).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/cas-directs-de-la-fiche.test.ts

Neuf des treize cas de `impacts-v10.1.1-a.json` (décisions directes de la
v10.1.1 donnant une fiche patient positive : ALD et mineur en soins continus,
avec ou sans proche), sous leur identifiant chez l'éditeur, joués par les
réponses de Q1.1 à la fiche ; les attendus sont recopiés de la projection de
l'éditeur. Les quatre autres (`mineur-inconnu`, `ald-base-inconnue`,
`proche-mineur-inconnu-vp` et `-tc`) vont à la caisse, sans fiche patient. Aucun
des treize ne mène à un accord préalable (`cible_dap_requise` faux partout) : la
dernière partie rejoue les mêmes patients à plus de 150 km pour obtenir la fiche
de la demande d'accord préalable, avec le contexte ALD ou mineur de cette issue.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/consignes-du-modus.test.ts

Lecture du modus du catalogue : introduction, étapes numérotées, puces, motif
administratif et badges. Les modus du test sont écrits à la main, avec les
particularités de ceux de l'éditeur.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/contexte-de-la-fiche.test.ts

Le contexte de la fiche positive : la phrase qui dit pourquoi le transport est
pris en charge, et le motif administratif du modus. Un code de contexte n'est
posé que si sa cible est prouvée ; le contexte retenu est celui dont les codes
sont exactement ceux établis. Les attendus sont recopiés du catalogue de
l'éditeur, et le motif lit `administrativeLexicon`, qui ne répète pas « pour le
transport » (TS1014-J02).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/demandes-du-test.ts

Aides des tests de l'accord préalable : une demande écrite à la main, et le
motif qu'elle donne dans la réservation (la puce qui contient « au titre d »).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiche-accord-prealable.test.tsx

Les seeds `issue-dap-sans-urgence` et `issue-dap-urgence-attestee` donnent les
textes des aperçus PDF de l'éditeur ; les aperçus HTML ne servent pas de
référence, leur corps étant réécrit par un script. `eligibilite` donne le titre
du prescripteur et sa phrase ; la fiche est la feuille, posée dans la liseuse du
socle.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiche-en-ligne-reguliere.test.tsx

Les seeds suivent la projection de l'éditeur (`projection-positive.mjs`,
v10.2.1). Sans partie terrestre : titres et modus de la ligne régulière, ni
cartes ni étapes (TS1014-J04), aucun badge terrestre, la ligne dite comme mode
avant la raison (R03). Avec partie terrestre (`issue-dap-trajet-mixte`) : titres
de la ligne régulière, sans cartes, la partie terrestre en texte après la raison,
puis ses étapes à part, sans badge (R01, `rendu-resultats.mjs`). Depuis la
v10.1.4, le modus de la ligne régulière n'est plus que l'introduction.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiche-positive.test.tsx

Les seeds `issue-pmt` et `issue-s3141` donnent les textes des aperçus PDF de
l'éditeur, recopiés. Le catalogue se charge une fois (750 ko). Le PDF de
l'éditeur montre « Transport non partagé » parce que sa fixture le pose d'office :
la seed ne coche pas Q1.3 « partage incompatible », donc le badge manque faute de
son fait.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiches-du-patient.test.tsx

N4-09 et N4-11 de `Recette_documents_N4.json` : aucun identifiant technique
(d'où l'expression `TECHNIQUE` : nom de règle, question, valeur absente, variable
non remplacée), aucun bouton, aucun avis dans les cinq fiches, et aucune fiche
pour les quatre issues sans document. Que l'avis, le stepper et les boutons de
la page ne s'impriment pas se teste avec le socle (`avis.test.tsx`).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/fiches-du-test.ts

Aides des tests du texte de la fiche positive : des traces écrites à la main, et
la lecture de la fiche qu'elles donnent.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/motif-et-rappel-de-l-accord-prealable.test.ts

Motif et introduction des deux demandes d'accord préalable, et la convocation et
la permission qui s'y ajoutent. Traces écrites à la main (rien n'y est prouvé
sauf ce que le test pose) ; attendus recopiés du catalogue de l'éditeur et de
ses aperçus PDF.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/texte-de-l-accord-prealable.test.ts

Texte des deux demandes d'accord préalable : la raison que lit le patient et le
lexique qu'elle remplit, sur des traces écrites à la main. Avec urgence
attestée, l'éditeur n'écrit rien pour C ni pour N. Les motifs que la raison
affiche sont aussi ce que la demande donne au journal des parcours.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/texte-de-la-fiche-positive.test.ts

Texte de la fiche patient positive pour `ISSUE_PMT`, `ISSUE_S3141` et les deux
accords préalables : titres, cartes et badges, sur des traces écrites à la main.
Les attendus sont recopiés du catalogue de l'éditeur, qu'on ne relit pas ici.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/acceptee/texte-de-la-permission.test.ts

Motif administratif du modus et permission de sortie du S3141 (Q2.8.5), lus dans
le texte de la fiche, sur des traces écrites à la main.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/boutons-a-l-ecran.test.tsx

Le vrai simulateur, ouvert sur une seed de l'écran des seeds ; chaque issue a ses
boutons et seulement eux (leurs libellés se testent dans
`boutons-du-resultat.test.ts`). L'écran des seeds ne rejoue que les seeds qu'il
liste. « Télécharger » n'existe que pour les issues à fiche. Les boutons du
résultat s'y ordonnent sans ceux des developer tools ni de la trace de debug. Le
`h1` et le texte de R3 viennent avec le résultat et son PDF chargés ; le centre
de référence, seul sur sa page, avance de lui-même.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/catalogue-resultats.test.ts

Le catalogue des textes de R2 va avec les règles qu'il décrit : l'éditeur y écrit
la version et l'empreinte du modèle (`packageVersion`, `modelSha256`). Un
catalogue recopié sans ses règles, ou l'inverse, échoue.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/journal-du-resultat.test.ts

Le premier résultat donne au journal ses codes, calculés par les règles, et la
composition du transport (ANA22-04) ; `mode` ne dit que le mode terrestre. Sans
support, aucun mode ne s'applique (`null`, `not_applicable`) : hypothèse du point
23 du retour v10.2.2.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/orientee/resultat-du-prescripteur.test.tsx

Les cinq issues sans fiche patient, telles qu'elles s'affichent : `eligibilite`
donne le titre de l'issue, un corps qui porte les textes de l'éditeur, et le nom
de la page (celui du gabarit), que le socle range sous ce nom. Le premier
chargement du catalogue (900 ko) se fait avant les tests, dont le délai ne le
mesure pas. Le catalogue cache l'introduction et « Que faire maintenant ? » de
ces issues (`renderPractitionerIntro`, `renderNextSteps`) et leurs raisons
(`renderReasonPanels`) : titre et introduction restent seuls.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/orientee/scenarios-du-prescripteur.test.ts

Les seeds donnent les traces de l'oracle ; les autres traces sont écrites à la
main, avec les seuls faits et cibles qu'une condition des règles lit. L'oracle a
une ALD de base inconnue là où la seed a un transfert du Centre 15 : on vérifie
le scénario `centre15`, et l'ALD plus bas. R31 (v10.2.1) : le scénario de
l'étranger sans motif n'a pas de codes, sa raison le choisit.
`cible_couverture_inconnue_decisive` ouvre le point de la permission dès qu'un de
ses deux faits reste inconnu, l'autre valant « non ».

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/orientee/texte-du-prescripteur.test.ts

Les phrases attendues sont recopiées du catalogue de l'éditeur : un texte qui
change sans que son oracle change échoue. L'oracle a une ALD de base inconnue là
où la seed a un transfert du Centre 15 (scénario `centre15`). Plusieurs points
ouverts donnent le titre « Plusieurs points restent à vérifier auprès de
l'Assurance Maladie » (point 27). Les titres du pourquoi sont des clés communes
de la caisse, aucun scénario n'en est la source (TS1017-16). Sans point à
relire, le catalogue n'a aucun texte à montrer et rien n'est inventé : le titre
seul reste.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/parcours-ald-et-mineur.test.ts

Profils de la recette N2 de l'éditeur, sous leur identifiant chez lui
(`Recette_parcours_N2.json`, v10.1.3). Ses numéros de réponse possible sont nos
identifiants : la réponse 8 de Q1.2 est `8_BRANCARDAGE`. Un soin sans lien direct
avec l'ALD ne fonde rien, le brancard suffit à l'ambulance ; Q1.3.b se pose sur
la page de Q1.3 et n'ajoute aucune page ; « ALD sans lien » est un cas des
compléments de recette v10.1.4.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/permission-non-confirmee-a-l-ecran.test.tsx

Recette de production du 19 novembre 2026 : Q2.7 = 4 et Q2.7.a = Non obtenaient
une PMT, l'hospitalisation ouvrant à une permission ordinaire ; le résultat
attendu est celui de la caisse, sans fiche patient ni rien à compléter. Le
moteur se teste dans `p2/permission.test.ts`, la seed
`permission-non-confirmee` dans `metier-sous-node.test.ts`. Le scénario
« permission-inconnue » du catalogue ne montre pas ses consignes : l'éditeur les
retire de la caisse (`renderNextSteps: false`). Le parcours remplit une
quinzaine de champs : 15 s de délai sous la charge de la suite.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/precisions-du-resultat.test.ts

Une seule réponse validée prouve une précision ; sinon la clé manque
(`README.md` du paquet de l'éditeur, « Précisions éditoriales utiles »).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/r2.test.ts

Un cas par membre de `ResultatR2`, et la preuve qu'il se sérialise en JSON sans
rien perdre : ni élément React, ni fonction, ni classe. L'écran qui le montre est
éprouvé à part (`acceptee/`, `refusee/`, `orientee/`).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/refusee/fiche-negative.test.tsx

La seed `issue-non-eligible` donne les textes de l'aperçu de l'éditeur
(TS1014-J05). `eligibilite` donne le titre du prescripteur, rouge foncé, et sa
phrase ; la feuille est posée sous ses logos avec son titre et sa raison. Une
ALD avec un patient qui se déplace seul se dit par la réponse possible 2 de Q1.3.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/refusee/raison-non-eligible.test.ts

Chaque raison du catalogue se choisit sur la trace qui prouve sa condition, mot
pour mot ; un fait absent n'est jamais « non ». Avec nos réponses,
`cible_reason_code` reste indéfini sur cette issue : la raison se lit sur
`cible_motif_transport` (voir `raison-non-eligible.ts`).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/refusee/texte-de-la-fiche-negative.test.ts

Les phrases attendues sont celles de l'aperçu de l'éditeur : un texte qui change
sans que son oracle change échoue.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/refusee/variante-de-la-raison.test.ts

La variante du texte d'une raison vient du catalogue ; la trace dit si sa
situation est prouvée.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/stepper-a-l-ecran.test.tsx

Chaque partie titre son stepper ; P0 et P1 annoncent la suivante, P2 et P3 rien.
Le titre de R2 est vert pour les issues avec fiche et complétion, noir ailleurs.
`sansP2` ne garde que les réponses de P0 et P1 : la seed s'ouvre sur la première
page de P2.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/textes-des-scenarios-de-demonstration.test.ts

Textes des 128 scénarios de démonstration (paquet v10.1.8,
`integration_resultats/scenarios-demonstration.json`). Un scénario prend ses
faits dans `scenarios-demonstration.json` par son identifiant, ses réponses et
précisions dans cette fixture ; on en tire la trace, puis notre texte, comparé
champ par champ. La fixture range le texte de l'éditeur sous ses noms, le découpe
comme le nôtre (consignes en lignes, sans `<br>` ni puce, sans la marque
` [badges]`), un titre de « Pourquoi » vide y vaut `null`, et ses blancs en trop
sont réduits avant comparaison. Quatre des 128 scénarios (trajets mixtes) sont
écartés et leur comparaison reste à faire. Ne sont pas comparés : les faits que
la page du prescripteur liste chez l'éditeur (phrases de démonstrateur, non
montrées), les boutons et l'introduction de la fiche (`completeLabel`,
`canComplete`, `patientSheetIntro`), ni les codes, la raison, la variante et le
diagnostic (la raison est une cible, testée dans
`scenarios-de-demonstration.test.ts`).

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/trace-du-resultat.test.ts

Chaque seed donne une trace, comparée à celle de l'oracle v10.1.0
(`exemples-traces-dix-issues.json`, nommée par son rang dans le fichier).
L'oracle donne à toutes ses traces `permissionRepeated: false` et
`segments.ground: true` : valeurs par défaut de ses fixtures, non des réponses —
nos traces n'ont ces clés que si une réponse les prouve. La table `CAS` recopie
l'oracle et commente chaque différence : `lexical.hospitalisation = H-SEANCE-HE`,
`lexical.careFamily = 1`, `article80Context = { kind: transfer, duration:
temporary }`, `permissionContext = { kind: adult-explicit }`,
`convocationContext = { kind: control }`, et pour la caisse un transfert du
Centre 15 là où l'oracle a une ALD de base inconnue. L'orientation
pénitentiaire n'a pas d'issue ; les deux accords préalables en avion ou en bateau
de ligne en ont une seconde. Un patient seul n'a ni Q1.2, ni Q2.8.5, ni Q2.7 :
leurs réponses restées dans le brouillon ne passent pas.

## apps/simulateur-eligibilite/tests/model/eligibilite/r2/traces-du-prescripteur.ts

Traces écrites à la main : rien n'y est prouvé sauf ce que le test pose. Elles ne
donnent aux cibles et aux faits que les valeurs qu'une condition des règles lit.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/boutons-du-resultat.test.ts

Pour chacune des dix issues, le libellé de l'action qui complète, recopié de
`CONTRAT_RENDU_DOCUMENTAIRE.json` (v10.1.3). « Précédent » et « Nouvelle
simulation » sont ceux du socle et se testent à l'écran.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/cellule-medicale.test.ts

Un seul texte, écrit à 9 pt ; un texte qui n'y tient pas fait du cerfa un aperçu :
seul son plus long début s'écrit et la génération le signale avec son maximum.
Seule la justification du lieu éloigné (Q3.4.distance) entre en saisie libre : la
DAP la porte, et la PMT déborde avec la mention du mineur
(`consigne-du-mineur.test.ts`). La DAP courte du test retire cette justification
qui déborde.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/centre-de-reference-rempli.test.ts

N4-01 et N4-02 de `Recette_documents_N4.json` : entre « Oui » et « Non » à
Q3.4.a, seule sa case change, sur le seul volet médical, et le reste du document
ne bouge pas. Ce que vaut la case se teste avec sa rubrique
(`s3138g-rempli.test.ts`, `s3139h-rempli.test.ts`), son absence du S3141 avec la
page du soin (`soin-et-urgence.test.ts`).

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/consigne-du-mineur.test.ts

Le mineur reconnu en soins prolongés coche « ALD non exonérante » sur chaque
volet, et sa mention entre une fois dans le texte du seul volet médical
(`COMPLETION_DOCUMENTS.md`, `mapping_documents.json`) ; avec elle, le texte ne
tient pas à 9 pt et le prescripteur le réécrit. Quand la cible vaut oui se teste
contre les règles (`mineur.test.ts`, `ald-et-mineur.test.ts`), jamais avec une
ALD à 100 % établie ni sans le cas 8 de Q1.3. La place de la mention se teste
avec sa rubrique (`texte-medical.test.ts`). Le parcours de la seed ne coche pas
le cas 8 : aucun mineur reconnu. `pdf-lib` écrit en WinAnsi, où l'apostrophe
typographique est l'octet 0x92.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/documents-du-resultat.test.ts

Gabarit de chaque support, son titre et le texte de R3, recopiés de
`CONTRAT_RENDU_DOCUMENTAIRE.json` (v10.1.3). Les trois se remplissent :
`s3141-rempli.test.ts`, `s3138g-rempli.test.ts`, `s3139h-rempli.test.ts`.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/motifs-de-la-dap-remplie.test.ts

Les motifs que la DAP coche : les fondements établis par les règles, l'Engagement
maternité, le seul motif de la demande d'examen à l'étranger, et l'avion ou le
bateau avec ses cases ; le reste de la DAP se vérifie dans
`s3139h-rempli.test.ts`. Depuis R31 (v10.2.1), l'étranger à examiner a toujours un
motif : ici la série (« non » est l'état de sa case dans le gabarit). La date de
l'AT/MP s'écrit deux fois : sous l'avion ou le bateau, et sous le mode de
transport.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/precision-de-l-urgence.test.ts

T06, R04 : un texte strict, sur une ligne, en 8 pt, sur chaque volet qui la
porte. Il s'écrit tel que saisi : trop long, ou coupé d'un retour à la ligne, il
ne tient pas, le cerfa n'est qu'un aperçu et la génération le signale. La phrase
de l'éditeur fait 232 points en 8 pt : elle tient sur la DAP et pas sur la PMT,
qui en a 218 (`urgence-document.mjs`). La cellule médicale de la DAP déborde
aussi, avec la justification de la distance.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/r3-a-l-ecran.test.tsx

R3 suit C03 pour les cinq documents : stepper titré du document, à « Étape 4 sur
4 » et « Préparation terminée. », puis le texte, la navigation, les deux actions
et l'aperçu. Les gabarits se lisent sur le disque, le PDF se génère et le texte,
qui l'attend, s'affiche. Une nouvelle simulation ne garde rien du document
précédent. « Télécharger » dit « Préparation du PDF » tant que le PDF se génère.
L'écran des seeds ne rejoue que celles que ces tests ouvrent.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/reponses-du-cerfa.ts

Parcours complets, P3 comprise, lus comme le socle les lit au résultat. Le
gabarit se lit sur le disque une fois ; les mêmes données donnent le même PDF,
généré une fois et partagé par les tests qui le relisent.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/rubriques-de-la-dap.test.ts

« Sources et cases » de `COMPLETION_DOCUMENTS.md` et `mapping_documents.json`,
en v10.1.3. Depuis R31 (v10.2.1), l'étranger à examiner a toujours un motif :
sans lui, il va vers la caisse ; le seul motif établi, ici la série, est coché.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/rubriques-de-la-pmt.test.ts

Les rubriques que la PMT ajoute au S3141 et que la DAP reprend, d'après
« Sources et cases » de `COMPLETION_DOCUMENTS.md` et `mapping_documents.json`
(v10.1.3). Le nombre de transports compte les trajets du sens choisi
(`CONTRAT_Q31_QUANTITES.json`) : trois allers-retours valent 3, pas 6.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/rubriques-du-cerfa.test.ts

Les rubriques partagées par les cerfa de R3, d'après `mapping_documents.json` et
`CONTRAT_LIEUX_CERFA.json`. Aucun PDF n'est en jeu : le test de chaque cerfa
vérifie seulement où vont les cellules.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/s3138g-rempli.test.ts

Cellules de la PMT recopiées de `mapping_documents.json` (v10.1.3). Aucune source
fiable pour l'identité : elle reste à écrire à la main, hors l'adresse du
domicile. Les parties d'un lieu s'écrivent ensemble dans sa zone. Le champ
n'admet que 100 caractères : au-delà, l'adresse se dessine dessous. Quatre
allers-retours valent 4, non 8 trajets simples.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/s3139h-rempli.test.ts

Cellules de la DAP recopiées de `mapping_documents.json` (v10.1.3). Aucune source
fiable pour l'identité, hors l'adresse du domicile. Les parties d'un lieu
s'écrivent ensemble dans sa zone. Quatre allers-retours valent 4. Le gabarit
imprime « non » puis « oui », « ALD exonérante » puis « ALD non exonérante »,
chacun suivi de sa case : l'état de chaque case n'est pas son libellé.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/s3141-rempli.test.ts

Cellules du S3141 recopiées de `mapping_documents.json` (v10.1.3). Aucune source
fiable pour l'identité, hors l'adresse du domicile. Le tiers recueilli en Q1.3 est
reporté tel quel pour tous les allers-retours prescrits (TS1018-05,
DOC-Q13-TIERS-20261104) ; sans réponse à Q1.3, ni case ni date. Q1.3 se pose dans
tous les parcours avant le verrou : la reprise en Q3.6 de l'éditeur
(DOC-S3141-REPRISE-TIERS-20261113) n'a rien à rattraper. Le nombre se lit dans
son champ, un chiffre seul se trouvant aussi dans les dates et l'adresse. Les
dates attendues sur les cases du S3141 sont, dans l'ordre, l'accident
(`30092026`), le début de l'hospitalisation (`01102026`), la fin de la période
(`01122026`) et la prescription (`22102026`). Une permission par semaine en
permet 5 par mois.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/taille-des-champs.test.ts

ANA22-03 : chaque texte se mesure sous son identifiant fermé `<support>.<champ>`,
et les parties d'une adresse de départ ou d'arrivée sous un seul,
`*_adresse_native`. Les champs jamais remplis chez nous (bénéficiaire hors son
adresse, assuré, prescripteur, structure, `S3141.cadence`) n'y sont pas : aucune
source fiable.

## apps/simulateur-eligibilite/tests/model/eligibilite/r3/texte-medical.test.ts

`CONTRAT_ELEMENTS_MEDICAUX.json` en v10.1.7 ; libellés de l'Engagement maternité
et du HTNM en v10.2.3 (15 § 1). Les critères de Q1.2, le mode, l'accompagnement
et l'équipement ont leurs cases : le texte n'en dit rien
(DOC-COMMENTAIRES-MEDICAUX-20261104). L'AT/MP a sa case, l'étranger sa consigne
(05 § 6). L'examen se coche en Q2.2.1, l'autre motif de Q2.1 n'écrit aucun soin.
L'hébergement de Q3.8 ne dépend que de la nature des lieux du trajet, et il est le
départ ou l'arrivée : le texte dit le sens. N4-05 : chaque seed qui ouvre la PMT
ou la DAP, P3 répondue comme la PMT, donne un texte sans crochet ni nom de règle ;
il peut rester vide (la permission de `sejour-en-etablissement` ne désigne aucun
soin, et son brancardage a sa case).

## apps/simulateur-eligibilite/tests/model/eligibilite/reponse-changee.test.ts

COR-14 et COR-23 de la v10.1.3, les cas « Distance/ligne », « Certificats »,
« Maternité » et « Contextes » des compléments de recette, et SQ-25
(NAV-SOUS-QUESTIONS-20261113). Le résultat se recalcule des réponses et le
complément repart vierge à chaque verrou : il reste à voir que seules les
réponses qui dépendent de la réponse changée, ou que sa page ne pose plus,
s'effacent, et qu'une réponse indépendante reste. Q2.1.f porte sur les séances
cochées : d'autres séances et sa réponse ne vaut plus même si elle se pose
encore ; les mêmes, et elle tient. L'urgence garde sa réponse (la page de branche
pourrait la poser, ARCH-007) mais ne compte plus. Une preuve actuelle se
réutilise (ARCH-007).

## apps/simulateur-eligibilite/tests/model/eligibilite/rules/declarations.test.ts

Les faits et les cibles sont écrits à la main pour typer le modèle ; rien d'autre
ne garantit qu'ils nomment ce que les règles nomment. Les constantes d'une cible
sont ce qui suit ses `alors` et son `sinon`, sans les apostrophes de publicodes.
Q2.2.1 et Q2.2.1.b se partagent les situations : chacune garde son numéro,
l'examen et l'hébergement de la maternité prennent 14 et 15, la réponse négative
de chaque bloc est la 0 (`CONTRAT_Q221_PROGRESSIF.json`) ; Q2.1 garde les numéros
de ses neuf motifs, Q2.14.motif ceux qui restent sans l'examen
(QST-COLLECTE-UNIQUE), et Q2.6 pose à part sa réponse possible 1 (le type du
transfert).

## apps/simulateur-eligibilite/tests/model/eligibilite/rules/version-des-regles.test.ts

La version des règles que reçoit le journal est celle que l'intégration d'une
livraison écrit dans `rules/VERSION` : une montée du modèle la change sans
toucher à la collecte.

## apps/simulateur-eligibilite/tests/model/metier-sous-node.test.ts

Le métier d'un modèle se charge sous Node, sans Vite ni navigateur, pour qu'un
script ou le serveur calcule une préconisation. Le test lance Node sur
`core/models/<nom>/index.ts`, rejoue les seeds qui annoncent des attendus et
compte celles que la préconisation dément ; le script exécuté n'importe que des
fichiers de `core/`.

## apps/simulateur-eligibilite/tests/model/regles-a-jour.test.ts

`rules/regles.json`, importé par le code, doit être celui que l'éditeur a livré
dans `rules/regles.publicodes`. Il est écrit par `tooling/regles-publicodes.ts` :
un YAML recopié sans relancer le script laisserait le simulateur décider avec
l'ancienne version. Le script écrit aussi `rules/regles.graphe.json`, comparé à
ce que publicodes calcule sur 300 situations tirées au sort, toujours les mêmes
(générateur mulberry32 à graine).

## apps/simulateur-eligibilite/tests/model/resultats-sous-node.test.ts

Sous Node, sans Vite ni écran, le métier d'un modèle sait quelles questions ne
pas poser, ce que dit R2 en donnée et ce que vaut le document de R3. Le test lance
Node sur `core/models/eligibilite/index.ts` seul : aucun fichier de `front/` n'y
entre. `AVEC_UN_SAMSAH` : un patient seul aidé de soins que Q2.2.1.b dit, à qui
l'écran ne pose, de la distance, que la ligne régulière
(`filtrage-par-le-graphe.test.ts`).
