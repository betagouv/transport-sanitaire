# Décisions de code — modèles du simulateur

Ce que le code ne dit pas de lui-même, déplacé hors des commentaires. Une section
par fichier source d'origine.

## `apps/simulateur-eligibilite/core/models/eligibilite/besoin.ts`

- Le besoin (Q0.1) n'a aucun effet sur l'éligibilité : le socle s'en sert seulement pour
  placer l'avis, et le journal des parcours le reçoit au premier choix validé. Sans
  réponse, il n'est pas connu.

## `apps/simulateur-eligibilite/core/models/eligibilite/cibles/composition-du-transport.vo.ts`

- La composition du transport suit le point ANA22-04 du retour de l'éditeur en v10.2.2 :
  ce que le trajet combine, la ligne régulière et une partie terrestre, et le mode de cette
  partie.
- Elle ne lit que des preuves validées : le fait de la ligne régulière (Q2.3.2), la réponse
  de Q2.3.2.terrestre, les cibles du support et du mode. Jamais un texte affiché, ni une
  réponse qu'on n'a pas donnée.
- `SansMode` vaut `null` : la composition n'a pas de mode terrestre, ou rien ne le prouve.
- Une partie terrestre n'est établie que par « oui » et écartée que par « non » ; sans
  réponse, elle reste inconnue (règle R03).
- Seules les compositions `terrestre seule` et `mixte` portent un mode terrestre. `inconnue`
  ne le porte pas : sans preuve, elle classerait un trajet que rien n'établit.
- Sans support, aucun mode ne s'applique : c'est l'hypothèse du point 23 du retour v10.2.2.
  Un support inconnu laisse la composition inconnue.

## `apps/simulateur-eligibilite/core/models/eligibilite/cibles/issue.vo.ts`

- La famille d'une issue commande son rendu : acceptée, elle a une fiche patient positive ;
  refusée, une fiche négative ; orientée, elle renvoie le prescripteur vers quelqu'un
  d'autre.
- Chaque issue des règles a exactement une famille : une issue que l'éditeur ajoute ne
  compile pas tant que sa famille n'est pas déclarée.

## `apps/simulateur-eligibilite/core/models/eligibilite/cibles/noms.constants.ts`

- Les listes de cibles suivent l'ordre des règles de l'éditeur.
  `tests/model/eligibilite/declarations.test.ts` les compare à `rules/regles.publicodes` :
  une cible ajoutée, retirée ou renommée côté règles doit l'être ici.

## Convention commune aux faits (`faits/*.fait.ts`)

- Chaque fait suit `CONTRAT_REPONSES_FAITS.json`. Ceux qui citent
  `CORRECTIF_FAITS_SANS_REPONSE.md` suivent ce correctif, qui prime sur le contrat.
- Un fait absent n'est jamais transmis aux règles et ne vaut jamais « non » : ce qui en
  dépend reste indéfini.
- Les faits de prestation (`fait_conditions_soin_verifiees`, `fait_correspondance_univoque`,
  `fait_exclusion_soin_prouvee`, `fait_prestation_non_couverte_declaree`,
  `fait_preuve_prescripteur_qualifiante`, `fait_preuve_prestation_absente`,
  `fait_regime_verifie`, `fait_source_officielle_active`) restent masqués : les
  sous-questions a à e et i à l de Q2.1, et le régime, ne changent aucune sortie.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/ald-exonerante-3-ou-4.fait.ts`

- Q1.3 validée sans le cas 2 ne dit rien du statut de l'ALD : il reste inconnu, et non
  « non ».

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/ald-liee.fait.ts`

- Sans lien direct déclaré en Q1.3.b, le fait vaut « non », quelle que soit la déficience.
- Le correctif prime sur le contrat, et la règle `MET-ALD-LIEN-001` (REFERENTIEL/01) fait
  foi.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/bariatrique.fait.ts`

- La page ne propose ce motif qu'avec un critère d'ambulance coché en Q1.2.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/centre-reference-destination.fait.ts`

- Aucune question avant le verrou ne pose ce fait : Q3.4.a, en P3, précise le document
  sans requalifier P2.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/communs.ts`

- Les réponses et règles partagées mot pour mot par plusieurs faits se nomment ici. Chaque
  fait écrit ses propres règles dans son fichier.
- Un fait ne lit que des questions validées et d'autres faits : `given` ne lui offre ni
  cible ni jour au typage, et le catalogue s'y arrête.
- Un séjour en établissement de santé : « déjà hospitalisé » coché avec le cadre
  établissement, ou une sortie d'établissement (Q2.1.g) (TS1014-B01). Le même motif en HAD
  vaut séjour en HAD (TS1014-B01).
- Le départ d'une entrée simple (Q2.13) est hors du champ du I de D.162-17 : ni transfert,
  ni Centre 15.
- « Sans séance ni séjour » suit la négation précise `negation_precise_v1002` de
  `fait_situation_soins_qualifiante` : un autre motif qu'une hospitalisation, ou une
  admission en HAD, n'est pas un séjour.
- Une sortie d'hospitalisation vers la prison est définitive (TS1012-04) : elle exclut le
  transfert, le Centre 15 et la permission.
- Une permission écartée en Q2.2.1.a empêche Q2.5 de se poser ; si Q2.5 est validée, elle
  décide.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/convocation-condition-inverifiable.fait.ts`

- Seul « Je ne peux pas le vérifier » à Q2.10.a ou Q2.10.b établit ce fait, et seulement si
  aucune autre réponse ne tranche déjà la convocation. Une question sans réponse ne
  l'établit pas : la précision reste accessible, et les règles la demandent
  (`cible_convocation_a_preciser`). Établi, il envoie à la caisse
  (`cible_convocation_inconnue_decisive`).
- Il suit `REFERENTIEL/16_RELEASE_10_2_3.md` (v10.2.3), que `CONTRAT_REPONSES_FAITS.json`
  ne reprend pas encore.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/convocation-ecartee.fait.ts`

- La preuve d'une convocation écartée est tenue à part de `fait_convocation` : proposée et
  écartée en Q2.2.1.b, ou une catégorie de Q2.10 qui ne s'applique pas. Les règles en
  tirent `cible_convocation_sans_effet`, qui évite de demander une précision sans incidence.
- Sans cette preuve, le fait reste inconnu : un écran qui ne s'est pas posé n'écarte rien.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/convocation.fait.ts`

- Une condition impossible à vérifier laisse le fait inconnu, et les règles envoient à la
  caisse. Avant Q2.10, la convocation cochée en Q2.2.1.b reste à qualifier ; écartée, elle
  vaut « non ».

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/dap-maternite.fait.ts`

- Q2.14 se lit en deux groupes (`CONTRAT_Q214_GROUPES.json`) : une condition cochée dans
  chacun établit le dispositif, « Aucune » dans l'un l'écarte.
- L'examen coché en Q2.2.1 tient lieu de motif : Q2.14.motif ne se repose pas
  (QST-MAT-SEPARATION). Un groupe sans réponse laisse le fait à la maternité signalée en
  Q2.2.1.
- L'examen et l'hébergement proposés puis non cochés écartent tous deux le fait ; un seul ne
  nie pas l'autre. Un HTNM coché avec la maternité l'écarte si Q2.14.trajet évalue le
  déplacement du HTNM (`DEPLACEMENT_EVALUE_EXPLICITE`, TS1018-04).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/distance-plus-150.fait.ts`

- 150 km exactement ne dépassent pas le seuil.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/distance-plus-50.fait.ts`

- 50 km exactement ne dépassent pas le seuil. La série de transports est qualifiée
  séparément, par `fait_serie_qualifiante`.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/evenement-sans-soin.fait.ts`

- Ce fait dit un fondement autonome qualifié, pas l'absence de tout soin : une permission
  d'un mineur admissible, d'un adulte autorisée (Q2.7 = 3), d'un adulte à sa charge
  confirmée, une convocation qualifiée en Q2.10, ou l'Engagement maternité l'établissent.
- Il vaut « non » quand la permission, la convocation et l'Engagement maternité sont tous
  trois écartés. Un soin ordinaire de Q2.1 n'en écarte aucun, et « Autre motif » n'établit
  rien : le fait reste alors inconnu.
- Il suit `CONTRAT_REPONSES_FAITS.json`, FAIT-EVENEMENT-SANS-SOIN-20261113 (module 01) et
  `qualifier-evenement-autonome.mjs`.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/exception-article80-admission-had.fait.ts`

- Q2.13.admission_had l'établit sans attendre Q2.6 : le séjour en établissement, le retour
  au domicile pour commencer la HAD et le départ de cet établissement sont alors acquis
  (v10.2.3, réutilisation 01).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/exception-article80-admission-sans-sejour.fait.ts`

- Ce cas ne se propose que pour un transfert définitif sans séjour initial ; sinon le fait
  vaut « non », avec sa raison.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/exception-article80-air-mer.fait.ts`

- Le cas ne se propose pas quand Q2.3.2 dit déjà une ligne régulière : le fait vaut alors
  « oui ». Pour la permission d'un adulte, Q2.6 ne se pose pas sur une ligne régulière : le
  fait vaut « oui » sans elle (QST-PERMISSION-EXCEPTIONS-20261113).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/exception-article80-radiotherapie.fait.ts`

- Ce cas ne se propose que pour un transfert provisoire ou un autre déplacement ; sinon le
  fait vaut « non », avec sa raison.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/exclusion-transport-prouvee.fait.ts`

- Aucune question ne pose ce fait au médecin : le logiciel constate dans les règles
  chargées qu'elles ne portent aucune règle d'exclusion du transport. Le fait vaut donc
  « non », sans que ce soit une preuve d'éligibilité.
- Une simulation se fait en une fois, sur le modèle chargé à l'ouverture : le constat vaut
  pour toute la simulation.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/finalite-soins-longue-distance.fait.ts`

- Un psychologue, un transfert ou « Autre motif » ne prouvent pas une finalité de soins ;
  Q2.3.1.finalite le dit quand les règles la demandent. Elle ne se pose pas après une
  preuve : sa réponse ne la contredit jamais.
- Il suit `finalite-longue-distance.mjs` (QST-FINALITE-LONGUE-DISTANCE).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/hospitalisation.fait.ts`

- Une HAD n'établit pas l'hospitalisation à elle seule : la séance de P1 en décide, comme
  sans séjour (TS1014-B01). L'admission en HAD à domicile non plus.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/htnm-hors-maternite.fait.ts`

- Le HTNM se dit hors Engagement maternité dans son libellé même (point 11). Coché avec
  l'examen ou l'hébergement de la maternité, il attend que Q2.14.trajet dise le déplacement
  évalué : celui de la maternité l'écarte (`DEPLACEMENT_EVALUE_EXPLICITE`, TS1018-04). Une
  maternité cochée seule l'écarte, proposé et non coché.
- Il suit aussi `CONTRAT_Q221_PROGRESSIF.json`.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/htnm-segment-verifie.fait.ts`

- Hors Engagement maternité, aucune règle du segment d'un HTNM n'est vérifiée : un HTNM
  coché en Q2.2.1 met le fait à « non », et la caisse tranche.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/index.ts`

- Le catalogue est annoté `FaitCatalogue<Faits>` : les questions lisent ce catalogue et ses
  faits lisent leurs réponses, si bien qu'un type inféré tournerait en rond.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/mineur-soins-prolonges-a-verifier.fait.ts`

- Aucune question ne le pose : Q1.3 n'a pas de réponse « je ne peux pas le vérifier », et
  les rattrapages Q2.2.2 à Q2.2.4 ne se posent pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/mineur-soins-prolonges-reconnus.fait.ts`

- La déficience requise est prouvée par l'aide d'un proche en Q1.1, ou par un critère de
  Q1.2.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/motif-camsp.fait.ts`

- Le second bloc de Q2.2.1 est le seul endroit où le CAMSP se découvre (QST-COLLECTE-UNIQUE).
  Son libellé couvre la séance en ville organisée dans le parcours de l'enfant
  (QST-RACCORDEMENTS-001).

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/noms.constants.ts`

- La liste des faits suit l'ordre des règles ; `tests/model/eligibilite/declarations.test.ts`
  la compare à `rules/regles.publicodes`.
- `IMPOSEE_PAR_LA_DECISION` marque une complétude qu'aucune garde ne lit : la constater pose
  les questions, c'est la décision qui l'impose.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/p1-complete.fait.ts`

- Aucune garde ne lit la complétude de P1 : la constater pose les questions de P1, et c'est
  la décision qui l'impose, une fois P1 complète. Ce qu'elle lit se déclare avec sa valeur
  dans `faits/preconisation.service.ts`.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/p2-complete.fait.ts`

- Même principe que `fait_p1_complete`, sur P2.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/partage-incompatible.fait.ts`

- La page ne propose ce motif qu'au transport assis professionnel et au TPMR.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/permission-charge-patient.fait.ts`

- Sans la confirmation de l'établissement (Q2.7.a), le fait reste inconnu : un « non » en
  ferait une permission ordinaire, et l'hospitalisation ouvrirait une PMT.
- La charge du patient ne vaut que pour 20 ans ou plus.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/permission.fait.ts`

- Seul Q2.2.1.a la dit, et elle ne se pose qu'avec un séjour coché en établissement : c'est
  le seul endroit où la permission se découvre (QST-COLLECTE-UNIQUE).
- Une HAD n'ouvre aucune permission (TS1014-B01). Le séjour écarté, l'entrée en
  établissement (Q2.1.g) ou la sortie vers la prison l'excluent.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/permission-mineur-admissible.fait.ts`

