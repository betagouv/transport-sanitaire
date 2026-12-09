# Décisions de code — modèles du simulateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/core/models/eligibilite/besoin.ts`

- Le besoin (Q0.1) ne pèse pas sur l'éligibilité : il ne place que l'offre d'avis,
  et le journal des parcours le reçoit au premier choix validé.

## `apps/simulateur-eligibilite/core/models/eligibilite/cibles/issue.vo.ts`

- La famille d'une issue commande son rendu : acceptée, une fiche patient positive ;
  refusée, une fiche négative ; orientée, la page du prescripteur, sans fiche.

## Convention commune aux faits (`faits/*.fait.ts`)

- Chaque fait suit `CONTRAT_REPONSES_FAITS.json` ; ceux qui citent
  `CORRECTIF_FAITS_SANS_REPONSE.md` suivent ce correctif, qui prime sur le contrat.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/communs.ts`

- Le départ d'une entrée simple (Q2.13) est hors du champ du I de D.162-17 : ni
  transfert, ni Centre 15.
- Une sortie d'hospitalisation vers la prison est définitive (TS1012-04).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/convocation-condition-inverifiable.fait.ts`

- Il suit `REFERENTIEL/16_RELEASE_10_2_3.md` (v10.2.3), que
  `CONTRAT_REPONSES_FAITS.json` ne reprend pas encore.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/convocation-ecartee.fait.ts`

- La preuve d'une convocation écartée est tenue à part de `fait_convocation`, pour
  que les règles évitent de demander une précision sans incidence
  (`cible_convocation_sans_effet`).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/index.ts`

- Le catalogue est annoté `FaitCatalogue<Faits>` : les questions lisent ce catalogue
  et ses faits lisent leurs réponses, si bien qu'un type inféré tournerait en rond.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/permission-mineur-admissible.fait.ts`

- Les dates, la fréquence et l'âge sont garantis par les blocages de la page ; le
  fait ne les revalide pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/preconisation.service.ts`

- Q0.1 dit un besoin, pas un fait : il ne figure donc pas parmi les faits.
- La complétude lit les questions de ses parties et ce que lisent leurs gardes.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/question.ts`

- Une question lit celles d'avant par leur objet. Le type `Questions` se tire des
  parties (`reponses.types.ts`) : le lire ici tournerait en rond.
- Une garde ne lit jamais la complétude de P1 ni de P2 : la constater pose les
  questions, donc lit leurs gardes. Le catalogue la laisse inconnue.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/questionnaire.constants.ts`

- `PARTS` ne contient que P0 à P2 : elles restent modifiables tant que le résultat
  n'est pas verrouillé. P3 vient après le verrou.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/partie-1.constants.ts`

- P1 fait le mode de transport ; aucun résultat ne la suit seule.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/questions/evenements.service.ts`

- Une date d'événement est réelle et au plus tard le jour même, au jour civil de
  Paris (module 02, SQ-27) : une date future est une erreur de saisie.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/questions/q1-3.question.ts`

- La case ALD ne dit que le statut, le lien du soin avec l'ALD se demande à part ;
  l'accident causé par un tiers ne sert qu'aux cerfa, aucun fait ne le lit.
- Le partage ne concerne que le transport assis professionnel et le TPMR. Les règles
  ne donnent le mode qu'une fois P1 complète ; Q1.3 étant la dernière question qui
  le fait, on la tient pour complète le temps de la poser.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/questions/q1-4.question.ts`

- Le catalogue demande que le libellé de Q1.4 précise « en toute autonomie » ou
  « avec l'aide d'un proche », sans donner la phrase : deux libellés sont prévus.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/partie-2.constants.ts`

- Q2.4, Q2.9 et Q2.11 n'ont aucun écran.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/branche.condition.ts`

- L'éditeur ne donne pas de variable de décisivité pour Q2.13 ni pour Q2.14 : la
  condition est la plus étroite que ses règles permettent, et elle lit les faits des
  questions posées avant elle.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/dans-le-circuit.condition.ts`

- Un retour pénitentiaire sans indication médicale sort du circuit de prescription
  (Q2.2.1.indication, point 33 de la v10.1.3).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/retour-penitentiaire.condition.ts`

- Cocher « retour pénitentiaire » ne donne aucun fait ni aucun financeur : il
  qualifie le circuit avant R2 (points 33 et 34 de la v10.1.3) ; la sortie définitive
  vers la prison est une règle des faits.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/conflit-de-lieux.service.ts`

- `Object.fromEntries` perd les noms : la construction manuelle garde à chacun la
  réponse de sa question.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/natures-du-lieu.constants.ts`

