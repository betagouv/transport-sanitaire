# Simulateur d'éligibilité : domaine

Glossaire des termes propres à ce contexte : le parcours de simulation d'éligibilité
au transport sanitaire, et son écran de rattachement.

Chaque terme dit ce que l'éditeur du modèle emploie pour la même notion
(« Chez l'éditeur »). Le vocabulaire du dépôt est dans
[`../../../../docs/knowledge/CONTEXT.md`](../../../../docs/knowledge/CONTEXT.md).

## Language

### Le simulateur et ses modèles

**Socle**:
Ce qui ne dépend d'aucun modèle : le rattachement, les moteurs, le parcours,
l'analytics, les seeds, les outils PDF, les developer tools.
_Chez l'éditeur_: aucun mot. Le socle est de nous.

**Modèle**:
Tout ce qui change avec un livrable de l'éditeur : ses questions, ses faits, ses
règles, ses cibles, ses deux résultats et ses cerfa. Le simulateur en ouvre un
_Chez l'éditeur_: **faux ami**. Le « modèle » (« modèle exécutable », « modèle
Publicode ») y est le seul fichier publicodes, que nous appelons les règles.

**Modèle de l'éditeur**:
Le modèle d'éligibilité, tiré du livrable de l'éditeur. C'est lui qui s'ouvre au
démarrage.

**Modèle de démonstration**:
Un modèle écrit par nous, où chaque capacité du socle a sa page, pour la voir à
l'écran sans dépendre de l'éditeur.
_Avoid_: factice, réservé au petit modèle figé sur lequel les tests éprouvent le
socle.

**Règles**:
Le fichier publicodes du modèle, tel que l'éditeur le livre.
_Chez l'éditeur_: « YAML métier », « fichier exécutable ».

**Livrable**:
Ce que l'éditeur dépose pour une version du modèle : les règles, les contrats,
les gabarits, l'oracle.
_Chez l'éditeur_: « package », « livraison ».

**Nomenclatures**:
Les corpus officiels des actes et des produits : CCAM, NGAP, NABM, LPP.
_Chez l'éditeur_: « référentiels ».
_Avoid_: référentiel, réservé au rattachement.

**Référentiel**:
La liste des établissements et des services que propose le rattachement.
_Chez l'éditeur_: **faux ami**. Ses « référentiels » sont nos nomenclatures.

**Prescripteur**:
Le professionnel devant l'écran : il répond aux questions, lit les résultats et
prescrit le transport.
_Chez l'éditeur_: « prescripteur », et « praticien » pour celui qui lit
le premier résultat.
_Avoid_: praticien, utilisateur.

### Le rattachement

**Rattachement**:
L'établissement et le service que déclare un prescripteur avant d'accéder au
simulateur, sans aucune information sur qui il est. C'est une affiliation
organisationnelle déclarative, pas une identité.
_Chez l'éditeur_: aucun mot. Le rattachement n'est pas son « contexte fiable »
_Avoid_: Identification, identité. Ces mots sont réservés à une éventuelle
authentification individuelle future (ProConnect, AgentConnect), non implémentée.
Les employer pour le rattachement laisserait croire qu'une personne est identifiée.

**Quarantaine**:
Ce que la collecte garde à part : un événement dont l'établissement n'est pas au
référentiel, ou dont le service n'est pas sous son établissement (ANA22-01). Il
ne compte pas parmi les événements valides.
_Avoid_: collision, réservé à deux contenus sous le même `event_id`.

**Établissement**:
Celui que le prescripteur déclare au rattachement.
_Chez l'éditeur_: **faux ami**. Notre établissement y est la « structure »
(du prescripteur). Son « établissement » est un lieu du trajet.

**Diffusion**:
La première diffusion effective du simulateur auprès d'au moins un service
prescripteur d'un établissement, confirmée par l'équipe déploiement. Sa date est
saisie à la main au référentiel. Un premier test, une saisie libre ou une première
simulation ne la datent pas.
_Avoid_: déploiement, pour une date que personne n'a confirmée.