- « Non » à la durée déclarée (Q2.8.duree_48h) écarte la permission ; « Oui » seul ne
  l'établit pas (DATES-SEULES-20261104), l'autorisation de Q2.8.4 décide aussi.
- Les dates, la fréquence et l'âge sont garantis par les blocages de la page.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/preconisation.service.ts`

- Q0.1 dit un besoin, pas un fait, et ne figure donc pas parmi les faits.
- La décision impose la complétude : P1 et P2 sont complètes quand toutes leurs questions
  posées ont leur réponse. Un retour pénitentiaire hors du circuit de prescription ne
  complète pas P2 : les règles ne concluent pas alors (point 34).
- La complétude lit ses parties : leurs questions et ce que lisent leurs gardes. Hors du
  circuit, P2 lit Q2.2.1.indication, une de ses questions.
- P2 incomplète ne vaut jamais « non » : une P2 incomplète ne dit pas que la décision est
  fausse.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/prefere-transport-commun.fait.ts`

- Q1.4 ne se pose qu'au patient qui se passe d'un professionnel ; sinon la préférence est
  sans objet et vaut « non ».

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/serie-qualifiante.fait.ts`

- Q2.3.3 porte sur la conjonction entière : « Non » ne dit pas quelle condition manque.
- Elle ne se pose pas sous 50 km (Q2.3.1) : la série reste alors absente, et les règles
  l'écartent par la distance.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/trajet-etranger.fait.ts`

- Une extrémité du trajet à l'étranger (Q2.2.5) l'établit ; le seul lieu des soins ne suffit
  pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/type-dialyse-non-verifiable.fait.ts`

- Q1.3.a n'a que « Oui » et « Non » : y répondre met le fait à « non », et Q1.3 validée sans
  dialyse en centre aussi. Le questionnaire ne propose plus de réponse inconnue, si bien que
  le fait ne vaut jamais « oui ».

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/question.ts`

- Une réponse possible se répond par un slug fait de son numéro dans le catalogue de
  l'éditeur suivi de ce qu'elle veut dire. Le libellé affiché est celui du catalogue, mot
  pour mot.
- Les réponses possibles se déclarent dans l'ordre du catalogue, qui est l'ordre de l'écran,
  sauf quand le catalogue en donne un autre (Q1.3).
- Une garde lit les faits des questions validées avant elle, et les cibles que les règles en
  tirent : figées au verrou, sinon calculées sur ces faits.
- Une question lit celles d'avant par leur objet. Le type `Questions` se tire des parties
  (`reponses.types.ts`) : le lire ici tournerait en rond.
- Une garde ne lit jamais la complétude de P1 ni de P2 : la constater pose les questions,
  donc lit leurs gardes. Le catalogue la laisse inconnue.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/question.types.ts`

- `Inconnu` vaut `undefined` : la réponse qui le dirait n'est pas donnée, on ne le sait pas
  encore. Ce n'est pas « non ».

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/questionnaire.constants.ts`

- Les parties suivent l'ordre du catalogue de l'éditeur.
- `PARTS` ne contient que P0 à P2 : elles restent modifiables tant que le résultat n'est pas
  verrouillé. P3 vient après le verrou.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/reponses.ts`

- Les faits, R2, R3 et les seeds lisent les réponses par identifiant, avec ce `given`.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/partie-1.constants.ts`

- P1 fait le mode de transport ; aucun résultat ne la suit seule.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/questions/evenements.service.ts`

- La date d'un accident est réelle et au plus tard aujourd'hui, au jour civil de Paris
  (module 02, SQ-27). Une date future est une erreur de saisie : elle grise « Suivant », et
  le calendrier ne la propose pas. L'accident causé par un tiers (Q1.3) et l'AT/MP (Q3.6.1)
  la bornent ainsi.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/questions/q1-3.question.ts`

- Q1.3.b se place sous sa case ALD (QST-ALD-LIEN-001), la date de l'accident causé par un
  tiers sous la sienne (QST-Q13-TIERS-20261104), et Q1.3.a sous la liste quand une dialyse
  y figure. Décocher la case retire sa question et sa réponse avec elle.
- La case ALD ne dit que le statut : le lien du soin avec l'ALD se demande à part. L'accident
  causé par un tiers ne sert qu'aux cerfa, aucun fait ne le lit.
- Le partage ne concerne que le transport assis professionnel et le TPMR. Les règles ne
  donnent le mode qu'une fois P1 complète ; Q1.3 étant la dernière question qui le fait, on
  la tient pour complète le temps de la poser.
- L'ordre d'écran de Q1.3 est fixé par son contrat : le mineur suit l'ALD, et le partage vient
  juste avant « Aucune », qui ferme la liste (TS-1020-03). Les slugs gardent le numéro du
  catalogue.
- Les réponses de Q1.3 s'affichent dans l'ordre du catalogue, et non dans celui des numéros.
- La corpulence ne compte qu'avec un motif d'ambulance : retiré en Q1.2, il emporte la
  réponse.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p1/questions/q1-4.question.ts`

- Le catalogue demande que le libellé de Q1.4 précise « en toute autonomie » ou « avec l'aide
  d'un proche », sans donner la phrase : deux libellés sont donc prévus.
- Les sous-titres de chaque choix sont recopiés au caractère près des textes validés (module
  02, v10.2.4), une phrase par ligne. Ils n'informent que.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/partie-2.constants.ts`

- Q2.4, Q2.9 et Q2.11 n'ont aucun écran.
- Un retour pénitentiaire hors du circuit de prescription s'arrête aux contextes
  (`questions/q2-2-1-indication.question.ts`).
- Le départ d'une admission en HAD précède Q2.5, qu'il écarte.
- Les exceptions suivent la permission : celle d'un adulte autorisée les pose aussi.
- La page de branche ne s'affiche que si l'une de ses questions se pose. Le sens y suit le
  départ, qu'il lit. La finalité au-delà de 150 km et l'urgence y ont leur place suivante :
  elles s'y posent si le trajet ne les a pas posées.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/branche.condition.ts`

- La page de branche est la dernière de P2 : elle porte ce que Q2.13 et Q2.14 lisent toutes
  deux.
- Une question de branche ne se pose que si sa réponse peut changer l'issue. L'éditeur ne
  donne pas de variable de décisivité pour Q2.13 ni pour Q2.14 : la condition est la plus
  étroite que ses règles permettent, et elle lit les faits des questions posées avant elle.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/dans-le-circuit.condition.ts`

- Un retour pénitentiaire sans indication médicale sort du circuit de prescription
  (Q2.2.1.indication, point 33 de la v10.1.3).
- Hors du circuit, plus rien ne se pose : c'est la condition des pages qui suivent les
  contextes.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/retour-penitentiaire.condition.ts`

- Le retour vers un établissement pénitentiaire (réponse possible 10 de Q2.2.1) qualifie son
  circuit avant R2 (points 33 et 34 de la v10.1.3, `CONTRAT_CONTEXTES_V1012.json` et
  `CONTRAT_ORIENTATION_ADMINISTRATIVE.json`). La sortie définitive vers la prison est une
  règle des faits (`faits/communs.ts`). Cocher la réponse possible ne donne aucun fait ni
  aucun financeur.
- Une preuve qualifiée de P1, ou une séance médicale du déplacement, établit déjà
  l'indication médicale. Sinon Q2.2.1.indication la demande : voyager seul ou avec un proche
  ne dit ni qu'elle existe, ni qu'elle manque. Un critère de Q1.2, une ALD liée au soin, les
  soins prolongés reconnus d'un mineur ou une séance du déplacement la prouvent ; ni une ALD
  sans lien, ni une dialyse qui n'est pas une hémodialyse ne suffisent (`REFERENTIEL/02`
  QST-RACCORDEMENTS-001, TS1015-08).
- « Non » sort le trajet du circuit : plus rien ne se pose, les règles ne concluent pas, et
  R2 oriente vers l'administration pénitentiaire, sans issue ni document.
- Une sortie d'hospitalisation (Q2.1.g = 2), hors permission, est une sortie définitive vers
  la prison : ni transfert de l'article 80, ni permission, ni Centre 15 entre établissements.
  Q2.5 ne se pose pas.
- Une permission suit sa branche (Q2.7, Q2.8), un transfert Q2.5 et Q2.6. Un transfert entre
  établissements ne mène pas à une prison : il se refuse. Pour tout autre soin, la prison
  n'est que l'adresse d'arrivée, en P3.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/sejour.condition.ts`

- Le cadre du séjour en cours, « déjà hospitalisé » coché, est un établissement de santé ou
  une HAD (TS1014-B01). Une sortie d'établissement (Q2.1.g) dit déjà l'établissement : le
  cadre ne se demande pas alors.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/conflit-de-lieux.service.ts`

- Un conflit de lieux certain (NAV-LIEUX-CONFLIT-CERTAIN-20261106) s'arrête avant R2 : les
  réponses de P2 donnent à un lieu des natures inconciliables dans le sens acquis, ou, sans
  sens acquis, à l'aller comme au retour.
- Un conflit qu'un seul sens crée demande ce sens avant R2 : Q2.13.sens
  (QST-LIEUX-CONFLIT-CERTAIN-20261106). Un sens qui ne change rien aux lieux reste une
  précision de P3.
- Chaque question dont un lieu ou le sens se tire porte l'incohérence. Elle ne lit que les
  réponses d'avant elle et la sienne : celles qui suivent comptent sans réponse, ce qui
  n'ajoute aucun rôle. L'alerte va à la question dont la réponse crée le conflit, pas à
  celles qui la suivent sur la page. Ses liens mènent aux réponses d'avant qui le fondent
  (NAV-LIEUX-CORRECTION-001).
- Le message d'alerte est celui de l'éditeur, mot pour mot.
- L'incohérence d'un conflit tient avec la réponse de sa question et pas sans elle : elle
  porte le message de l'éditeur et les réponses d'avant à revoir.
- Les libellés de l'éditeur distinguent Q1.3, qui dit la situation particulière, des
  questions de P2, qui disent le déplacement.
- Un aller-retour équivalent se lit comme l'aller : deux orientations suffisent.
- Le sens ne vient que de Q2.13.sens, et un aller-retour différent n'en donne aucun.
- Le sens que les réponses établissent ne vient que de Q2.13.sens : plusieurs permissions
  n'en disent aucun.
- Les réponses d'avant sans lesquelles le conflit ne serait plus certain se lient une par
  libellé, le premier dans l'ordre des questions.
- `Object.fromEntries` perd les noms : la construction manuelle garde à chacun la réponse de
  sa question.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/natures-du-lieu.constants.ts`

- Ces natures précises ne sont plus une liste de P3, qui ne propose que trois catégories
  (QST-LIEUX-TROIS-CATEGORIES-20261105) : ce que P2 établit s'y rappelle sous ce libellé.
- Elles suivent l'ordre de Q2.13. Le cabinet et l'autre lieu sont deux natures
  (`CONTRAT_LIEUX_CERFA.json`) : la huitième ne suit plus Q2.13, qui garde « D'un autre
  lieu. ».

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/roles-des-lieux.service.ts`

- Ces rôles sont ceux de QST-LIEUX-001 (`situations-des-lieux.service.ts`), lus dans une
  orientation, l'aller ou le retour. P3 la tire du sens du document
  (`p3/lieux/roles-dans-le-sens.service.ts`).
- Une nature établie se rappelle sans se redemander. Une nature que P2 borne sans la fixer,
  comme le lieu de vie d'une permission ou les deux bouts d'un transfert, se choisit parmi
  celles qu'elle permet. Deux rôles qui se contredisent se refusent.
- Chaque situation donne ses rôles ; la première qui établit un lieu le fixe.
- Un exemple de natures inconciliables : le retour d'une permission arrive à l'établissement,
  un retour pénitentiaire à la prison (TS1014-AUDIT-02).
- Un transfert va d'un établissement à un autre, une radiothérapie en ville à un centre ou un
  cabinet. Deux rôles qui se contredisent ne laissent aucune nature.
- L'USLD et l'EHPAD que Q2.6 cite sont chacun l'un des deux lieux. Avec une radiothérapie en
  ville, c'est l'établissement d'origine, que P2 fixe.
- `SansBorne` et `NonEtablie` valent `undefined` : aucune situation ne borne le lieu, ou
  aucune ne fixe sa nature.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/roles-des-lieux.types.ts`

- Ce module n'importe les questions que pour leur type, si bien qu'une question de P2 peut le
  lire sans cycle.