- Ces natures précises ne sont plus une liste de P3, qui ne propose que trois
  catégories (QST-LIEUX-TROIS-CATEGORIES-20261105) ; la huitième ne suit plus Q2.13,
  qui garde « D'un autre lieu. » (`CONTRAT_LIEUX_CERFA.json`).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/roles-des-lieux.types.ts`

- Ce module n'importe les questions que pour leur type, si bien qu'une question de P2
  peut le lire sans cycle.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/situations-des-lieux.service.ts`

- Ces situations sont la table de QST-LIEUX-001 (`REFERENTIEL/02`), lue dans
  l'orientation qu'on lui donne : P3 la tire du sens du document, P2 essaie les deux.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-13.question.ts`

- Un sens seulement documentaire reste à P3 (Q3.1.2).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-2-1-a.question.ts`

- Une permission va de l'établissement au lieu de vie, ou en revient : une dialyse ou
  un hébergement la contredit.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-2-1-indication.question.ts`

- Une modification clinique invalide la qualification, d'où sa dépendance à Q1.1, Q1.2
  et Q1.3.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-1-finalite.question.ts`

- La distance seule n'ouvre plus l'accord préalable : il faut un soin ou un examen
  adapté.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-2-terrestre.question.ts`

- Le bloc autonome que prévoit l'éditeur pour une ligne acquise ailleurs n'a pas lieu
  d'être : aucune autre question ne dit la ligne régulière.
- Sa réponse est une donnée de l'application (`segments.ground` chez l'éditeur), pas
  un fait ni une cible : R2 la lit.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-6.question.ts`

- Q2.6 se pose dans le champ I de l'article 80 : un transfert, un autre déplacement
  pendant un séjour en établissement, la permission d'un adulte autorisée pour les
  soins ou l'organisation de l'établissement, une admission ou un séjour en HAD.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-8-6.question.ts`

- La période des permissions finit un jour avant la fin de la première : le jour même
  est permis, la période se donnant en jours et la permission en heures.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/partie-3.constants.ts`

- P3 vient après le verrou et ne décide plus : ses réponses ne touchent ni aux faits ni
  aux cibles de R2.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/conditions/supports-du-complement.condition.ts`

- Le support de l'issue est figé au verrou : c'est lui qui décide de ce que P3 pose.
  Les trois supports ont un départ et une arrivée, et seul le S3141 n'a pas de
  rubrique médicale.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/categories-du-lieu.constants.ts`

- Les trois catégories de P3 sont documentaires : une catégorie ne prouve aucune
  nature précise, et la nature que P2 prouve garde la sienne
  (`CONTRAT_LIEUX_CERFA.json`, `presentation`).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/cotes-de-q26.service.ts`

- Q2.6 prouve la nature d'un lieu au moins, pas lequel : P2 la place quand elle le
  peut, les catégories de P3 réduisent les placements possibles, et seul un doute qui
  reste se demande.
- Une catégorie ne prouve pas une USLD : elle écarte seulement les côtés où elle ne
  pourrait pas être.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/lieux-du-trajet.service.ts`

- Q2.2.5 situe le lieu à l'étranger ; Q3.2 et Q3.3 ne le découvrent pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/cotes-du-lieu.factory.ts`

- Deux natures ne se placent pas au même lieu : la question de l'EHPAD lit celle de
  l'USLD.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/lieu.factory.ts`

- Aucune distance ne se compare aux adresses.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-1-1.question.ts`

- Ce nombre ne recalcule pas la série de P2.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-1-3.question.ts`

- La fréquence des permissions de Q2.8 est rappelée au-dessus de Q3.1.3 : elle ne se
  convertit pas en nombre par mois (TS1014-E04).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-4.question.ts`

- La précision générique facultative est retirée : le prescripteur réécrit la cellule
  médicale en R3 s'il veut préciser, et rien de ce que ces questions recueillent ne
  requalifie P2.
- Aucun code de nomenclature ne s'affiche dans le rappel du soin ; l'intitulé de
  chaque fait rappelé est le nôtre.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-5.question.ts`

- La référence du Centre 15 ne se demande pas : un appel au Centre 15 entre
  établissements va toujours à la caisse, sans document à compléter.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-6-1.question.ts`

- La date de l'AT/MP est documentaire : ni le motif, ni le document, ni la DAP n'en
  dépendent.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-7.question.ts`