**Parent technique**:
L'établissement du référentiel qui porte les trois structures sans établissement :
« Libéral », « Assurance Maladie » et « Autre ». Il ne s'affiche pas à l'écran, et
son activité reste hors des indicateurs qui portent sur les établissements
déployés. C'est le fourre-tout des structures, `Id2 = 11`.

**Lieu de soins**:
Un lieu du trajet où le patient reçoit ses soins.
_Chez l'éditeur_: « lieu du soin », l'un des rôles d'un lieu, et
« établissement ».
_Avoid_: établissement, réservé au rattachement.

**Sens**:
L'aller, le retour, ou l'aller et le retour, que le document prescrit.
_Chez l'éditeur_: « sens », le même mot ; « segment » pour une portion de trajet.
_Avoid_: segment, réservé au texte médical.

### Le questionnaire

**Questionnaire**:
L'ensemble des questions d'un modèle, rangées en parties et en pages.
_Chez l'éditeur_: « parcours », ou « catalogue des pages et des questions ».
Son « questionnaire » est celui de satisfaction.

**Parcours**:
Le chemin d'un prescripteur dans le questionnaire, page après page, jusqu'aux
résultats.
_Chez l'éditeur_: « parcours », qui désigne aussi le questionnaire.

**Partie**:
Un grand temps du questionnaire, de P0 à P3. Le stepper compte les parties, pas
les pages.
_Chez l'éditeur_: « Partie 0 » à « Partie 3 », le même mot.

**Page**:
Un écran de questions, à l'intérieur d'une partie : P1/1, P2/trajet.
_Chez l'éditeur_: **faux ami**. « Page » y a trois sens : la « page physique »
(notre page), la « page de résultat » et la page d'un PDF.
_Avoid_: page pour une partie ou pour un résultat.

**Question**:
Ce qu'on demande au prescripteur, sous l'identifiant que lui donne l'éditeur :
Q1.1, Q2.3.4.
_Chez l'éditeur_: « question », le même mot.

**Réponse**:
Ce que le prescripteur donne à une question. Elle ne compte qu'une fois sa page
validée.
_Chez l'éditeur_: « réponse », le même mot.

**Reconnaissance des soins prolongés du mineur**:
L'avis du service médical de l'Assurance Maladie qui reconnaît qu'un enfant a
besoin de soins continus pendant plus de six mois. Distinct de la situation de
l'enfant que déclare la case 8 de Q1.3 : la case dit le besoin de soins lié au
déplacement, la reconnaissance est une preuve séparée, posée en Q2.2.4 quand
elle reste décisive.
_Chez l'éditeur_: « reconnaissance par le service médical ».

**Brouillon**:
Ce qui est saisi sur une page avant « Suivant ». Une saisie ne compte qu'une
fois la page validée.
_Chez l'éditeur_: « brouillon courant ».

**Verrou**:
Le geste « Compléter », qui fige P1, P2 et leur préconisation avant le
complément.
_Chez l'éditeur_: « verrou », « verrou R2→P3 ». Son « jeton de verrou », côté
serveur, n'a pas d'équivalent chez nous.

**Rappel**:
Un fait déjà connu, redit en bref avant la question qu'il éclaire. Il ne se
modifie pas là : on le corrige en revenant à la page où il a été répondu.
_Chez l'éditeur_: « rappel », « rappel contextuel » (le traitement R).
_Avoid_: réponse déduite. « Déduit » se dit d'une réponse qu'on ne demande plus,
tirée d'une autre.

**Complément**:
La partie d'après le verrou, P3, qui recueille ce que le cerfa demande en plus.
_Chez l'éditeur_: **faux ami**. P3 y est la « complétion » (« compléter la
prescription »). Son « complément » est celui d'une adresse.