- `NatureDeQ26` : Q2.6 cite ces natures sans dire lequel des deux lieux elles sont.
- La dernière question de `Lues` dit le sens, qualifié avant R2. Plusieurs permissions n'en
  disent aucun.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/situations-des-lieux.service.ts`

- Ces situations sont la table de QST-LIEUX-001 (`REFERENTIEL/02`), lue dans l'orientation
  qu'on lui donne. P3 la tire du sens du document, P2 essaie les deux.
- Un rôle fixe la nature d'un lieu ou la borne à quelques natures. Un séjour en établissement
  fixe l'établissement ; une USLD que Q2.6 cite peut l'être. Le lieu de vie d'une permission
  n'est pas présumé domicile : il se choisit.
- `q26` : Q2.6 cite cette exception de l'article 80.
- Q2.1.g : une entrée arrive à l'établissement, une sortie en part. Une admission en HAD
  arrive au domicile, et ne part de l'établissement que si le patient y séjourne
  (TS1014-E06).
- Q2.6 réponse possible 10 : un départ hospitalier vers le domicile. Réponse possible 8 : un
  transfert provisoire, qui part de l'établissement d'origine et y revient.
- La réponse possible 10 de Q2.2.1 fixe l'arrivée pénitentiaire.
- L'établissement et le lieu de vie s'orientent par le sens du document. Le lieu de vie se
  choisit ; la prison s'y ajoute pour un retour pénitentiaire, qui part toujours de
  l'établissement vers elle (TS1014-E05).
- Q2.5 = 2 pendant un séjour en établissement : l'aller en part, le retour y revient. Une
  admission en HAD de Q2.6 n'y revient pas : elle quitte l'établissement pour le domicile.
- Un séjour en HAD : l'aller part du domicile, le retour y revient. Aucun établissement ne
  s'en déduit.
- L'HTNM de Q2.2.1 est l'arrivée de l'aller, le départ du retour. Celui de l'Engagement
  maternité n'est pas forcément un lieu du trajet : Q3.8 le recueille sinon.
- Q2.13 nomme le départ d'une entrée ; son autre lieu n'est pas un cabinet.
- L'établissement d'un séjour : une USLD que Q2.6 cite peut l'être, la nature se choisit
  alors entre les deux (TS1014-E08).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/lieux/situations-des-lieux.types.ts`

- Un aller-retour équivalent se décrit dans le sens de l'aller.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-10.question.ts`

- Q2.10 se place après la permission, avec l'agrément du fournisseur (Q2.10.a) et
  l'appareillage (Q2.10.b) sur la même page.
- Elle se pose quand Q2.2.1.b signale une convocation (réponse possible 13), le seul
  endroit où elle se découvre (QST-COLLECTE-UNIQUE). Sans cela Q2.10 ne se pose pas : la
  convocation proposée puis écartée en Q2.2.1.b vaut déjà « non ».
- Les réponses de Q2.10.a correspondent à la réponse possible 6 de Q2.10, et chacune finit
  par un point (TS1016-08).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-13-admission-had.question.ts`

- Q2.13.admission_had ne se pose que quand tout le reste est acquis : Q2.1.g dit le retour
  au domicile pour commencer la HAD, Q2.2.1 et son cadre le séjour en établissement,
  Q2.2.1.a écarte la permission, et il ne reste qu'à dire que le patient part de cet
  établissement.
- « Oui » établit l'admission en HAD sans Q2.5 ni la réponse possible 10 de Q2.6. « Non » ne
  déduit rien et laisse Q2.5 se poser (v10.2.3, réutilisation 01).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-13.question.ts`

- Q2.13.depart se pose quand une entrée en établissement laisse `fait_transfert_article80`
  absent, ce qui envoie à la caisse : la nature du départ dit si l'entrée est simple.
- Q2.13.sens se pose quand le sens change la cohérence des lieux et qu'aucune réponse ne
  l'établit (détail 8 de Q2.13, QST-LIEUX-CONFLIT-CERTAIN-20261106). Un sens seulement
  documentaire reste à P3 (Q3.1.2).
- Les libellés de Q2.13.depart sont ceux de WORDING-07 et WORDING-P2-04 (v10.1.4), sigles
  après leur libellé. Ceux de Q2.13.sens sont ceux du sous-champ `sens` de Q2.13
  (`REFERENTIEL/02`), mot pour mot.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-14.question.ts`

- Q2.14 porte les deux groupes de l'Engagement maternité sur la page de branche :
  l'éloignement puis le motif, qui lit aussi l'éloignement. Q2.14.trajet, sous Q2.2.1, se
  pose quand la maternité et un HTNM sont cochés ensemble (TS1018-04).
- Q2.2.1 découvre l'examen et l'hébergement, deux cases indépendantes (QST-MAT-SEPARATION).
  L'examen coché est déjà la finalité du déplacement, donc le motif ne se repose pas.
  L'hébergement seul ne prouve pas son organisation dans le dispositif : le motif ne
  propose alors que celle-ci.
- La maternité et un HTNM hors dispositif, cochés ensemble, ne disent pas lequel des deux
  déplacements s'évalue : Q2.14.trajet le demande, car deux déplacements font deux
  simulations (`CONTRAT_Q221_PROGRESSIF.json`, `qualification_maternite_htnm`).
- Les réponses de Q2.14.trajet sont celles de `CONTRAT_REPONSES_CONDITIONNELLES.json`. Le
  blocage de « deux trajets » nomme la cause : deux déplacements, pas deux sens d'un trajet
  (complément 08 du 16 novembre 2026, § 6).
- Q2.14.eloignement est le premier groupe de `CONTRAT_Q214_GROUPES.json`.
- Q2.14.motif se pose pour l'hébergement seul, sauf quand l'éloignement a déjà écarté le
  dispositif : le motif ne changerait plus rien. C'est le second groupe du même contrat,
  tel qu'il se pose pour l'hébergement seul
  (`whenAccommodationDiscoveredAndExamNotEstablished`) ; sa réponse `examen_8_9` ne s'y
  propose pas, l'examen se cochant en Q2.2.1.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-1.question.ts`

- Q2.1 se saute quand P1 prouve déjà un motif de transport, et ce saut ne donne aucun
  « non ». Q2.1.f se pose quand même si plusieurs séances sont cochées.
- Q2.1 ne propose que les neuf motifs généraux (QST-COLLECTE-UNIQUE). Les situations qu'elle
  proposait aussi ne se découvrent plus qu'à un endroit : les séances en Q1.3, le CAMSP et
  la convocation en Q2.2.1.b, la permission en Q2.2.1.a, l'examen et l'hébergement de la
  maternité en Q2.2.1. Ne pas les choisir ici ne nie aucune d'elles.
- Q2.1.f se pose dès que deux séances sont cochées, dialyse comprise, sans attendre
  l'hémodialyse confirmée (TS1014-L04).
- Le choix « consultation » ne prouve pas de lien avec l'ALD : ce lien se demande à part
  (QST-Q21-CONSULTATION).
- Le choix « autre motif » remplace 14 et 15 par une réponse générique (QST-Q21-AUTRE-MOTIF),
  qui ne nie aucune situation cumulable.
- Q2.1.f porte sur les séances cochées : d'autres séances et sa réponse ne vaut plus ; un
  motif de plus ne change rien (NAV-SOUS-QUESTIONS-20261113, SQ-25).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-2-1-a.question.ts`

- Q2.2.1.a s'affiche dans le panneau du séjour, après son cadre (NAV-PANNEAUX-20261116).
- Une permission va de l'établissement au lieu de vie, ou en revient : une dialyse ou un
  hébergement la contredit.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-2-1-cadre.question.ts`

- Q2.2.1.cadre suit « déjà hospitalisé » coché en Q2.2.1 (TS1014-B01). Une sortie
  d'établissement (Q2.1.g) dit déjà l'établissement : le cadre ne se demande pas alors.
- Ses réponses sont celles du `hospitalStayQuestion` de l'éditeur (TS1014-B01).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-2-1-indication.question.ts`

- Q2.2.1.indication se pose quand P1 n'établit pas l'indication médicale d'un retour
  pénitentiaire (point 33 de la v10.1.3). « Non » sort le trajet du circuit de prescription
  (`conditions/dans-le-circuit.condition.ts`).
- C'est le `Q2.2.1.prison-medical` de l'éditeur (point 33, v10.1.3). Une modification
  clinique invalide la qualification, d'où sa dépendance à Q1.1, Q1.2 et Q1.3.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-2-1.question.ts`

- Les précisions de Q2.2.1 la suivent sur la même page, chacune dans son fichier : le cadre
  du séjour, la permission (a), qu'une HAD n'ouvre pas, et l'indication médicale d'un retour
  pénitentiaire. Q2.2.1.b vient seule sur la page suivante : les précisions du premier bloc
  peuvent déjà ôter tout effet à ses situations.
- Chaque bloc a sa réponse négative, qui ne nie que les propositions qu'il affiche
  (`CONTRAT_Q221_PROGRESSIF.json`). Le second se pose après n'importe quelle réponse au
  premier, même négative, et le graphe le saute quand plus rien ne peut en dépendre. Q2.2.1
  se pose sur tous les parcours, même quand Q2.1 est sautée.
- Chaque situation de ces blocs ne se propose qu'ici : Q2.1 n'en dit plus aucune
  (QST-COLLECTE-UNIQUE).
- Le premier bloc de Q2.2.1 suit `CONTRAT_Q221_PROGRESSIF.json` (v10.1.6). Les situations
  venues de l'ancien Q2.2.1.b gardent leur numéro parmi les treize du catalogue ; le séjour
  et l'étranger gardent leur identifiant d'avant. L'examen et l'hébergement de la maternité,
  deux cases depuis la v10.1.7, prennent 14 et 15 (QST-MAT-SEPARATION). La réponse négative,
  sans numéro au catalogue, porte 0.
- Une autre réponse validée au premier bloc efface celle du second, qui se repose s'il reste
  utile ; les autres réponses restent (NAV-Q221-PROGRESSIF-001).
- Le second bloc suit le même contrat (v10.1.6) : ses réponses gardent leur numéro parmi les
  treize du catalogue (S1), et la réponse négative porte 0. Le centre de référence (8) n'en
  fait plus depuis la v10.1.2 : il se recueille en P3.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-1-finalite.question.ts`

- Q2.3.1.finalite ne se pose que si aucune réponse d'avant ne prouve la finalité de soins et
  que sa réponse change l'issue (`cible_finalite_longue_distance_decisive`) : la distance
  seule n'ouvre plus l'accord préalable, il faut un soin ou un examen adapté. « Non »
  n'écarte que ce fondement.
- Elle a deux places, comme l'urgence : la page du trajet, après la distance et la série qui
  peuvent la rendre inutile, avant l'urgence ; puis celle de la branche, si le trajet ne l'a
  pas posée. Sur le trajet, elle s'affiche dans le panneau de « Plus de 150 km. »
  (NAV-PANNEAUX-GENERAL-20261116).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-2.question.ts`

- Décochée, la case répond « non ».

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-2-terrestre.question.ts`

- Q2.3.2.terrestre vient de la v10.2.1 (R02). Elle se révèle sous la case Q2.3.2 quand
  celle-ci est cochée, et reste à l'écran une fois répondue. Décocher la case efface sa
  réponse : recochée, la question revient vide.
- La case est toujours sur la page du trajet, aucune autre question ne disant la ligne
  régulière : le bloc autonome que prévoit l'éditeur pour une ligne acquise ailleurs n'a pas
  lieu d'être.
- Sa réponse est une donnée de l'application (`segments.ground` chez l'éditeur), pas un
  fait ni une cible : R2 la lit.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-3.question.ts`

- Q2.3.3 se révèle sous la distance quand le trajet dépasse 50 km, dans le panneau de la
  tranche choisie (NAV-PANNEAUX-GENERAL-20261116).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-4.question.ts`

- Q2.3.4 se pose quand la garde de l'éditeur le dit (`cible_question_urgence_a_afficher`),
  sur les faits des questions posées avant elle. Elle a deux places : la page du trajet,
  puis celle de la branche, où une condition (le dispositif maternité) la pose si le trajet
  ne l'a pas posée. L'éditeur nomme Q2.12 cette reprise de Q2.3 sur la page de branche
  (`CONTRAT_SAISIES_ET_PAGES.md`).
- Elle s'affiche dans le panneau du premier de ses déclencheurs devenu effectif
  (NAV-PANNEAUX-20261116), tant que le motif d'accord préalable qu'elle ouvre tient. La
  tranche de distance porte la longue distance et la série, la case de la ligne régulière
  l'avion ou le bateau, l'éloignement et le motif de Q2.14 le dispositif maternité. Le CAMSP
  et le CMPP venant de Q2.2.1, sur une autre page, seul ce motif la pose à son rang.
- Une place ne vaut que tant que son motif d'accord préalable tient.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-5.question.ts`

- Q2.1 = 9 regroupe le transfert et l'autre déplacement pendant l'hospitalisation ; Q2.2.1.a
  écarte la permission sans dire de quel déplacement il s'agit. Q2.5 les distingue.