- Le cerfa n'a qu'une case Oui / Non ; Q3.7 aide à la cocher, ses cas ne se proposant
  que dans un contexte hospitalier et pour les supports dont la notice les cite.
- Les cas reprennent les notices des cerfa, seuils compris. Les cas 3 et 4 sont ceux
  de la PMT et du S3141, le cas 6 celui de la DAP.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/r2.service.ts`

- R2 est une donnée, sans React : le même résultat se rendrait à l'écran ou se
  renverrait tel quel en JSON.
- La trace suit le « Contrat de trace » du README de l'éditeur, moins la version du
  paquet, l'empreinte du modèle et la révision.
- Sans mode, deux causes : un fait dont les règles dépendent manque, ou le catalogue
  n'a aucun texte pour ce mode.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/r2.types.ts`

- `avis.texte` se termine par une espace : le courriel le suit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/acceptee/precisions.constants.ts`

- Les séances retenues suivent l'ordre du lexique (CH, RA, HE), qui entre dans
  l'identifiant.
- « Accident du travail ou maladie professionnelle » : Q2.2.1.b ne les sépare pas,
  seul l'identifiant commun est prouvé.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/acceptee/texte.service.ts`

- Tous les mots viennent du catalogue de l'éditeur, recopiés tels quels : le fichier
  choisit et range, mais n'écrit aucun mot.
- Le mode d'un trajet en ligne régulière et celui de sa partie terrestre ne sont pas
  dans le catalogue : ce sont ceux de la projection et du rendu de l'éditeur
  (v10.2.1).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/precisions.constants.ts`

- Le même site, l'USLD et l'EHPAD n'ont aucune question qui les prouve.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/texte.service.ts`

- Tous les mots viennent du catalogue, recopiés tels quels ; `factsReference` n'est
  pas repris, l'éditeur le disant phrase de démonstrateur.
- `selonLAffichage` réduit le texte aux sections que le catalogue montre
  (`REFERENTIEL/03` §4.2, D08) : sans les raisons, il ne reste que le titre et
  l'introduction.
- `whyText` ne porte que des « Titre : texte » ou des points numérotés « 1. … 2. … » ;
  une ligne vide y sépare deux paragraphes.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/texte.types.ts`

- Les éléments du pourquoi de l'étranger n'ont pas d'identifiant au catalogue : ce sont
  ses `whyItems`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/precisions.constants.ts`

- Q2.10.b : un appareillage qui n'est pas l'un des trois que vise R.322-10 2°.
- « Non » à Q2.3.3 ne dit pas quelle condition de la série manque : rien n'en est
  inféré.
- L'ALD se lit en Q1.3 et Q1.3.b, jamais par `fait_ald_liee`, qui y mêle la déficience
  (MET-ALD-LIEN-001).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/texte.service.ts`

- Depuis la v10.1.4 (TS1014-J05), ni cartes ni conseil sur l'ALD : le bloc de ce que
  l'Assurance Maladie ne rembourse pas les remplace.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/autres-termes-du-lexique.service.ts`

- Sans rang prouvé, le terme prend la dernière valeur de son nom au catalogue.
- La portée de l'ambulance quand le trajet comprend un avion ou un bateau ne vient pas
  du catalogue : c'est celle de la page « Modus Operandi » de l'éditeur
  (`sources/s_modus.md`), espace compris.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/blocs-de-consigne.service.ts`

- Le catalogue écrit les consignes en texte à balisage léger : `<br>` pour les lignes,
  « • » pour une puce, `[badges]` pour les besoins que la trace établit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/cartes-et-badges.service.ts`

- Les critères viennent de Q1.2, tels que les réponses les disent (`trace.criteres`),
  jamais d'un critère déduit : sans professionnel, Q1.2 ne s'est pas posée.
- Un trajet en ligne régulière sans partie terrestre établie n'a aucun badge : aucun
  besoin terrestre n'est établi (§7.3 du contrat).
- Un critère de Q1.2 a un ou deux libellés : en TPMR, le fauteuil est déjà dit par son
  badge, il ne reste que l'assistance.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/catalogue.constants.ts`

- Le catalogue vit dans son module pour se charger à la demande (`R2.catalogue`) par un
  import statique : le serveur de dev de Vite sert un JSON en JavaScript, et le
  navigateur refuse alors un `import()` qui porte l'attribut `type: "json"`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/catalogue.types.ts`