**Simulation**:
Un passage complet dans le simulateur, fait en une fois, sur le modèle chargé à
l'ouverture. Elle ne se partage pas. Après un rechargement de la page, elle ne se
reprend pas : une nouvelle simulation s'ouvre. « Faire une nouvelle simulation »
la ferme au journal des parcours. Ce qu'elle garde, et ce qui survit à un
rechargement : voir
[`domain/perimetre-d-une-simulation.md`](domain/perimetre-d-une-simulation.md).
_Chez l'éditeur_: « simulation ». Sa « révision » n'a pas d'équivalent chez nous.

**Identité du bénéficiaire**:
Le nom de naissance, le prénom et le nom d'usage éventuel de la personne
transportée, saisis en fin de complément sur les supports qui préparent un cerfa.
Ce n'est pas une réponse du questionnaire : elle reste dans la mémoire de
l'onglet, ne part ni au serveur, ni au journal, ni à la mesure d'audience, et
s'efface à une nouvelle simulation.
_Avoid_: identité de l'assuré, réservé au cadre distinct du cerfa.

**Clôture**:
La fin d'une simulation, datée au journal. « Faire une nouvelle simulation » en
envoie une, de motif `new_simulation`, avec `lifecycle_version`, la version du
contrat de cycle émise. Une clôture d'inactivité ne s'envoie pas : elle se calcule
à la lecture du journal.
_Chez l'éditeur_: « clôture », « clôture qualifiée ».