- Une sortie d'hospitalisation vers la prison, hors permission, est définitive (TS1012-04).
- Q2.5 se pose quand Q2.1 dit un transfert, ou quand Q2.2.1.a écarte la permission. Une
  sortie définitive vers la prison n'en est pas un. Une admission en HAD depuis le séjour
  attend son départ : confirmé, il dit déjà le déplacement, et Q2.5 ne se pose que s'il est
  écarté (Q2.13.admission_had).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-6.question.ts`

- Q2.6.a, le type du transfert, se pose à part, puis Q2.6 et ses exceptions sur la même page.
  Les exceptions attendent le type quand il se pose : leurs réponses possibles en dépendent.
- Q2.7 dit la permission d'un adulte, autorisée pour les soins ou l'organisation de
  l'établissement : elle relève de l'article 80.
- Une ligne régulière en Q2.3.2 établit déjà l'exception de l'avion ou du bateau, sans
  revote.
- Le type du transfert est la réponse possible 1 du catalogue de Q2.6, posée à part.
- Q2.6 se pose dans le champ I de l'article 80 : un transfert, un autre déplacement pendant
  un séjour en établissement, la permission d'un adulte autorisée, une admission en HAD que
  Q2.1.g établit ou un séjour en HAD (TS1014-B01), sans Q2.5. Elle attend le type du
  transfert quand il se pose. Pour la permission d'un adulte, une ligne régulière établit
  déjà une exception, et les autres ne changent plus l'issue
  (QST-PERMISSION-EXCEPTIONS-20261113). De même pour l'admission en HAD que Q2.13.admission_had
  établit.
- Les réponses de Q2.6 gardent leur numéro du catalogue, où le type est la réponse possible
  1 ; la réponse possible 4 est la nôtre.
- Quand une exception se propose : pour une admission ou un séjour en HAD, sans Q2.5, les
  réponses 2, 3 et 8 ne se proposent pas ; pour la permission d'un adulte, ni la 2 ni la 3,
  car elle suppose un séjour et n'est pas un transfert entre établissements. Les autres se
  proposent toujours.
- Une admission en HAD ou une radiothérapie fixe un lieu : un autre lieu déjà dit la
  contredit.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-7.question.ts`

- Les réponses adultes de Q2.7 se proposent, sauf si Q1.3 dit un patient de moins de 18 ans :
  un fait acquis retire les choix qu'il contredit.
- Q2.7.a est la confirmation de la réponse possible 4 de Q2.7, nommée par nous.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-8-1.question.ts`

- Chaque contrôle de dates se déclare sur la plus tardive des deux questions qu'il compare.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-8-2.question.ts`

- Q2.8.2 est une date seule (DATES-SEULES-20261104). Elle ne précède ni l'hospitalisation
  (Q2.8.1) ni son 14e jour ; le jour de l'hospitalisation est le jour 1.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-8-3.question.ts`

- Q2.8.3 est une date seule (DATES-SEULES-20261104). Elle ne précède pas son début (Q2.8.2) :
  une permission sur une seule date est possible. Sa durée se déclare en Q2.8.duree_48h.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-8-6.question.ts`

- La période des permissions finit un jour avant la fin de la première. Le jour même est
  permis : la période se donne en jours, la permission en heures.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-8-duree-48h.question.ts`

- Les dates seules ne disent pas si la permission dure au plus 48 heures : la réponse en est
  la preuve (DATES-SEULES-20261104). Elle n'est refusée que si les dates la contredisent à
  coup sûr, comptées en jours de Paris, changements d'heure compris. Du 4 au 6 novembre, ni
  « Oui » ni « Non » ne se refuse.
- La réponse contredit les dates quand, même partie au dernier instant du début et rentrée au
  premier de la fin, la permission dure plus de 48 heures ; et quand, même partie au premier
  instant et rentrée au dernier, elle en dure moins.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/transfert-vers-la-prison.constants.ts`

- `TRANSFERT_VERS_LA_PRISON` est le message de l'éditeur qui refuse un transfert entre
  établissements vers un établissement pénitentiaire (Q2.5,
  `conditions/retour-penitentiaire.condition.ts`).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/partie-3.constants.ts`

- P3 vient après le verrou et ne décide plus : ses réponses ne touchent ni aux faits ni aux
  cibles de R2.
- Chaque question ne se pose que si le support de l'issue, figé au verrou, la réclame
  (`CATALOGUE_COMPLET_QUESTIONS.md`, « Partie 3 »,
  `conditions/supports-du-complement.condition.ts`).
- Le sens vient d'abord, puis le nombre que le sens dit.
- Page du départ : la catégorie, la nature d'un autre lieu, le nom, le service, l'adresse.
  L'arrivée place l'USLD et l'EHPAD de Q2.6 une fois les deux catégories connues.
- Le soin ne se redemande pas : il se rappelle au-dessus de la première précision qui
  manque. Sans précision à demander, la page est sautée.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/conditions/engagement-maternite.condition.ts`

- L'Engagement maternité d'une DAP, et l'hébergement du dispositif que dit Q2.14, suivent
  `CONTRAT_Q38_MATERNITE_DOCUMENT.json`. Q3.8 et les lieux du trajet les lisent.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/conditions/supports-du-complement.condition.ts`

- Le support est celui de l'issue, figé au verrou : c'est lui qui décide de ce que P3 pose.
- La PMT (S3138g) et la DAP (S3139h) ont un sens et une rubrique médicale. Les trois
  supports de P3, S3141 compris, ont un départ et une arrivée.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/conditions/urgence-hors-centre15.condition.ts`

- L'urgence attestée hors appel au Centre 15 est celle que Q3.5 précise, et que le cerfa
  coche en « autres ». Les cibles sont celles de l'issue, figées au verrou.
- `cible_urgence_autre` manque tant que l'appel au Centre 15 n'est pas un fait : l'urgence
  attestée suffit alors, puisque l'appel n'est pas établi.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/categories-du-lieu.constants.ts`

- Les trois catégories de P3 (QST-LIEUX-TROIS-CATEGORIES-20261105) sont documentaires : une
  catégorie ne prouve aucune nature précise, et la nature que P2 prouve garde la sienne
  (`CONTRAT_LIEUX_CERFA.json`, `presentation`).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/categories-du-lieu.service.ts`

- `ASaisir` vaut `undefined` : aucune nature prouvée ne s'écrit, elle se saisit.
- La nature d'un autre lieu en toutes lettres ne se saisit pas quand elle est prouvée ; un
  autre lieu sans nature prouvée la demande.
- Les libellés de `placeNature` viennent de `projection-lieux.mjs`. Le HTNM que P2 établit
  vient d'un choix explicite : Q2.2.1 ou Q2.13.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/categories-du-lieu.types.ts`

- `NonChoisie` vaut `undefined` : la catégorie n'est ni fixée, ni encore choisie.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/cotes-de-q26.service.ts`

- Le côté de l'USLD et de l'EHPAD que Q2.6 cite suit QST-LIEUX-TROIS-CATEGORIES-20261105,
  QST-COTE-LIEUX-20261113 et `contraintes-lieux.mjs`. Q2.6 prouve la nature d'un lieu au
  moins, pas lequel : un côté, ou les deux quand les deux extrémités la permettent. P2 la
  place quand elle le peut, les catégories de P3 réduisent les placements possibles, et seul
  un doute qui reste se demande.
- Une catégorie ne prouve pas une USLD : elle écarte seulement les côtés où elle ne pourrait
  pas être.
- `PasCertaine` vaut `undefined` : aucune structure de Q2.6 n'est à coup sûr à ce lieu.
- Aucune répartition ne reste quand les lieux contredisent Q2.6.
- Le lieu que P2 fixe à cette nature, ou les deux, sinon ceux que P2 et la catégorie choisie
  laissent. Le côté répondu tranche.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/lieux-du-trajet.service.ts`

- P2 fixe la nature précise d'un lieu par le motif du trajet, ses contextes ou Q2.13
  (`roles-dans-le-sens.service.ts`). Elle ne se redemande pas : le lieu se rappelle, et sa
  catégorie avec lui. Sinon P3 ne propose que les catégories que P2 et l'autre lieu laissent,
  et une seule possible se fixe (QST-LIEUX-TROIS-CATEGORIES-20261105).
- `NonEtablie` et `NonProuvee` valent `undefined` : P2 ne fixe pas la nature du lieu, ou
  rien ne la prouve.
- L'arrivée lit la catégorie du départ : deux domiciles ne font pas un trajet, et l'USLD ou
  l'EHPAD de Q2.6 va là où le départ ne l'a pas mise.
- Q2.6 cite une USLD ou un EHPAD que les lieux ne peuvent pas être : le trajet se corrige
  (`contraintes-lieux.mjs`).
- Q2.2.5 situe le lieu à l'étranger ; Q3.2 et Q3.3 ne le découvrent pas.
- Une catégorie seule ne prouve aucune nature précise.
- Les catégories possibles excluent un second domicile, et celles où l'USLD ou l'EHPAD de
  Q2.6 n'aurait plus de place.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/lieux-du-trajet.types.ts`

- `fixee` est la catégorie certaine : elle ne se demande pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/roles-dans-le-sens.service.ts`

- Ces rôles sont ceux que P2 établit (`p2/lieux/roles-des-lieux.service.ts`), lus dans le
  sens du document : Q2.13.sens ou Q3.1.2 (`sens-du-trajet.service.ts`). Plusieurs
  permissions ne disent aucun sens.
- `Object.fromEntries` perd les noms : la construction manuelle garde à chacun la réponse de
  sa question.
- Deux situations de P2 peuvent donner à un lieu, dans ce sens, des natures inconciliables
  (TS1014-AUDIT-02).
- Un aller-retour équivalent se décrit dans le sens de l'aller.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/sens-du-trajet.service.ts`

- Le sens des transports vient de Q2.13.sens, qualifié avant R2, sinon de Q3.1.2. Plusieurs
  permissions (Q2.8.5) ne disent aucun sens, même chacune un aller-retour. Les rôles des
  lieux (`roles-dans-le-sens.service.ts`), Q3.1.1, Q3.4.a et le cerfa le lisent.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/champs-du-lieu.factory.ts`

- Les champs d'un lieu viennent après sa catégorie (QST-LIEUX-TROIS-CATEGORIES-20261105,
  DOC-LIEUX-TROIS-CATEGORIES-20261105) : la nature d'un autre lieu quand rien ne la prouve,
  son nom, le service d'une structure de soins. `lieu.factory.ts` les assemble.
- Une seule catégorie possible se fixe sans se demander ; aucune, et l'adresse dit la
  contradiction.
- La nature d'un autre lieu ne se demande qu'à défaut de preuve, sur une DAP : le HTNM, ou
  une autre à préciser.
- Le nom est obligatoire pour une structure, et pour le HTNM d'une DAP. Il appartient à sa
  catégorie : en changer l'efface, et y revenir ne le rend pas (02 § Q3.2/Q3.3, SQ-26).
  Celui d'un autre lieu attend sa nature (02 § Affichage progressif du nom du lieu).
- Une nature d'autre lieu est acquise quand P2 la prouve, qu'elle est choisie ou saisie :
  « Autre nature à préciser » suffit, précision encore vide.
- L'adresse du départ dit les lieux que P2 contredit.
- Deux situations de P2 se contredisent sur un lieu (TS1014-AUDIT-02).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/champs-du-lieu.types.ts`

- `SansRappel` vaut `undefined` : P2 n'établit rien à rappeler sur ce champ.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/cotes-du-lieu.factory.ts`

- Le côté de l'USLD et de l'EHPAD que Q2.6 cite suit QST-LIEUX-TROIS-CATEGORIES-20261105 et
  QST-COTE-LIEUX-20261113. Il ne se demande que si les deux catégories choisies laissent
  encore plus d'un placement (`lieux/cotes-de-q26.service.ts`) : un retour à domicile depuis
  une USLD n'en pose aucun. « Au départ et à l'arrivée » ne se propose que si les deux
  extrémités permettent la structure.
- La question de l'EHPAD lit celle de l'USLD : deux natures ne se placent pas au même lieu.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/cotes-du-lieu.types.ts`

- `SansCote` vaut `undefined` : la question de côté n'a pas de réponse.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/lieu.factory.ts`

- Les questions d'un lieu suivent QST-LIEUX-TROIS-CATEGORIES-20261105 : sa catégorie, sur la
  page d'arrivée le côté de l'USLD ou de l'EHPAD de Q2.6, puis la nature d'un autre lieu, le
  nom, le service, l'adresse. Ce que P2 établit se rappelle sans se redemander
  (`lieux/lieux-du-trajet.service.ts`). Aucune distance ne se compare aux adresses.
- L'arrivée vient après le départ, dont elle lit la catégorie et l'adresse. Sa page porte le
  côté de l'USLD et de l'EHPAD, une fois les deux catégories connues.
- Les côtés précèdent les champs de la catégorie choisie, dans son panneau : ils disent la
  nature du lieu.
- La nature du lieu tient compte de ce que les catégories et les côtés ont dit. Les champs
  d'une structure ou d'un autre lieu s'affichent dans le panneau de la catégorie choisie ;
  l'adresse, commune aux trois, reste dessous (NAV-PANNEAUX-20261116). Une catégorie fixée
  ne se choisit pas : ses champs se posent à leur rang.
- Le rappel se porte sur le premier champ que la catégorie pose.
- Le rappel ne vaut que pour une catégorie certaine : ce que P2 établit, sinon la nature que
  Q2.6 place, sinon la catégorie seule possible.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-1-1.question.ts`

- Le nombre de trajets suit le sens choisi (Q2.13.sens ou Q3.1.2,
  `lieux/sens-du-trajet.service.ts`) : il s'exprime en allers simples, retours simples ou
  allers-retours. Trois allers-retours valent 3 (`CONTRAT_Q31_QUANTITES.json`). Ce nombre ne
  recalcule pas la série de P2.
- Les libellés de Q3.1.1 viennent de `CONTRAT_Q31_QUANTITES.json`, sens par sens.
- L'aller tient lieu de défaut quand le sens n'a pas d'unité.
- Un autre sens change l'unité : le nombre se ressaisit.
- Q3.1.1 s'affiche sous le sens choisi sur la page (NAV-PANNEAUX-20261116). Le sens de Q2.13
  ne se choisit pas ici : le nombre se pose alors à son rang.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-1-2.question.ts`