- Le fichier `rules/catalogue-resultats.json` est recopié tel quel : ce type en décrit
  la forme, et son chargement vérifie à la compilation que le fichier livré la
  respecte. Les noms des champs sont ceux de l'éditeur.
- `blueReminder` est nul : le bloc bleu du délai est retiré (TS1014-J04).
- `administrativeLexicon` porte les définitions du motif administratif quand elles
  diffèrent de celles du contexte (TS1014-J02). Seule la PMT en porte.
- Le scénario de l'étranger (v10.2.1) n'a ni libellé, ni titre du pourquoi, ni
  paramètres, ni codes : il n'existe que pour la caisse, qui le choisit par sa raison.
- Dans `params`, `null` signifie que le scénario n'en demande pas la preuve ; la clé est
  absente d'un scénario gardé pour la compatibilité, comme celui de la dialyse.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/ce-que-lit-un-bloc.factory.ts`

- La lecture d'un bloc de R2 déclare ce qu'il lit des cibles et des faits, et ce que
  lisent les textes qu'il appelle ; `TraceDe` en tire le type de ce qu'il reçoit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/ce-que-lit-un-bloc.types.ts`

- `criteres` liste les numéros de Q1.2 réellement choisis, jamais refaits depuis
  `fait_critere_tap`, qui les regroupe.
- `sejourReel` n'est pas une clé de l'éditeur : un texte de R2 le lit ici plutôt que de
  redécouper l'identifiant du lexique.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/consignes-du-modus.service.ts`

- Le catalogue écrit le modus en balisage léger : `<br>`, `**N. Titre**`, « • »,
  `[motif_Administratif]` et `[badges]` ; le fichier lit ce balisage et n'y met aucun
  mot.
- Les motifs commencent par « un », et la fiche de l'éditeur élide : « au titre d'un
  transport ».
- Le catalogue ferme parfois le gras après un saut de ligne
  (`**2. Comment être remboursé ? <br>**`) : le saut sort du gras.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/motif.factory.ts`

- `MotifFactory.de` retire le texte : celui-ci garde ses repères, que seul le lexique
  remplit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/precisions.types.ts`

- Les clés et valeurs sont celles de l'éditeur (README, « Précisions éditoriales
  utiles ») ; une précision qu'aucune réponse ne prouve n'a pas de clé, et le texte
  prend son repli.
- `lineType`, `camspType`, `eventFinalityClarified` et `transportExclusionRule` n'ont
  aucune question qui les pose : elles restent absentes.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/raison-non-eligible.service.ts`

- Le code de raison des règles reste indéfini avec nos réponses (`cible_care_status`
  dépend de faits sans question) ; une non-éligibilité sans motif de transport vaut
  `AUCUN_MOTIF_TRANSPORT`, comme dans la trace de l'éditeur.
- Le texte de la dialyse ne sert que sans séjour réel, sinon il dirait plus que le vrai.
- Une raison absente de la table des conditions est inactive
  (`AUCUN_ALD_CADRE_NON_QUALIFIANT` depuis la v10.1.6, `AUCUN_AUTRE_SOIN` depuis la
  v10.1.8) : « Autre motif » seul garde le texte générique.
- `AUCUN_SERIE_NON_QUALIFIANTE`, `AUCUN_AUTRE_DEPLACEMENT` et `TRANSPORT_EXCLU` ne
  deviennent jamais vrais : « Oui » à Q2.3.3 qualifie déjà la série, aucune question ne
  clarifie la finalité, et notre fait d'exclusion vaut toujours « non » (arbitrages
  [ÉDITEUR]).
- Une distance inconnue garde le texte générique de la série, qui ne dit aucun seuil
  (TXT-SERIE-COURTE-001).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/sans-blancs-de-trop.service.ts`

- Les blancs en trop viennent d'une espace laissée par un terme vide du lexique, ou de
  sauts de ligne au milieu d'un « Pourquoi » : chaque suite de blancs vaut une espace,
  et le texte n'en garde ni devant ni derrière.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/scenarios-de-la-caisse.service.ts`

- La trace ne porte qu'une raison, `cible_reason_code`, celle du premier point : les
  autres se relisent dans les cibles et les faits, aux conditions mêmes des règles.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/segments-du-texte.service.ts`

- Le catalogue porte sa mise en forme, lue sans HTML en morceaux que React affiche un
  par un ; un lien n'est repris que s'il va en http ou https.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/variante-du-resultat.service.ts`

