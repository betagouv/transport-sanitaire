// Le métier du modèle de l'éditeur, dont `rules/VERSION` porte le numéro : ses
// questions, sa préconisation, ses seeds, et ce que disent ses deux résultats,
// R2 et R3 (`r2/`, `r3/`), avec le besoin du prescripteur. Leur rendu est dans
// `front/models/eligibilite/`.

import { CoreModelFactory, type DecisionGraphData } from "../../socle/index.ts";
import { BESOIN } from "./besoin.ts";
import { decisionEngine } from "./cibles/evaluation.ts";
import type { Cibles } from "./cibles/noms.constants.ts";
import type { Faits } from "./faits/noms.constants.ts";
import { FaitsDesReponses } from "./faits/preconisation.service.ts";
import { COMPLEMENT } from "./questions/p3/partie-3.constants.ts";
import { PARTS } from "./questions/questionnaire.constants.ts";
import type { Questions } from "./questions/reponses.types.ts";
import { type Lecture, R2 } from "./r2/r2.service.ts";
import type { ResultatR2 } from "./r2/r2.types.ts";
import { R3 } from "./r3/r3.service.ts";
import type { DtosDesDocuments } from "./r3/r3.types.ts";
import graphe from "./rules/regles.graphe.json" with { type: "json" };

const GRAPHE = graphe as DecisionGraphData;

export const model = CoreModelFactory.define<
  Questions,
  Faits,
  Cibles,
  Lecture["reading"],
  object,
  DtosDesDocuments,
  ResultatR2
>({
  preconisation: {
    faits: FaitsDesReponses.de,
    cibles: (faits) => decisionEngine.cibles(faits),
    reads: FaitsDesReponses.LECTURES,
  },
  questionnaire: PARTS,
  complement: COMPLEMENT,
  seeds: () => import("./seeds-catalogue.ts").then((m) => m.SEEDS),
  decision: {
    graph: GRAPHE,
    imposed: FaitsDesReponses.IMPOSES,
    faits: FaitsDesReponses.sansLaDecision,
  },
  result: { reading: R2.lit, compute: R2.calcul },
  cerfa: {
    document: R3.document,
    values: R3.valeurs,
    title: R3.titre,
    reading: R3.lit,
    startLabel: R3.boutonDeDepart,
    measured: R3.mesurees,
  },
  intent: BESOIN,
});