- Q3.1.2 ne se propose que s'il s'accorde aux rôles que P2 a fixés aux lieux. Une permission
  demande son sens, qu'elle soit seule ou répétée : Q2.8.5 n'en dit aucun. Un sens qualifié
  avant R2, en Q2.13.sens, ne se redemande pas.
- « Aller-retour différent » bloque : une autre simulation traite l'autre sens (TS1001-03).
- Un aller-retour change de motif : il ne se propose pas quand un rôle est fixé en P2.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-1-3.question.ts`

- Q3.1.3 reprend la fréquence de Q2.8 sans la dépasser : une permission toutes les `semaines`
  semaines, sur 31 jours, donne le plus d'allers-retours d'un mois.
- La fréquence des permissions de Q2.8 est rappelée au-dessus de Q3.1.3. Elle ne se convertit
  pas en nombre par mois (TS1014-E04).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-3.question.ts`

- Q3.3 se choisit après le départ, dont il lit la catégorie, et que son adresse ne répète
  pas.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-4.question.ts`

- Q3.4 porte les précisions du soin qui manquent au volet médical de la PMT et de la DAP : la
  nature du soin qu'un autre motif ne dit pas (Q3.4.nature), la justification d'un lieu
  éloigné (Q3.4.distance) et le centre de référence (Q3.4.a).
- La précision générique facultative est retirée (TXT-PARCOURS-COMPLETION-20261116) : le
  prescripteur réécrit la cellule médicale en R3 s'il veut préciser. Le S3141 n'a pas de
  volet médical, et rien de ce que ces questions recueillent ne requalifie P2.
- La DAP au-delà de 150 km demande pourquoi le lieu de soins est éloigné.
- Aucun soin n'est dit quand Q2.1 vaut l'autre motif ou ne s'est pas posée (ALD, mineur,
  ambulance) sans qu'une séance soit cochée en Q1.3. Une permission, l'Engagement maternité
  et un HTNM sont déjà le motif du déplacement : rien à demander (05,
  DOC-CELLULE-MEDICALE-20261116 § 4).
- Le soin validé en P2 se rappelle sans se redemander, au-dessus de la première question que
  pose la page. Aucun code de nomenclature ne s'affiche : le motif de Q2.1, les faits qui le
  précisent, et les séances que P1 a prouvées. Q2.1.l n'est pas codée, faute d'intitulé à
  rappeler. L'intitulé de chaque fait rappelé est le nôtre.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-5.question.ts`

- Q3.5 ne se pose que si les règles ont retenu l'urgence hors appel au Centre 15
  (`cible_urgence_autre`). Elle ne se repose pas, et sa précision ne change rien à l'issue.
- La référence du Centre 15 ne se demande pas : un appel au Centre 15 entre établissements va
  toujours à la caisse, sans document à compléter.
- Le compteur de la précision, mesurée sur le cerfa, est à l'écran (`Model.cerfa.measured`).
  Vide, elle se dit avec la phrase de l'éditeur (T06, R04).

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-6-1.question.ts`

- Q3.6.1 ne redemande pas le lien AT/MP que P2 a établi : sa case est déjà cochée, seule sa
  date manque. La date est documentaire : ni le motif, ni le document, ni la DAP n'en
  dépendent.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-7.question.ts`

- Le cerfa n'a qu'une case Oui / Non ; Q3.7 aide à la cocher. Ses cas ne se proposent que
  dans un contexte hospitalier, chacun pour les supports dont la notice le cite. Aucun cas
  n'est acquis en P2 : « Aucun » n'a rien d'autre à préserver que les cases de cette page.
- Les cas reprennent les notices des cerfa, seuils compris. Les cas 3 et 4 sont ceux de la
  PMT et du S3141, le cas 6 celui de la DAP.
- La notice de la DAP n'a ni l'urgence hospitalière, ni la HAD ou la radiothérapie. Elle
  seule a le traitement mieux adapté.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/questions/q3-8.question.ts`

- Q3.8 est la dernière de P3 : elle porte ce que la DAP d'un Engagement maternité reporte
  dans ses éléments médicaux et que le trajet ne dit pas
  (`CONTRAT_Q38_MATERNITE_DOCUMENT.json`).
- Aucune situation de P2 ne fait de la maternité le départ ou l'arrivée : son nom et son
  adresse se demandent toujours. Un hébergement du dispositif qui est déjà l'un des deux
  lieux garde ceux de Q3.2 ou Q3.3, où son nom devient obligatoire
  (`champs-du-lieu.factory.ts`, TS1016-05).
- Le niveau est celui de `CONTRAT_Q38_MATERNITE_DOCUMENT.json`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/r2.service.ts`

- R2 est une donnée, sans React : le même résultat se rendrait à l'écran ou se renverrait
  tel quel en JSON.
- Il se calcule dans l'ordre : ce que le socle lit pour lui (`R2.lit`), la trace que ses
  textes lisent, puis le `ResultatR2` tiré du catalogue de l'éditeur.
- Le catalogue de l'éditeur (`rules/catalogue-resultats.json`) ne se charge qu'à la demande :
  900 ko de textes n'ont rien à faire sur les pages du questionnaire.
- Chaque issue a sa famille (`issue.vo.ts`), donc son cas : acceptée, une fiche patient
  positive ; refusée, une fiche négative ; orientée, la page du prescripteur, sans fiche.
- Trois situations n'ont aucune fiche : les règles n'ont pas conclu (sans issue), elles
  n'ont pas choisi de mode (sans mode), ou un retour pénitentiaire sort du circuit de
  prescription et R2 oriente vers l'administration pénitentiaire (point 34).
- R2 ne lit que `R2.lit`, que le socle calcule et lui passe : ce qu'il lit des réponses se
  sait sans le dérouler, et ce qu'il lit des cibles et des faits est ce que ses textes
  déclarent. Ce que lit un cas ne compte que pour ses issues.
- La trace suit le « Contrat de trace » du README de l'éditeur, moins ce que nous ne portons
  pas : la version du paquet, l'empreinte du modèle et la révision. Un fait inconnu est une
  clé absente, jamais un « non ».
- `calcul` ne charge les textes que si une issue les demande, et rejette s'ils manquent.
- `sansCatalogue` couvre le hors-circuit et le sans-issue ; il est absent quand une issue
  demande le catalogue.
- Le hors-circuit se traite avant l'issue : elle ne compte alors pas. Sans issue, les règles
  n'ont pas pu conclure, un fait dont elles dépendent étant absent.
- Q2.8.5 dit si la permission se répète ; sans réponse, la clé reste absente.
- Q2.3.2.terrestre dit si le trajet en ligne régulière a une partie terrestre ; sans
  réponse, la clé reste absente, jamais un « non » (R03).
- Le slug d'une réponse possible porte en tête son numéro au catalogue.
- Sans mode, les règles n'ont pas pu choisir le transport : un fait dont elles dépendent est
  absent, ou le catalogue n'a aucun texte pour ce mode.
- Le titre et le texte du hors-circuit viennent de `CONTRAT_ORIENTATION_ADMINISTRATIVE.json`,
  sans introduction : aucune fiche ne suit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/r2.types.ts`

- Un bloc de R2 ne reçoit de la trace que ce qu'il déclare (`TraceDe`).
- La feuille du patient porte la phrase qui l'annonce (point 28) et l'invitation à donner son
  avis par courriel (TS1014-J01). `avis.texte` se termine par une espace : le courriel le
  suit.
- `DemandeLeCatalogue` vaut `undefined` : le résultat attend le catalogue, une issue le
  demandant.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/acceptee/precisions.constants.ts`

- Les séances retenues suivent l'ordre du lexique (CH, RA, HE). Une hémodialyse demande
  Q1.3.a ; plusieurs séances demandent que Q2.1.f les dise vers le même lieu de soins.
- L'identifiant du lexique est le séjour ou les séances, puis leurs familles.
- « Accident du travail ou maladie professionnelle » : Q2.2.1.b ne les sépare pas, seul
  l'identifiant commun est prouvé.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/acceptee/texte.service.ts`

- Le texte de la fiche positive vaut pour `ISSUE_PMT`, `ISSUE_S3141` et les deux issues
  d'accord préalable.
- Tous les mots viennent du catalogue de l'éditeur, recopiés tels quels : le fichier choisit
  le titre, la phrase du contexte, la carte, les badges et le modus, puis les range, mais
  n'écrit aucun mot. Les blocs propres à l'accord préalable sont l'introduction (dans les
  consignes) et la justification dans la raison.