- « U », une ligne régulière que les réponses ne disent pas, n'arrive pas : Q2.3.2 est
  une case seule, validée avec la distance, avant toute issue à fiche positive.
- Le rang du titre du prescripteur : 0 pour un déplacement par ses propres moyens, 1
  pour un transport sanitaire. Un trajet en ligne régulière prend le 0 : rien n'établit
  qu'une partie en soit sanitaire (§4.3 du contrat).
- Le titre et le modus d'un trajet en ligne régulière sont ceux que l'avion et le
  bateau partagent : aucune réponse ne dit lequel des deux.
- Seul « non partagé » est prouvé par une case cochée ; le reste prend le libellé du
  partage possible, titre et modus étant les mêmes dans les deux cas.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/r3.service.ts`

- R3 est le second résultat : le document que la préconisation complète, avec son
  choix, son titre, le libellé du bouton qui y mène depuis R2, et son texte.
- Le document dépend de `cible_support_id` : S3138g → PMT (Cerfa 11574*07) ; S3139h →
  DAP (Cerfa 11575*08), pour les deux DAP et l'étranger ; S3141 → prescription de
  permission de sortie ; AUCUN → aucun document, R2 est le dernier écran.
- Les gabarits sont ceux de `formulaires/` de la v10.1.3, à l'octet près
  (`PROVENANCE_FORMULAIRES.json`).
- La DAP et l'étranger partagent le gabarit S3139h : le titre se lit sur l'issue, pas
  sur le support. Tant que le document n'est pas prêt, le titre perd « prête à
  imprimer », un titre d'attente qui n'est pas au contrat.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3138g.ts`

- La PMT est la prescription médicale de transport (S3138g, Cerfa 11574*07) ; où
  chaque entrée s'écrit dans le gabarit est dans
  `front/models/eligibilite/r3/s3138g/`.
- La précision de l'urgence est un dessin de son cerfa : le gabarit n'a pas de champ
  pour elle.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3139h.ts`

- La DAP est la demande d'accord préalable (S3139h, Cerfa 11575*08), qui sert aussi à
  la demande d'examen d'un transport à l'étranger ; son rendu est dans
  `front/models/eligibilite/r3/s3139h/`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3141.ts`

- Le S3141 est la prescription de transport d'une permission de sortie, pour un patient
  de moins de 20 ans (Cerfa 3141) ; son rendu est dans
  `front/models/eligibilite/r3/s3141/`.
- Il n'a aucune rubrique médicale (COR-10), et la case de l'accident causé par un tiers
  suit le libellé imprimé, pas l'état d'export du gabarit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/avion-ou-bateau.rubrique.ts`

- « ALD non exonérante » se coche même sans avion ni bateau pour un mineur reconnu en
  soins prolongés, sans que la DAP le coche pour autant ; la personne accompagnante est
  celle de P1 sur ce trajet, les règles n'ayant pas de cible propre au trajet aérien.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/beneficiaire.rubrique.ts`

- L'adresse du bénéficiaire est celle du domicile saisie en Q3.2 ou Q3.3, jamais celle
  d'un assuré ni d'un établissement ; sans domicile au trajet, la cellule reste vide.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/centre-de-reference.rubrique.ts`

- Le transport vers un autre centre de référence des maladies rares ne s'écrit que sur
  le volet médical : la PMT page 3, la DAP page 2. La case suit Q3.4.a, posée après le
  verrou : les cibles y sont figées.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/mode.rubrique.ts`

- Une cible indéfinie ou sans objet laisse sa case vide : le transport partagé ne se
  coche que sur une preuve (COR-06).

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/motifs-de-la-dap.rubrique.ts`

- Le transport à l'étranger à examiner n'établit aucun motif : sa demande d'examen
  s'écrit dans le texte médical. L'Engagement maternité suit sa cible, qui reste vide
  en pratique.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/nombre.rubrique.ts`

- Trois allers-retours valent 3, avec la case aller-retour cochée, et non 6 ; le nombre
  ne compte que les trajets de ce document, deux documents pouvant former une série.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/precision-de-l-urgence.rubrique.ts`

- La précision s'écrit telle que saisie, retours à la ligne compris : un retour à la
  ligne ne s'imprime pas, il se corrige, et son dessin est l'affaire de l'écran.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/prescription.rubrique.ts`