**Inactivité**:
Trente minutes sans geste du prescripteur. La règle `R12/2` du lecteur du
dashboard fait lire une clôture, datée de la dernière activité plus trente
minutes : à vingt-neuf minutes, la simulation est encore en cours. L'app n'envoie
aucun événement d'inactivité. Le seuil et l'identifiant de la règle sont décrits
dans le
[`README du dashboard`](../../../dashboard/README.md#journal-filtres-et-recette).
_Chez l'éditeur_: « clôture provisoire après 30 minutes » (règle R12).

**Reprise**:
Le geste réel du prescripteur qui annule une clôture d'inactivité. L'app n'envoie
pas d'événement de reprise : le geste qui suit la clôture la dit, et le clic sur
« Précédent » en est un. Le lecteur du dashboard, à la règle `R12/2`, garde la
clôture annulée dans son historique et date la reprise : voir le
[`README du dashboard`](../../../dashboard/README.md#journal-filtres-et-recette).
_Chez l'éditeur_: « reprise », « simulation reprise ».

**Lecture**:
Ce qu'on tire des réponses, des faits ou des cibles :
`given.question(Q2_1).answer()`. Elle dit ce qu'elle lit (`reads`) et ne vaut
quelque chose qu'une fois lue dans un contexte (`in(context)`). Une condition
est une lecture qui vaut oui ou non ; un texte du résultat, une lecture qui vaut
une phrase.
_Chez l'éditeur_: aucun mot.

**Contexte**:
Ce qu'une lecture voit, selon l'endroit. Une question voit les questions posées
avant elle. Un fait et un résultat voient les questions validées ; le résultat
voit aussi les faits, les cibles et le jour.
_Chez l'éditeur_: **faux ami**. Son « contexte » est un motif de fiche positive,
et son « contexte fiable » ce que le livrable tient pour sûr.

**Condition**:
Une lecture qui vaut oui ou non, sur les réponses, les faits ou les cibles :
`given.question(Q2_1).answer().is("8_HOSPITALISATION")`. Elle se compose par
`and`, `or` et `not`, et dit ce qu'elle lit (`reads`) sans se calculer (ARCH-008).
_Chez l'éditeur_: « condition », le même mot.

**Garde**:
La condition qui dit si une question se pose (`appliesWhen`, `mattersWhile`) ou
si une réponse possible se propose (`offeredWhen`). Elle ne lit que les
questions posées avant elle.
_Chez l'éditeur_: « condition d'affichage ».

**Séance établie**:
Une séance de chimiothérapie ou de radiothérapie cochée en Q1.3, ou une dialyse
dont Q1.3.a confirme qu'il s'agit d'une hémodialyse.
_Chez l'éditeur_: « séance établie ».

**Motif complémentaire**:
Un autre motif que le prescripteur peut déclarer en plus du motif déjà établi
pour le trajet, par l'action « Signaler un autre motif pour ce trajet ».
L'examen prénatal obligatoire du 8ᵉ ou du 9ᵉ mois en est un.
_Chez l'éditeur_: « autre motif ».

### La décision

La chaîne : Questions → Faits → Cibles → Résultats.

**Fait**:
Ce que les réponses validées établissent, sous le nom que lui donne l'éditeur
(`fait_*`), avec sa provenance. Il vaut oui, non, ou reste inconnu. Un
fait inconnu ne vaut jamais « non ».
_Chez l'éditeur_: « fait », le même mot.

**Fait à valeurs**:
Un fait qui vaut une chaîne parmi un domaine fermé de valeurs comparées dans les
règles, plutôt qu'oui ou non. Dans le graphe de décision, il a une branche par
valeur de son domaine, puis « rien ».
_Chez l'éditeur_: aucun mot.

**Absence d'effet prouvée**:
Un fait que le socle calcule d'après le graphe : oui quand toutes les valeurs
encore possibles d'un fait à valeurs mènent à la même décision ; à défaut, omis,
jamais « non ».
_Chez l'éditeur_: `fait_htnm_couple_sans_effet_prouve`, sans mot pour le principe.

**Couple de lieux**:
Les deux extrémités d'un trajet lié à un HTNM hors Engagement maternité :
domicile ↔ HTNM, HTNM ↔ lieu de soins, ou un autre trajet. Il n'est pas orienté :
le sens se recueille en P3 quand il manque.
_Chez l'éditeur_: « couple de lieux », le même mot.

**Provenance**:
Ce qui établit un fait : la réponse qui le donne, ou la raison qui le rend sans
objet.
_Chez l'éditeur_: « provenance ».

**Cible**:
Une valeur que les règles calculent à partir des faits, sous le nom que lui
donne l'éditeur (`cible_*`). Elle peut rester inconnue, ou être sans
objet.
_Chez l'éditeur_: « cible », le même mot.
_Avoid_: sortie, output, target.

**Cible documentaire**:
Une valeur que le cerfa écrit. Elle a deux origines : une projection des
faits, qui est une cible comme les autres, ou une réponse du complément, que le
cerfa met en forme.
_Chez l'éditeur_: « cible documentaire », le même mot. Celles qui viennent du
complément ne sont pas dans ses règles.

**Préconisation**:
Les faits d'une simulation et les cibles qu'ils donnent. Le verrou la fige :
le complément n'y change rien.
_Chez l'éditeur_: « décision », « instantané » (« un instantané des faits P0–P2
et des sorties du moteur »).
_Avoid_: décision, sortie.

**Issue**:
La conclusion d'une préconisation, une parmi dix : `ISSUE_PMT`,
`ISSUE_NON_ELIGIBLE`….
_Chez l'éditeur_: « issue », le même mot.

**Mode**:
Le mode de transport que la préconisation retient : ambulance, TAP, TPMR,
transport en commun, véhicule personnel.
_Chez l'éditeur_: « mode », le même mot.

**Support**:
Le cerfa que la préconisation retient : S3138g, S3139h, S3141, ou aucun.
_Chez l'éditeur_: « support », le même mot.

**Financeur**:
Celui qui paie le transport, selon la préconisation : l'Assurance maladie,
l'établissement, le patient, ou pas encore conclu.
_Chez l'éditeur_: « financeur », le même mot.

**Moteur de décision**:
Ce qui calcule les cibles des faits, par les règles publicodes du modèle.
_Chez l'éditeur_: « moteur », seul. Son « noyau de décision » est le fichier
des règles.

**Graphe de décision**:
Ce que vaut chaque règle pour chaque façon dont ses faits valent oui, non ou
rien. `pnpm regles` le compile des règles. Il dit quelles questions ne
changent plus rien.
_Chez l'éditeur_: aucun mot.

**Moteur de questionnaire**:
Ce qui dit, des réponses, quelles pages et quelles questions se posent.
_Chez l'éditeur_: aucun mot.
_Avoid_: « moteur » seul, réservé au moteur de décision.

### Les résultats et les documents

**Résultat**:
L'un des deux écrans qui concluent : R2, le premier résultat, après P2, et R3, le
second résultat, après le complément.
R3 ne s'ouvre qu'avec son document prêt : la dernière page du complément le
génère et attend ; un échec y laisse les saisies, et se retente.
_Chez l'éditeur_: « page de résultat » ou « résultat de l'éligibilité » pour
R2, « page finale » pour R3.
_Avoid_: sortie, page.

**Trace du résultat**:
Ce que les textes du premier résultat lisent des réponses et des cibles. Rien
n'en est conservé.
_Chez l'éditeur_: « trace d'audit », « trace technique », que décrit son
« contrat de trace ». La sienne porte en plus la version du paquet et la
révision.
_Avoid_: trace, seule ; trace d'audit, réservé à celle de l'éditeur.

**Révision**:
Une version du premier résultat dans une simulation, numérotée `r1`, `r2`…
Une modification validée de P1 ou de P2 l'invalide, et le R2 suivant en ouvre
une nouvelle. Le complément et le cerfa portent la révision du R2 qui les ouvre.
_Chez l'éditeur_: « révision », « révision courante ».
_Avoid_: version, réservé à celle des règles, de l'app, du document R3 et de la
fiche patient.

**Version du document**:
Un document R3 dans une simulation, numéroté `d1`, `d2`… Le même document
réaffiché garde sa version, un complément changé en ouvre une nouvelle.
_Chez l'éditeur_: « version documentaire », `document_id`.
_Avoid_: révision, réservé au premier résultat et à la révision du document.

**Révision du document**:
L'état du complément dont viennent les versions du document R3, numéroté `dr1`,
`dr2`… Une page de P3 validée qui change les réponses l'invalide.
_Chez l'éditeur_: `document_revision`.
_Avoid_: version, réservé au PDF.

**Taille imprimée**:
La taille, en points, où un champ rempli du document R3 s'imprime vraiment,
après le rapetissement qui le fait tenir.
_Chez l'éditeur_: « mesure typographique », `font_size_pt`.
_Avoid_: taille de police, qui dit la taille de départ.

**Motif**:
Une raison que le premier résultat affiche, telle que le catalogue de l'éditeur
l'écrit, avec son identifiant : le contexte d'une fiche positive (`E-B`), une
phrase d'accord préalable, un scénario de la caisse, une raison de refus.
_Chez l'éditeur_: « contexte », « scénario », « raison » ou « whyItem » selon
l'issue ; « motif » pour un code de raison (`reason_codes`).
_Avoid_: raison, réservé à `cible_reason_code`, le code que les règles
calculent.

**Composition du transport**:
Ce que le trajet d'un résultat combine : terrestre seul, ligne régulière seule,
les deux (mixte), inconnue faute de preuve, ou sans objet.
_Chez l'éditeur_: `transport_composition`.
_Avoid_: portion.

**Fiche patient**:
Ce que le premier résultat donne à remettre au patient, positive ou négative.
Cinq issues n'en ont pas.
_Chez l'éditeur_: « fiche patient », le même mot.

**Version de la fiche**:
Une fiche patient dans une simulation, numérotée `f1`, `f2`…, une par révision
qui en montre une.
_Chez l'éditeur_: « identité de rendu » de la fiche, `artifact_id`.
_Avoid_: document, réservé au cerfa de R3.

**Limite de phase**:
La première ou la dernière page d'une phase, au moment où le prescripteur la
voit. La dernière se lit d'après les réponses validées.
_Chez l'éditeur_: `phase_boundary_displayed`, `boundary` (`first`, `last`).
_Avoid_: jalon.

**Exposition**:
Un bouton ou une question offert au prescripteur. Son clic, sa saisie ou sa
validation s'y rattachent par `exposure_id`. Un bouton grisé n'est ni exposé ni
cliqué.
_Chez l'éditeur_: « exposition », `exposure_id`.
_Avoid_: vue, impression.

**Cerfa**:
Le formulaire que remplit le second résultat : la PMT (S3138g), la DAP (S3139h)
ou le S3141, même si ce dernier n'a pas de numéro Cerfa.
_Chez l'éditeur_: « support » pour le formulaire que la préconisation retient,
« formulaire » pour le PDF officiel, « document » pour le PDF rempli. Son
« Cerfa » est le numéro officiel (11574*07).

**Gabarit**:
Le PDF vierge d'un cerfa, que le second résultat remplit.
_Chez l'éditeur_: « gabarit ».

**Rubrique**:
Une section imprimée d'un cerfa, qu'un autre cerfa peut reprendre : l'accident,
le trajet, la prescription.
_Chez l'éditeur_: « rubrique », le même mot.

**Cellule**:
Une zone imprimée d'un cerfa, qu'elle soit un champ du PDF ou non.
_Chez l'éditeur_: « cellule », le même mot.

**Volet**:
Une page à renseigner d'un cerfa. Un même champ se recopie sur chaque volet
_Chez l'éditeur_: « volet », le même mot.

**Texte strict**:
Un texte du cerfa que le socle ne rapetisse ni ne coupe : il s'écrit à 9 pt dans
son champ, ou ne s'écrit pas (la cellule médicale de la PMT et de la DAP). Quand
il déborde, la génération le dit avec son maximum de caractères, le PDF n'est
qu'un aperçu marqué « Aperçu – texte à valider », et l'écran fait réécrire le
texte avant d'ouvrir les exports. Un texte strict que son cerfa dit à relire
se relit plus tôt, sous la dernière page du complément : trop long, ou pas
encore mesuré, il retient le bouton qui mène au document. Les autres textes rapetissent jusqu'à tenir
_Chez l'éditeur_: aucun mot.

**Segment**:
Un morceau du texte médical du cerfa : le soin, un besoin, un critère
d'ambulance. Les segments se joignent par « ; ».
_Chez l'éditeur_: **faux ami**. « Segment » y désigne aussi une portion de
trajet et une étape du stepper.
_Avoid_: segment pour un trajet, dire l'aller, le retour ou le sens.

### Les outils de l'équipe

**Seed**:
Une situation de référence : des réponses nommées et ce qu'on en attend. Elle se
rejoue dans les tests et s'ouvre à l'écran.
_Chez l'éditeur_: aucun mot.

**Catalogue des seeds**:
Les seeds d'un modèle. « Catalogue » ne s'emploie jamais seul.
_Chez l'éditeur_: **faux ami**. Son « catalogue » est celui des questions.

**Oracle**:
Les cas de l'éditeur (D01, D02…), écrits en faits, dont l'attendu est une issue.
Il passe en faits, et se rejoue depuis les réponses quand nos questions le posent.
_Chez l'éditeur_: « oracle », le même mot.

**Trace de debug**:
Ce que les developer tools montrent sous le questionnaire et les résultats : les
pages, les réponses, les faits. Rien n'est conservé.
_Chez l'éditeur_: aucun mot.
_Avoid_: trace, seule.

**Developer tools**:
Les outils internes, ouverts en local seulement : la trace de debug, l'écran
des seeds, le choix du modèle. La trace s'ouvre aussi partout pour la structure
« Assurance Maladie ».
_Chez l'éditeur_: aucun mot.