- Un trajet en avion ou en bateau de ligne régulière prend ses titres et son modus, ses
  cartes ont leur préfixe, et il n'a pas de badge ; en accord préalable, ni cartes ni étapes.
  Son mode se dit en texte avant la raison. Avec une partie terrestre (Q2.3.2.terrestre),
  celle-ci se dit aussi en texte, après la raison, et ses étapes viennent à part, sans badge
  (v10.2.1, R01 et R03 ; `rendu-resultats.mjs` de l'éditeur).
- `fiche` est absent quand les règles n'ont pas donné de mode, ou quand le catalogue n'a rien
  pour lui.
- Le mode d'un trajet en ligne régulière et celui de sa partie terrestre ne sont pas dans le
  catalogue : ce sont ceux de la projection et du rendu de l'éditeur
  (`integration_resultats/projection-positive.mjs`, `rendu-resultats.mjs`, v10.2.1).
- Les étapes de la partie terrestre sont celles du modus de son mode, sans badge : l'éditeur
  n'en donne aucun en ligne régulière (R01).
- Une demande d'accord préalable en ligne régulière n'a pas de cartes, même avec une partie
  terrestre (TS1014-J04, R01), ni étapes : elle ne garde que son introduction.
- Le fondement dit pourquoi le transport est pris en charge : le contexte du soin pour la
  PMT, la permission pour le S3141, le contexte et la justification de l'accord pour une
  demande d'accord préalable.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/acceptee/texte.types.ts`

- `raison` est absente quand la trace n'établit aucun contexte ni phrase de permission.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/precisions.constants.ts`

- Q2.5 dit le genre du déplacement, Q2.6.a sa durée. Le même site, l'USLD et l'EHPAD n'ont
  pas de question qui les prouve. Un autre déplacement pendant le séjour est provisoire.
  L'admission en HAD à domicile prouve le genre « had » seul.
- Q2.7 réponse possible 4 : un transport exceptionnel demandé par écrit par le patient.
- Q2.10 dit le genre ; Q2.10.b l'appareil, pour un appareillage seulement.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/texte.service.ts`

- Le texte vaut pour les cinq issues sans fiche patient : la caisse, l'établissement, la
  permission à la charge du patient, la convocation et le transport à l'étranger.
- Tous les mots viennent du catalogue de l'éditeur, recopiés tels quels : le fichier choisit
  le scénario, puis range ses textes, mais n'en écrit aucun. `factsReference` n'est pas
  repris : l'éditeur le dit phrase de démonstrateur, que le prescripteur ne doit pas lire
  comme des faits du dossier.
- `selonLAffichage` réduit le texte aux sections que le catalogue montre (`REFERENTIEL/03`
  §4.2, D08). Sans les raisons, il ne reste que le titre et l'introduction.
- Aucun point : le titre seul. Un point : son scénario. Plusieurs : son introduction pour
  « plusieurs points », puis chaque scénario. Le titre compte les points, une fois chacun
  (point 27), et celui du pourquoi aussi, lu dans les clés communes de la caisse : aucun
  scénario n'en est la source (TS1017-16, REFERENTIEL/03).
- `whyText` ne porte que des « Titre : texte » ou des points numérotés « 1. … 2. … » sans
  espace entre eux ; une ligne vide y sépare deux paragraphes.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/texte.types.ts`

- Une section de la page sans texte manque : rien n'est inventé.
- Sans liste de scénarios, les points n'ont pas d'identifiant au catalogue : ce sont ceux du
  pourquoi de l'étranger.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/precisions.constants.ts`

- Le numéro de la réponse possible de Q2.1 sert aux soins qui ont une phrase de famille, et
  le slug le porte en tête.
- Q2.10.b : un appareillage qui n'est pas l'un des trois que vise R.322-10 2°.
- Q2.3.3 « Oui » prouve des transports répétés. « Non » ne dit pas quelle condition de la
  série manque : rien n'en est inféré.
- Q1.3 réponse possible 2 dit que l'ALD est reconnue, et Q1.3.b si le soin y est lié
  (MET-ALD-LIEN-001). Non cochée, elle ne dit rien de l'ALD. Le lien ne se déduit jamais de
  `fait_ald_liee`, qui y mêle la déficience.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/texte.service.ts`

- Le texte vaut pour `ISSUE_NON_ELIGIBLE`. Tous les mots viennent du catalogue, recopiés
  tels quels : le fichier choisit la raison puis range les textes, sans en écrire aucun.
- Depuis la v10.1.4 (TS1014-J05), ni cartes ni conseil sur l'ALD : le bloc de ce que
  l'Assurance Maladie ne rembourse pas les remplace.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/texte.types.ts`

- `sousTitre` est absent quand le catalogue le laisse vide.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/autres-termes-du-lexique.service.ts`

- Le catalogue range ces termes dans `lexicon.other`, par nom. Une précision que les réponses
  ne prouvent pas prend la valeur commune, la dernière de chaque nom : Q2.3.2 ne distingue
  pas l'avion du bateau, et aucune question ne dit CAMSP ou CMPP. Rien n'est jamais deviné.
- La portée de l'ambulance quand le trajet comprend un avion ou un bateau ne vient pas du
  catalogue : c'est celle de la page « Modus Operandi » de l'éditeur (`sources/s_modus.md`),
  espace compris. Sans avion ni bateau, la portée est vide.
- Le rang du terme voulu parmi ceux du même nom : sans rang prouvé, le dernier.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/blocs-de-consigne.service.ts`

- Le catalogue écrit les consignes en texte à balisage léger : `<br>` pour les lignes, « • »
  pour une puce, `[badges]` pour les besoins que la trace établit. Le fichier n'écrit aucun
  mot.
- La puce du repère `[badges]` prend ces badges, et disparaît sans eux.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/blocs-de-consigne.types.ts`

- Une puce avec des badges, c'est la légende qui les introduit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/cartes-et-badges.service.ts`

- Les critères viennent de Q1.2, tels que les réponses les disent (`trace.criteres`), jamais
  d'un critère déduit. Le partage et la corpulence viennent des cibles, qui les prouvent.
  Sans professionnel (un proche seul, ou le véhicule personnel), Q1.2 ne s'est pas posée : il
  n'y a ni critère ni badge. Les mots viennent du catalogue.
- Un trajet en avion ou en bateau de ligne régulière garde la carte de son mode. Le préfixe
  de sa portée la limite à la partie terrestre, sur les trois cartes comme dans la projection
  de l'éditeur. Sans partie terrestre établie, il n'a aucun badge : aucun besoin terrestre
  n'est établi (§7.3 du contrat). Avec elle, les badges sont ceux de cette partie (R03).
- La carte de la situation du patient est détaillée quand le catalogue a la carte de ses
  critères, et reste la carte fixe sinon. Chaque texte commence par le préfixe de la portée
  du trajet, vide pour un trajet terrestre.
- Chaque badge exige le fait qui le justifie. Un trajet en ligne régulière sans partie
  terrestre établie n'en a aucun.
- Les critères que porte la carte de chaque mode : 1 à 5 pour un VSL ou un taxi, avec le
  fauteuil (6) pour le TPMR, 6 à 11 pour l'ambulance.
- Le fauteuil est ajouté s'il est prouvé : c'est le même fait que le critère 6.
- Un critère de Q1.2 a un ou deux libellés. Le critère 2 en a deux : en TPMR, le fauteuil
  est déjà dit par son badge, il ne reste que l'assistance.
- Un partage que les réponses ne disent pas n'a pas de carte : la carte fixe, qui n'en dit
  rien, reste.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/catalogue.constants.ts`

- Le catalogue vit dans son module pour se charger à la demande (`R2.catalogue`) par un
  import statique : le serveur de dev de Vite sert un JSON en JavaScript, et le navigateur
  refuse alors un `import()` qui porte l'attribut `type: "json"`. L'affectation vérifie sa
  forme.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/catalogue.types.ts`

- Le fichier `rules/catalogue-resultats.json` est recopié tel quel : ce type en décrit la
  forme, et son chargement (`R2.catalogue`) vérifie à la compilation que le fichier livré la
  respecte. Les noms des champs sont ceux de l'éditeur.
- `packageVersion` est la version du modèle, celle de `rules/VERSION`. `modelSha256` est
  l'empreinte SHA-256 de `rules/regles.publicodes`.
- `blueReminder` est nul : le bloc bleu du délai est retiré (TS1014-J04).
- `administrativeLexicon` porte les définitions du motif administratif quand elles diffèrent
  de celles du contexte (TS1014-J02). Seule la PMT en porte.
- `suppressCardsAndStepsForLine` : une ligne régulière n'a ni cartes ni étapes (TS1014-J04).
- Dans `AffichageDuPrescripteur`, `false` fait manquer la section ; absente, elle s'affiche.
- Le scénario de l'étranger (v10.2.1) n'a ni libellé, ni titre du pourquoi, ni paramètres, ni
  codes : il n'existe que pour la caisse, qui le choisit par sa raison.
- Dans `params`, `null` signifie que le scénario n'en demande pas la preuve ; la clé est
  absente d'un scénario gardé pour la compatibilité, comme celui de la dialyse.
- Un scénario inactif n'est jamais montré.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/ce-que-lit-un-bloc.factory.ts`

- La lecture d'un bloc de R2 déclare ce qu'il lit des cibles et des faits, et ce que lisent
  les textes qu'il appelle ; `TraceDe` en tire le type de ce qu'il reçoit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/ce-que-lit-un-bloc.types.ts`

- Chaque bloc déclare sa lecture à côté de lui, comme un fait déclare ses questions
  (`CeQueLitUnBlocFactory.lecture`), et ne reçoit que cela :
  `static readonly LU = CeQueLitUnBlocFactory.lecture({ cibles: given.cibles(...) }, ...)`,
  puis `TraceDe<typeof X.LU>`.
- Un texte qui en appelle un autre inclut sa déclaration : sans elle, ce qu'il reçoit n'a pas
  ce que l'autre lit, et le typage le refuse. Ce que R2 lit est donc l'union de ce que ses
  textes déclarent.
- `criteres` liste les numéros de Q1.2 réellement choisis, vides si Q1.2 ne s'est pas posée
  (Q1.1 prouve alors qu'elle ne s'applique pas). Jamais refaits depuis `fait_critere_tap`,
  qui les regroupe.
- `sejourReel` n'est pas une clé de l'éditeur : un texte de R2 le lit ici plutôt que de
  redécouper l'identifiant du lexique.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/consignes-du-modus.service.ts`

- Le catalogue écrit le modus en texte à balisage léger : `<br>` pour les lignes,
  `**N. Titre**` pour une étape, « • » pour une puce, `[motif_Administratif]` et `[badges]`
  pour ce que la trace complète. Le fichier lit ce balisage et n'y met aucun mot. Le gras et
  les liens du texte courant restent en place (`segments-du-texte.service.ts`).
- Sans motif administratif, la clause « au titre de … » est retirée sans rien écrire à la
  place. Sans badge, la puce des besoins particuliers n'apparaît pas. Le repère `[INTRO]` des
  modus d'accord préalable devient le titre de l'introduction, puis son sous-titre en
  paragraphes, une seule fois avant la première étape.
- Les motifs commencent par « un », et la fiche de l'éditeur élide : « au titre d'un
  transport ».
- Le repère `[INTRO]` prend le titre de l'introduction, et son sous-titre fait le complément.
- Le catalogue ferme parfois le gras après un saut de ligne (`**2. Comment être remboursé ?
  <br>**`) : le saut sort du gras.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/contexte-du-resultat.service.ts`

- Un code de contexte n'est posé que si la cible qui le justifie est prouvée, jamais par
  défaut. Le contexte retenu est celui dont les `codes` sont exactement les codes établis.
- Le code M ne se pose que pour un mineur reconnu dont l'ALD n'est pas à 100 % : la cible
  l'établit déjà.
- Le motif administratif du modus prend ses définitions dans `administrativeLexicon` quand
  l'issue en porte (TS1014-J02).
- Sans aucun code établi, aucune phrase ne s'applique.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/fondement-de-l-accord-prealable.service.ts`

- La raison suit la page « Éligibilité » : le contexte du soin, puis la convocation et la
  permission quand elles sont qualifiées, puis la justification de l'accord préalable,
  séparés par un espace. Un code n'est posé que si sa cible vaut « oui », rien n'est déduit.
  Sans justification pour les motifs établis, la phrase manque : rien n'est inventé.
- La raison assemble le contexte (vide sans aucun code), la convocation, la permission, puis
  la justification, avant le lexique ; les composantes vides disparaissent.
- Les motifs affichés sont ceux qui ont un texte : le contexte sans aucun code est vide, la
  raison ne le montre pas.
- Après « un transport » seul, un espace ; après une base détaillée, une virgule. Deux
  clauses se relient par « et ».
- Les textes de la convocation (K) et de la permission (P) ne comptent que quand les faits
  les qualifient. Une permission de mineur admissible est la seule qui compte.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/lexique-du-texte.service.ts`

- Les repères `{cadre_hospitalisation}` et `{lien_atmp}` se remplissent par leurs
  définitions, avec les autres termes de l'accord préalable
  (`autres-termes-du-lexique.service.ts`).
- Une précision que les réponses ne prouvent pas prend le repli du catalogue
  (`H-GENERIQUE`, `ATMP`) : rien n'est jamais deviné.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/motif.factory.ts`

- `MotifFactory.de` retire le texte : celui-ci garde ses repères, que seul le lexique remplit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/motif.types.ts`

- Un motif est une raison que R2 affiche, telle que le catalogue de l'éditeur l'écrit
  (`docs/knowledge/CONTEXT.md`, « Motif »). Le calcul qui choisit son texte choisit aussi
  son identifiant.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/precisions.factory.ts`

- Un séjour réel est une entrée ou une sortie d'établissement (Q2.1.g), ou « déjà
  hospitalisé » coché hors HAD. Ni l'admission en HAD à domicile ni un séjour en HAD n'en
  sont un (TS1014-B01).
- Une clé n'existe que si sa valeur est prouvée : jamais `undefined`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/precisions.types.ts`

- Les clés et valeurs sont celles de l'éditeur (README, « Précisions éditoriales utiles »).
  Une précision qu'aucune réponse ne prouve n'a pas de clé : le texte prend son repli
  générique, rien n'est deviné. Elles se lisent sur les questions validées.
- Chaque cas a ses précisions, et chacune ne se lit que sous les issues du cas qui la montre
  (Q2.3.3 ne dit la série qu'à la fiche négative).
- `NonProuve` vaut `undefined` : les réponses ne prouvent pas ce cas, la précision ne s'écrit
  pas.
- Dans un contexte de scénario, le `kind` est toujours prouvé ; les autres paramètres le sont
  quand une réponse les dit.
- `lineType`, `camspType`, `eventFinalityClarified` et `transportExclusionRule` n'ont aucune
  question qui les pose : elles restent absentes.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/raison-non-eligible.service.ts`

- La raison retenue est celle de `ISSUE_NON_ELIGIBLE` que la trace prouve : le catalogue
  donne à chaque raison une `condition` en mots, une `priority` et la cible `reason` dont
  elle explique le code. La plus haute `priority` gagne ; `AUCUN_GENERIQUE` ne sert que de
  repli ; une raison inactive n'est jamais prise.
- Une condition n'est vraie que si la trace la prouve : un fait ou une cible inconnus ne sont
  jamais « non ». Ils se lisent par `isOui()`/`isNon()`, une précision par `=== true`,
  `=== false` ou sa présence.
- Le code de raison des règles reste indéfini avec nos réponses : sa première branche lit
  `cible_care_status`, que trois faits sans question (`fait_exclusion_soin_prouvee`,
  `fait_prestation_non_couverte_declaree`, `fait_preuve_prestation_absente`) laissent
  indéfini. Ce n'est pas un « non ». Une non-éligibilité sans motif de transport
  (`cible_motif_transport` à « non ») vaut `AUCUN_MOTIF_TRANSPORT`, comme dans la trace de
  l'éditeur.
- « Aucun autre motif » n'est lu nulle part ici : `cible_reason_code` vaut
  `AUCUN_MOTIF_TRANSPORT` seulement quand les règles n'ont trouvé aucun motif.
- Le texte de la dialyse ne sert que sans séjour réel, sinon il dirait plus que le vrai.
- Une raison absente de la table des conditions (les inactives, dont
  `AUCUN_ALD_CADRE_NON_QUALIFIANT` depuis la v10.1.6 et `AUCUN_AUTRE_SOIN` depuis la v10.1.8)
  n'est jamais prise : « Autre motif » seul garde le texte générique.
- Jamais prouvées par nos réponses (arbitrages [ÉDITEUR]) : `AUCUN_SERIE_NON_QUALIFIANTE`,
  `AUCUN_AUTRE_DEPLACEMENT` et `TRANSPORT_EXCLU` — leurs conditions sont codées, mais ne
  deviennent jamais vraies.
- `AUCUN_ALD_SANS_LIEN` : Q1.3.b le prouve quand elle dit « sans lien direct ».
  `AUCUN_ALD_SANS_DEFICIENCE` : avec un lien direct en Q1.3.b, `fait_ald_liee` ne vaut
  « non » que si Q1.1 dit « seul ».
- `AUCUN_SERIE_NON_QUALIFIANTE` : seul Q2.3.3 « Oui » prouve des transports répétés, et il
  qualifie la série, si bien que les deux ne vont jamais ensemble.
  `AUCUN_AUTRE_DEPLACEMENT` : aucune question ne clarifie la finalité, donc
  `eventFinalityClarified` n'est jamais là.
- `TRANSPORT_EXCLU` : notre fait vaut toujours « non ».
- `SansVariante` vaut `undefined` : la trace ne prouve la situation d'aucune variante, le
  texte générique reste.
- La variante d'une raison est le nom de son texte au catalogue, quand la trace prouve sa
  situation. Une distance inconnue garde le texte générique, qui ne dit aucun seuil
  (TXT-SERIE-COURTE-001).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/sans-blancs-de-trop.service.ts`

- Les blancs en trop viennent d'une espace laissée par un terme vide du lexique, ou de sauts
  de ligne au milieu d'un « Pourquoi ». Ils ne disent rien : chaque suite de blancs vaut une
  espace, et le texte n'en garde ni devant ni derrière.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/scenarios-de-la-caisse.service.ts`

- La trace ne porte qu'une raison, `cible_reason_code`, celle du premier point. Les autres se
  relisent dans les cibles et les faits, aux conditions mêmes des règles : `cible_reason_code`
  les teste dans cet ordre, et `cible_point_cnam` regroupe les points propres à la caisse.
- Si aucun point ne se relit, le seul scénario qui porte la raison des règles ; sinon aucun,
  et la fiche n'a que son titre.
- Les scénarios suivent l'ordre de `cible_reason_code`. Les deux de
  `AUTRE_DROIT_NON_VERIFIABLE` se séparent comme `cible_couverture_inconnue_decisive`. Ceux de
  l'ALD et du mineur sont inactifs depuis la v10.1.6 (TS1016-07) : le questionnaire ne les
  ouvre plus, Q1.3.a n'ayant plus de réponse inconnue.
- `permissionInconnue` a trois branches : aucun des deux faits n'est établi, et l'un au moins
  reste inconnu.
- La raison d'un scénario est son seul code, ou sa raison s'il n'a pas de codes, comme celui
  de l'étranger (v10.2.1).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/scenarios-du-prescripteur.service.ts`

- L'établissement, la permission et la convocation se choisissent par leur contexte. La caisse
  se choisit par les points que les règles laissent ouverts
  (`scenarios-de-la-caisse.service.ts`).
- Un seul scénario pour l'établissement, la permission et la convocation. Aucun pour la caisse
  quand les règles ne laissent aucun point que le catalogue sait nommer : rien n'est alors
  deviné.
- Le scénario choisi est le plus précis dont tous les paramètres sont prouvés par le
  contexte ; à défaut, le repli. Un scénario inactif n'est jamais choisi.
- Le repli n'est pas un contexte : il se prend quand aucun autre ne tient.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/segments-du-texte.service.ts`

- Le catalogue porte sa mise en forme : le gras (`**…**`) et le lien (`[texte](https://…)`).
  Le fichier les lit sans HTML, en morceaux que React affiche un par un. Un lien n'est repris
  que s'il va en http ou https.
- Chaque morceau garde sa position dans le texte, qui lui sert de clé.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/texte-de-la-permission.service.ts`

- L'éditeur choisit ces textes sur Q2.8.5 (`permissionRepeated`) et sur l'ambulance. Les
  quatre phrases ne reprennent pas les motifs administratifs de la prescription médicale de
  transport (README de l'éditeur). Sans réponse à Q2.8.5, le catalogue ne dit pas quoi
  montrer : aucune phrase n'est choisie à sa place.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/variante-du-resultat.service.ts`

- Les libellés sont ceux de `titles` dans le catalogue. Chaque mode que les règles peuvent
  donner en a un : un test le vérifie pour toutes les valeurs de `cible_mode_id`. Un trajet
  en avion ou en bateau de ligne régulière prend le libellé de la ligne régulière, pas celui
  du mode.
- La portée du trajet se lit sous sa clé de `cardPrefixes` : « L » pour un trajet terrestre,
  « M-TERRE » pour une ligne régulière avec partie terrestre (Q2.3.2.terrestre), « M-COMMUN »
  pour la ligne régulière sans partie terrestre établie.
- `SansMode` vaut `undefined` : les règles n'ont pas donné de mode.
- Q2.3.2 dit la ligne régulière, Q2.3.2.terrestre sa partie terrestre (v10.2.1). Une réponse
  absente n'est jamais un « non », mais seul « Oui » établit la partie terrestre (R03). « U »,
  une ligne régulière que les réponses ne disent pas, n'arrive pas : Q2.3.2 est une case
  seule, validée avec la distance, avant toute issue à fiche positive.
- Le libellé de la fiche est celui de la ligne régulière si le trajet en a une, celui du mode
  sinon ; absent si les règles n'ont pas de mode. Le libellé du mode sans la ligne régulière
  sert à la partie terrestre d'un trajet mixte.
- Le rang du titre du prescripteur : 0 pour un déplacement par ses propres moyens, 1 pour un
  transport sanitaire. Un trajet en ligne régulière prend le 0 : rien n'établit qu'une partie
  en soit sanitaire (§4.3 du contrat).
- Le partage : « incompatible » est coché, « possible » est validé sans cette case, et une
  réponse absente ne dit rien.
- Le titre et le modus d'un trajet en ligne régulière sont ceux que l'avion et le bateau
  partagent : aucune réponse ne dit lequel des deux.
- Seul « non partagé » est prouvé par une case cochée ; le reste prend le libellé du partage
  possible, car titre et modus sont les mêmes dans les deux cas.
- Le fauteuil et la corpulence ne se prouvent que par les cibles, jamais par défaut.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/r3.service.ts`

- R3 est le second résultat : ce que dit le document que la préconisation complète (son
  choix, son titre, le libellé du bouton qui y mène depuis R2, et son texte). Le rendu, à
  l'écran et dans le PDF, est dans `front/models/eligibilite/r3/`.
- Le document dépend de `cible_support_id` : S3138g → PMT (Cerfa 11574*07) ; S3139h → DAP
  (Cerfa 11575*08), pour les deux DAP et l'étranger ; S3141 → prescription de permission de
  sortie ; AUCUN → aucun document, R2 est le dernier écran.
- Les gabarits sont ceux de `formulaires/` de la v10.1.3, à l'octet près
  (`PROVENANCE_FORMULAIRES.json`).
- Le titre et le bouton sont recopiés de `CONTRAT_RENDU_DOCUMENTAIRE.json` (v10.1.4,
  point 32) : « Prescription préremplie prête à imprimer » / « Compléter la prescription »
  pour PMT et S3141 ; les deux libellés de DAP pour les DAP ; les libellés de la demande
  d'examen pour l'étranger ; rien pour les issues sans document.
- La DAP et l'étranger partagent le gabarit S3139h : le titre se lit sur l'issue, pas sur le
  support. Sans issue, les règles n'ont pas conclu : rien à compléter.
- Tant que le document n'est pas prêt, le titre perd « prête à imprimer ». Ce titre d'attente
  n'est pas au contrat.
- Le texte de R3 ne lit rien des réponses : le document les porte.
- La précision de l'urgence s'écrit telle que saisie : Q3.5 a un compteur, mesuré sur le
  document (T06, R04).
- Ce que lisent les cases d'un cerfa ne compte que pour son support.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3138g.ts`

- La PMT est la prescription médicale de transport (S3138g, Cerfa 11574*07). Où chaque
  entrée s'écrit dans le gabarit est dans `front/models/eligibilite/r3/s3138g/`.
- Elle assemble les rubriques partagées (`rubriques/`) et porte la seule qui lui est propre,
  la pension militaire. La précision de l'urgence est un dessin de son cerfa : le gabarit
  n'a pas de champ pour elle.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3138g.types.ts`

- Les soins de pension militaire valent Oui s'ils sont établis, Non s'ils sont écartés en
  Q2.2.1, et rien sinon.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3139h.ts`

- La DAP est la demande d'accord préalable (S3139h, Cerfa 11575*08), qui sert aussi à la
  demande d'examen d'un transport à l'étranger. Où chaque entrée s'écrit dans le gabarit est
  dans `front/models/eligibilite/r3/s3139h/`.
- Elle reprend les rubriques de la PMT (`rubriques/`), sauf ses motifs : la DAP a les siens,
  et la situation d'un transport par avion ou bateau.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3141.ts`

- Le S3141 est la prescription de transport d'une permission de sortie, pour un patient de
  moins de 20 ans (Cerfa 3141). Où chaque entrée s'écrit dans le gabarit est dans
  `front/models/eligibilite/r3/s3141/`.
- Il assemble les rubriques partagées (`rubriques/`) et porte la seule qui lui est propre, la
  permission. Il n'a aucune rubrique médicale (COR-10).
- La case de l'accident causé par un tiers suit le libellé imprimé, pas l'état d'export du
  gabarit.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/s3141.types.ts`

- La permission porte depuis quand le patient est hospitalisé (Q2.8.1) et, pour plusieurs
  permissions, leur nombre mensuel de trajets (Q3.1.3) et la fin de leur période (Q2.8.6).
  Une seule permission laisse ces deux-là vides : ce n'est pas une fréquence.
- Les dates se saisissent et s'écrivent `AAAA-MM-JJ`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/accident.rubrique.ts`

- L'accident causé par un tiers et sa date sont recueillis en Q1.3
  (DOC-Q13-TIERS-20261104). Non : la case s'est proposée sur la page validée, et reste
  décochée. Sans Q1.3 validée, ni Oui ni Non ne se coche. Sa date s'écrit `AAAA-MM-JJ`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/avion-ou-bateau.rubrique.ts`

- La rubrique ① de la DAP porte la personne accompagnante, puis ce à quoi le transport est
  lié. Elle ne se remplit que si l'avion ou le bateau est un motif de la DAP.
- Seule exception, « ALD non exonérante » : le mineur reconnu en soins prolongés la coche
  même sans avion ni bateau, sans que la DAP le coche pour autant. La personne accompagnante
  est celle de P1 sur ce trajet : les règles n'ont pas de cible propre au trajet aérien.
- La date de l'AT/MP s'écrit `AAAA-MM-JJ`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/beneficiaire.rubrique.ts`

- L'adresse du bénéficiaire est celle du domicile, quand le départ ou l'arrivée en est un
  (DOC-DOMICILE-ADRESSE-20261104). C'est l'adresse saisie en Q3.2 ou Q3.3, jamais celle d'un
  assuré ni d'un établissement. Sans domicile au trajet, la cellule reste vide : un trajet ne
  va pas du domicile au domicile.
- `SansDomicile` vaut `undefined` : le trajet ne passe pas par le domicile, ou son adresse
  manque.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/centre-de-reference.rubrique.ts`

- Le transport vers un autre centre de référence des maladies rares ne s'écrit que sur le
  volet médical : la PMT page 3, la DAP page 2. La case suit la destination réelle (Q3.4.a) ;
  Non la laisse vide. Elle lit la question telle quelle : Q3.4.a vient après le verrou, et
  les cibles y sont figées.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/exoneration.rubrique.ts`

- La case Oui / Non des cas particuliers d'exonération du ticket modérateur (Q3.7) vaut Oui
  pour un cas coché, Non pour « Aucun autre cas ». Sans Q3.7, posée seulement pour une
  hospitalisation, les deux restent vides.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/liens.rubrique.ts`

- Les liens du transport sont l'ALD exonérante et l'AT/MP. La date de l'AT/MP vient de
  Q3.6.1, qui ne se pose que si P2 a établi le lien, et s'écrit `AAAA-MM-JJ`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/lieux-du-cerfa.service.ts`

- Sans catégorie, aucune rubrique ne reçoit le lieu.
- Le code postal et la commune vont ensemble, comme sur une enveloppe.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/mode.rubrique.ts`

- Le mode et ses critères sont ceux que les règles établissent depuis P1. Une cible indéfinie
  ou sans objet laisse sa case vide : le transport partagé ne se coche que sur une preuve
  (COR-06).

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/motifs-de-la-dap.rubrique.ts`

- La rubrique ① de la DAP porte chaque fondement établi par les règles, plusieurs ensemble
  s'ils le sont. Le transport à l'étranger à examiner n'en établit aucun : sa demande
  d'examen s'écrit dans le texte médical. L'Engagement maternité suit sa cible, qui reste
  vide en pratique.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/motifs.rubrique.ts`

- La rubrique ① de la PMT porte l'entrée ou la sortie d'hospitalisation, ou la séance
  qualifiée, l'ALD et l'AT/MP.
- L'hospitalisation suit la cible des règles : la dialyse en centre seule ne la donne pas, un
  HTNM non plus. « ALD non exonérante » ne vaut que pour le mineur reconnu en soins prolongés,
  sans ALD à 100 % établie. L'ALD exonérante et l'AT/MP sont les liens du transport, sous les
  noms de la PMT. La date de l'AT/MP s'écrit `AAAA-MM-JJ`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/nombre.rubrique.ts`

- Le nombre prescrit (Q3.1.1), sur la PMT et la DAP, est celui des trajets du sens choisi.
  Trois allers-retours valent 3, avec la case aller-retour cochée, et non 6
  (`CONTRAT_Q31_QUANTITES.json`). Il ne compte que ceux de ce document : deux documents
  peuvent former une série.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/precision-de-l-urgence.rubrique.ts`

- La précision « autres » de la PMT et de la DAP (Q3.5) ne s'écrit que si l'urgence attestée
  hors Centre 15 est retenue (`urgence.rubrique.ts`).
- La précision est un texte strict (T06, R04) : elle s'écrit telle que saisie, retours à la
  ligne compris. Un retour à la ligne ne s'imprime pas, il se corrige. Son dessin est
  l'affaire de l'écran.
- `SansPrecision` vaut `undefined` : rien n'est saisi, ou l'urgence n'est pas « autres ».

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/prescription.rubrique.ts`

- La date de prescription est le jour de Paris où P3 a été validée
  (`cible_date_completion`). Elle se fige pour les téléchargements de ce résultat, et ne
  remplace aucune date de soins, d'accident ou de permission. Elle s'écrit `AAAA-MM-JJ`.
- Le jour de la complétion se lit toujours : `today()` ne le laisse illisible qu'avec une
  horloge déréglée, et la cellule reste alors vide.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/rubrique.types.ts`

- Une rubrique porte des cellules que plusieurs cerfa partagent, et le calcul de chacune ;
  elle ne connaît aucun gabarit. Chaque cerfa prend les rubriques qu'il a, en tout ou en
  partie, et dit dans quel champ va chaque cellule : un cerfa qui change ou disparaît ne
  touche ni les rubriques ni les autres.
- Une cellule porte le nom que lui donne l'éditeur (`mapping_documents.json`). Une case vaut
  `true` cochée. Une valeur inconnue vaut `undefined` et laisse sa cellule vide : elle ne
  coche jamais « Non ».
- Une cellule est une valeur du modèle (`given`), lue sur les questions validées : une
  réponse restée d'une question qui ne se pose plus, après un retour en arrière, ne s'écrit
  pas. Son jour est celui de la complétion.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/texte-medical.rubrique.ts`

- Le texte médical de la PMT (page 3) et de la DAP (page 2) porte les segments que le
  parcours établit, dans l'ordre de `COMPLETION_DOCUMENTS.md`, joints par « ; »
  (`CONTRAT_ELEMENTS_MEDICAUX.json`). Rien n'y vient de l'autonomie, des critères de Q1.2,
  du mode, de l'accompagnement ni de son équipement : les cases du mode le disent
  (DOC-COMMENTAIRES-MEDICAUX-20261104). Ni de l'AT/MP, ni de l'ALD, ni du transport à
  l'étranger : les deux premières ont leurs cases, le dernier sa consigne
  (DOC-CELLULE-MEDICALE-20261116 § 6).
- Un segment reprend le libellé d'une réponse, ou le texte du contrat. Il perd la définition
  de ses sigles et son point final, et sa majuscule s'il ne commence pas le texte. La mention
  du mineur reste littérale, et le point final va à la fin du tout.
- Quand ni Q2.1 ni Q1.3 ne disent le soin, la nature saisie en Q3.4 ouvre le texte, telle
  quelle. Aucune autre précision libre ne s'y ajoute : la cellule est un seul texte, que le
  prescripteur relit en fin de P3, pour le préciser ou le raccourcir.
- `AucunSegment` vaut `undefined` : rien n'est établi, ou rien n'est saisi.
- La maternité de l'Engagement maternité, son niveau et l'hébergement du dispositif s'il
  n'est pas un lieu du trajet viennent de Q3.8 ; le lieu du trajet s'écrit déjà dans sa
  rubrique.
- La saisie du prescripteur remplace la variable du contrat sans prendre la forme des
  segments.
- L'autre motif ne dit aucun soin (QST-Q21-AUTRE-MOTIF).
- Chaque segment du contrat s'écrit sur la cible ou le fait qui porte sa condition. Ce que
  Q3.8 recueille suit le motif de l'Engagement maternité, avant le HTNM. L'examen se coche
  en Q2.2.1, l'hébergement du dispositif se dit en Q2.14.
- Un seul préfixe introduit les finalités établies, l'examen puis l'hébergement (15 § 1,
  arbitrage du 23 novembre 2026).
- Le niveau s'écrit tel que le contrat le donne, après « type ».
- Le sigle et sa définition s'écrivent dans deux ordres : le contrat met le sigle d'abord
  (« ALD (Affection Longue Durée) »), les libellés le mettent après (« Affection Longue
  Durée (ALD) »). Une définition est une suite de mots à majuscule, que peuvent lier « à »,
  « de », « d' »…
- Un sigle et la mention du mineur restent littéraux : le contrat les veut tels quels.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/trajet.rubrique.ts`

- Chaque lieu se reporte dans la rubrique du cerfa de sa catégorie
  (`CONTRAT_LIEUX_CERFA.json`, `projectPlace`). Le domicile est une case. La structure de
  soins et l'autre lieu sont des zones : le lieu s'y écrit en un seul texte, et la zone de
  l'autre catégorie reste vide. Une structure dit l'USLD, son nom puis son service ; un autre
  lieu, sa nature puis son nom. L'adresse suit.
- L'aller-retour ne se coche que si le retour est le même trajet, adresses inversées.
  Plusieurs permissions du S3141 en sont chacune un.
- `ZoneVide` vaut `undefined` : le lieu ne s'y reporte pas, ou on n'en sait rien.
- Le lieu en un seul texte comprend l'adresse, et le pays à l'étranger ; les parties vides ou
  répétées ne s'écrivent pas.
- Un autre lieu écrit sa nature dans cet ordre : le HTNM, puis la précision saisie, puis celle
  que P2 prouve ; et son nom.

## `apps/simulateur-eligibilite/core/models/eligibilite/r3/rubriques/urgence.rubrique.ts`

- Sur la PMT et la DAP, l'appel au SAMU-Centre 15 ne se coche que s'il est établi, jamais
  pour une urgence seulement attestée. « Autres » se coche pour l'urgence attestée hors de cet
  appel, avec sa précision (Q3.5, `precision-de-l-urgence.rubrique.ts`) : c'est la condition
  même qui pose Q3.5, pour qu'une précision demandée s'écrive.

## `apps/simulateur-eligibilite/core/models/eligibilite/seeds-catalogue.ts`

- Le catalogue des seeds porte les situations de référence du simulateur ; les tests le
  rejouent et l'écran des seeds l'affiche. Il couvre une seed par issue de R2, deux pour la
  DAP en avion ou bateau de ligne régulière, l'Engagement maternité (jusqu'à Q3.8), le mineur
  en soins prolongés (ALD non exonérante), l'orientation d'un retour pénitentiaire (sans
  issue), une par cadre du séjour en cours (TS1014-B01), un conflit de lieux certain avant
  R2, la finalité de soins d'un autre motif à plus de 150 km (Oui puis Non, TS1018-01), et la
  recette du 19 novembre 2026 (permission d'un adulte dont l'établissement ne confirme pas la
  facturation).
- Elles suivent les dix traces de l'oracle de la v10.1.0 : patient accompagné d'un
  professionnel (Q1.1), critères 1 et 5 pour les quatre premières et l'étranger, 1 pour les
  autres ; les cibles attendues sont celles des règles.
- Une seule trace ne se rejoue pas telle quelle : l'oracle donne à la caisse une ALD dont la
  base juridique est inconnue, et nos questions ne la posent pas
  (`oracle-par-reponses.test.ts`). La seed de la caisse prend un transfert demandé par le
  Centre 15, autre raison d'envoyer le patient à la caisse.
- Une séance d'hémodialyse en centre motive le transport et P1 prouve le motif : Q2.1 ne se
  pose pas.
- La DAP en ligne régulière n'a pas de partie terrestre : le trajet n'est que la ligne
  régulière.
- Une permission ne se dit qu'en Q2.2.1.a, pendant un séjour en établissement : Q2.1 n'y a
  que l'autre motif.
- Un autre motif à plus de 150 km sans série ne prouve aucun soin : la finalité se demande
  (TS1018-01).
- Une seed est sans objet depuis la v10.2.3 : la convocation, jamais évoquée, suspend la
  décision (`cible_convocation_a_preciser`).

## `apps/simulateur-eligibilite/core/models/fake/besoin.ts`

- L'avis suit la commande : sous le premier résultat pour un thé, sous le second pour un
  café. Sans boisson, rien ne se complète : il suit le premier résultat.

## `apps/simulateur-eligibilite/core/models/fake/cibles/cibles-de-la-commande.service.ts`

- La commande se calcule en une phrase (`commande.service.ts`), et la mise en garde est
  décidée par le moteur de décision qu'on lui donne. Ce modèle de démonstration ne décide
  rien du transport.
- La commande se calcule en code mais se lit comme toute cible.

## `apps/simulateur-eligibilite/core/models/fake/cibles/evaluation.ts`

- Le moteur ne reçoit pas un fait absent : avec du lait et un citron à décider au service, la
  mise en garde reste indéfinie. Sans lait, elle est décidée, citron connu ou non.

## `apps/simulateur-eligibilite/core/models/fake/cibles/noms.types.ts`

- `lait_tourne` est inconnue tant qu'on ne sait pas s'il y aura du citron. Ce n'est pas un
  « non ».

## `apps/simulateur-eligibilite/core/models/fake/faits/boisson.fait.ts`

- `null` dit qu'aucune boisson n'est commandée.

## `apps/simulateur-eligibilite/core/models/fake/faits/citron.fait.ts`

- « Peut-être du citron » laisse le fait inconnu, à décider au service ; pour le reste, il
  suit le lait.

## `apps/simulateur-eligibilite/core/models/fake/faits/communs.ts`

- Un fait ne lit pas de cible : `given` ne vient donc pas de `questions/question.ts`.

## `apps/simulateur-eligibilite/core/models/fake/faits/index.ts`

- Le catalogue est annoté `FaitCatalogue<Faits>` : les questions lisent ce catalogue et ses
  faits lisent leurs réponses, si bien qu'un type inféré tournerait en rond.

## `apps/simulateur-eligibilite/core/models/fake/faits/lait.fait.ts`

- Coché, le lait est demandé ; proposé sans être coché, il est refusé. Une réponse possible
  qui ne s'est pas proposée n'a pas été refusée : elle ne vaut « non » que si la boisson
  l'exclut.

## `apps/simulateur-eligibilite/core/models/fake/faits/noms.constants.ts`

- `boisson` vaut `null` quand rien n'est commandé.
- `citron` vaut « non » avec un café, où il ne se sert pas, et reste absent quand on ne le
  saura qu'au service.
- Les faits se lisent dans l'ordre de la liste.

## `apps/simulateur-eligibilite/core/models/fake/jour.service.ts`

- `dansNJours` écrit une date comme la réponse d'une question de date (`2026-10-12`), à
  l'heure locale.

## `apps/simulateur-eligibilite/core/models/fake/questions/p1/partie-1.constants.ts`

- La commande reste modifiable tant que le résultat n'est pas verrouillé.

## `apps/simulateur-eligibilite/core/models/fake/questions/p1/questions/mignardise.question.ts`

- La mignardise est déclarée sur deux pages sous une seule réponse : avec un café, elle se
  pose avec les accompagnements ; avec un thé au lait, au service. Sa place suivante ne la
  pose pas si elle s'est déjà posée.

## `apps/simulateur-eligibilite/core/models/fake/questions/p1/questions/service.question.ts`

- Le service est la question de démonstration qui porte un rappel, une aide dépliable, des
  réponses possibles incompatibles, une alerte qui mène à une réponse d'avant, une question
  sous la réponse possible qui l'ouvre, et une que deux réponses possibles ouvrent.
- Un café ne se sert pas glacé : la boisson, deux pages plus haut, est à revoir.

## `apps/simulateur-eligibilite/core/models/fake/questions/p2/partie-2.constants.ts`

- Le complément vient après le verrou : il complète, il ne décide plus.

## `apps/simulateur-eligibilite/core/models/fake/questions/p2/questions/expedition.question.ts`

- L'expédition est une seconde adresse, refusée quand elle répète la première.
  L'incohérence se déclare sur la plus tardive des deux questions.
- Deux adresses sont les mêmes quand leur voie, leur code postal et leur commune le sont,
  sans égard aux accents ni à la casse.

## `apps/simulateur-eligibilite/core/models/fake/questions/p2/questions/fin.question.ts`

- La fin porte deux règles sur la seconde réponse de la page, qui lit le début saisi juste
  avant. Une incohérence se déclare sur la plus tardive des deux questions : le moteur lui
  cache les pages suivantes.
- `2026-10-18T09:00` s'écrit à l'heure locale : on le lit de même.

## `apps/simulateur-eligibilite/core/models/fake/questions/question.ts`

- Une question lit celles d'avant par leur objet. Le type `Questions` se tire des parties
  (`reponses.ts`) : le lire ici tournerait en rond.

## `apps/simulateur-eligibilite/core/models/fake/r2/r2.service.ts`

- R2 dit ce que dit la commande. Il lit la commande, son lait et les façons de servir ; son
  rendu est dans `front/models/fake/`.

## `apps/simulateur-eligibilite/core/models/fake/r3/bon-de-commande.ts`

- Le bon de commande traduit la commande en DTO (`bon-de-commande.types.ts`). Où chaque
  entrée va dans le gabarit est dans `front/models/fake/bon-de-commande.ts`. Les instructions
  sont suivies de la remarque.
- `Incomplet` vaut `undefined` : les trois réponses ne sont pas toutes données.
- Un jour `AAAA-MM-JJ` s'écrit à la française : « 14/10/2026 ».

## `apps/simulateur-eligibilite/core/models/fake/r3/bon-de-commande.types.ts`

- Le DTO parle en mots clairs (`avec_lait`).

## `apps/simulateur-eligibilite/core/models/fake/r3/r3.service.ts`

- R3 dit ce que dit la commande complétée. Sans boisson, il n'y a rien à compléter : R2 est
  le dernier écran. Son rendu et son bon de commande sont dans `front/models/fake/`.

## `apps/simulateur-eligibilite/core/models/fake/seeds-catalogue.ts`

- Chaque seed ouvre le questionnaire sur une page à montrer, ou sur un résultat ; l'écran des
  seeds l'affiche, et le test de conformité la rejoue.
- Une seed passe tout le complément et garde le jour dans ses bornes : demain, quel que soit
  le jour où elle est rejouée.
- Sans lait, la mise en garde est décidée, citron connu ou non.