- La date de prescription est le jour de Paris de la complétion ; elle se fige pour les
  téléchargements de ce résultat et ne remplace aucune date de soins, d'accident ou de
  permission.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/rubrique.types.ts`

- Une rubrique porte des cellules que plusieurs cerfa partagent, et le calcul de chacune ;
  elle ne connaît aucun gabarit. Chaque cerfa prend les rubriques qu'il a, en tout ou en
  partie, et dit dans quel champ va chaque cellule.
- Une cellule porte le nom que lui donne l'éditeur (`mapping_documents.json`) ; une
  valeur inconnue laisse sa cellule vide, elle ne coche jamais « Non ».
- Une cellule se lit sur les questions validées : une réponse restée d'une question qui
  ne se pose plus, après un retour en arrière, ne s'écrit pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/texte-medical.rubrique.ts`

- Rien n'y vient de l'autonomie, des critères de Q1.2, du mode, de l'accompagnement ni de
  son équipement, ni de l'AT/MP, ni de l'ALD, ni du transport à l'étranger : les cases
  du mode et des liens le disent, et l'étranger a sa consigne
  (DOC-COMMENTAIRES-MEDICAUX-20261104, DOC-CELLULE-MEDICALE-20261116 § 6).
- Quand ni Q2.1 ni Q1.3 ne disent le soin, la nature saisie en Q3.4 ouvre le texte, telle
  quelle : la cellule est un seul texte, que le prescripteur relit en fin de P3.
- La saisie du prescripteur remplace la variable du contrat sans prendre la forme des
  segments.
- Un seul préfixe introduit les finalités établies, l'examen puis l'hébergement
  (15 § 1, arbitrage du 23 novembre 2026).
- Le sigle et sa définition s'écrivent dans deux ordres : le contrat met le sigle
  d'abord, les libellés le mettent après ; une définition est une suite de mots à
  majuscule, que peuvent lier « à », « de », « d' »…

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/trajet.rubrique.ts`

- L'aller-retour ne se coche que si le retour est le même trajet, adresses inversées ;
  plusieurs permissions du S3141 en sont chacune un.

## `apps/simulateur-eligibilite/core/models/eligibilite/seeds-catalogue.ts`

- Une seule trace de l'oracle ne se rejoue pas telle quelle : l'oracle donne à la caisse
  une ALD dont la base juridique est inconnue, et nos questions ne la posent pas ; la
  seed de la caisse prend un transfert demandé par le Centre 15, autre raison d'envoyer
  le patient à la caisse (`oracle-par-reponses.test.ts`).

## `apps/simulateur-eligibilite/core/models/fake/besoin.ts`

- L'avis suit la commande : sous le premier résultat pour un thé, sous le second pour un
  café ; sans boisson, il suit le premier résultat.

## `apps/simulateur-eligibilite/core/models/fake/cibles/cibles-de-la-commande.service.ts`

- La commande se calcule en code mais se lit comme toute cible, et la mise en garde est
  décidée par le moteur de décision qu'on lui donne : ce modèle ne décide rien du
  transport.

## `apps/simulateur-eligibilite/core/models/fake/cibles/evaluation.ts`

- Le moteur ne reçoit pas un fait absent : avec du lait et un citron à décider au
  service, la mise en garde reste indéfinie ; sans lait, elle est décidée, citron connu
  ou non.

## `apps/simulateur-eligibilite/core/models/fake/faits/communs.ts`

- Un fait ne lit pas de cible : `given` ne vient donc pas de `questions/question.ts`.

## `apps/simulateur-eligibilite/core/models/fake/questions/p1/questions/service.question.ts`

- Le service est la question de démonstration qui porte un rappel, une aide dépliable,
  des réponses possibles incompatibles, une alerte qui mène à une réponse d'avant, une
  question sous la réponse possible qui l'ouvre, et une que deux réponses possibles
  ouvrent.

## `apps/simulateur-eligibilite/core/models/fake/r3/bon-de-commande.ts`

- Le bon de commande traduit la commande en DTO ; son gabarit est dans
  `front/models/fake/bon-de-commande.ts`, et les instructions sont suivies de la
  remarque.

## `apps/simulateur-eligibilite/core/models/fake/r3/r3.service.ts`

- Sans boisson, il n'y a rien à compléter : R2 est le dernier écran.

## `apps/simulateur-eligibilite/core/models/fake/seeds-catalogue.ts`

- Une seed passe tout le complément et garde le jour dans ses bornes : demain, quel que
  soit le jour où elle est rejouée.
