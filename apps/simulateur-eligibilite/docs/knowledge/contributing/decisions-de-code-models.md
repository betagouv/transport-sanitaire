# Décisions de code — modèles du simulateur

Ce que ni un nom ni un test ne portent : une contrainte externe, ou une solution
écartée. Une section par fichier source d'origine.

## Convention commune aux faits (`faits/*.fait.ts`)

- Chaque fait suit `CONTRAT_REPONSES_FAITS.json` ; ceux qui citent
  `CORRECTIF_FAITS_SANS_REPONSE.md` suivent ce correctif, qui prime sur le contrat.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/lectures-des-faits.ts`

- Le départ d'une entrée simple (Q2.13) est hors du champ du I de D.162-17 : ni
  transfert, ni Centre 15.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/convocation-condition-inverifiable.fait.ts`

- Il suit `REFERENTIEL/16_RELEASE_10_2_3.md` (v10.2.3), que
  `CONTRAT_REPONSES_FAITS.json` ne reprend pas encore.

## `apps/simulateur-eligibilite/core/models/eligibilite/faits/index.ts`

- Le catalogue s'annote `FaitCatalogue<Faits>` : un type inféré tournerait en
  rond, les questions lisant le catalogue et ses faits leurs réponses.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/question.ts`

- Une garde ne lit jamais la complétude de P1 ni de P2 : la constater pose les
  questions, donc lit leurs gardes.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/conditions/branche.condition.ts`

- L'éditeur ne donne pas de variable de décisivité pour Q2.13 ni pour Q2.14 : la
  condition est la plus étroite que ses règles permettent.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p2/questions/q2-3-2-terrestre.question.ts`

- Le bloc autonome que prévoit l'éditeur pour une ligne acquise ailleurs n'a pas
  lieu d'être : aucune autre question ne dit la ligne régulière.

## `apps/simulateur-eligibilite/core/models/eligibilite/questions/p3/lieux/categories-du-lieu.constants.ts`

- Une catégorie de P3 ne prouve aucune nature précise : la nature que P2 prouve
  garde la sienne (`CONTRAT_LIEUX_CERFA.json`, `presentation`).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/acceptee/texte.service.ts`

- Le mode d'un trajet en ligne régulière et celui de sa partie terrestre ne sont
  pas au catalogue : ce sont ceux de la projection et du rendu de l'éditeur
  (v10.2.1).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/orientee/texte.service.ts`

- `factsReference` n'est pas repris : l'éditeur le dit phrase de démonstrateur.
- Une introduction s'affiche dès qu'un scénario n'a pas de `whyTitle`, même si
  l'issue masque l'introduction du praticien : aujourd'hui seul
  `htnm-etablissement` la déclenche, et un futur scénario sans `whyTitle` sous ces
  issues montrera aussi son introduction. La caisse passe par `texteDesRaisons`.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/precisions.constants.ts`

- L'ALD se lit en Q1.3 et Q1.3.b, jamais par `fait_ald_liee`, qui y mêle la
  déficience (MET-ALD-LIEN-001).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/refusee/texte.service.ts`

- Depuis la v10.1.4 (TS1014-J05), ni cartes ni conseil sur l'ALD : le bloc de ce
  que l'Assurance Maladie ne rembourse pas le remplace.

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/catalogue.constants.ts`

- Le catalogue vit dans son module pour se charger à la demande
  (`R2.catalogue`) : le serveur de dev de Vite sert un JSON en JavaScript, et le
  navigateur refuse alors un `import()` qui porte l'attribut `type: "json"`.


## `apps/simulateur-eligibilite/core/models/eligibilite/r3/r3.service.ts`

- Les gabarits sont ceux de `formulaires/` de la v10.1.3, à l'octet près
  (`PROVENANCE_FORMULAIRES.json`).

## `apps/simulateur-eligibilite/core/models/eligibilite/r2/textes/catalogue.types.ts`

- Un scénario du catalogue de l'éditeur sans `params` est un scénario gardé pour
  la compatibilité, comme celui de la dialyse.
