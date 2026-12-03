import { Module } from "../../../shared/module.vo.ts";
import {
  CoreModelFactory,
  type DecisionGraphData,
  SocleModule,
} from "../../socle/index.ts";
import { BESOIN } from "./besoin.ts";
import { decisionEngine } from "./cibles/evaluation.ts";
import type { Cibles } from "./cibles/noms.constants.ts";
import { EligibiliteFaitsModule } from "./faits/index.ts";
import type { Faits } from "./faits/noms.constants.ts";
import { FaitsDesReponses } from "./faits/preconisation.service.ts";
import { COMPLEMENT } from "./questions/p3/partie-3.constants.ts";
import { PARTS } from "./questions/questionnaire.constants.ts";
import type { Questions } from "./questions/reponses.types.ts";
import { type Lecture, R2 } from "./r2/r2.service.ts";
import type { ResultatR2 } from "./r2/r2.types.ts";
import { CeQueLitUnBlocFactory } from "./r2/textes/ce-que-lit-un-bloc.factory.ts";
import { R3 } from "./r3/r3.service.ts";
import type { DtosDesDocuments } from "./r3/r3.types.ts";
import graphe from "./rules/regles.graphe.json" with { type: "json" };

export class EligibiliteModule extends Module {
  readonly title = "Modèle de l'éditeur";
  readonly description =
    "Le métier du modèle que livre l'éditeur. `rules/VERSION` porte son " +
    "numéro. Il déclare ses questions, ses faits et ses règles. Les " +
    "réponses donnent les faits. Les règles donnent les cibles. R2 dit le " +
    "résultat au prescripteur. R3 dit ce que portent les documents. Le " +
    "module ne montre rien : il dit ce qu'il y a à lire.";
  readonly components = [
    { module: EligibiliteFaitsModule, role: "établit les faits du modèle" },
  ];
  readonly uses = [
    { module: SocleModule, to: "déclare un modèle et ses questions" },
    {
      from: CeQueLitUnBlocFactory,
      module: EligibiliteFaitsModule,
      to: "type les faits qu'un bloc de R2 lit",
    },
  ];
}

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
    pendingTitle: R3.titreEnAttente,
    reading: R3.lit,
    startLabel: R3.boutonDeDepart,
    measured: R3.mesurees,
  },
  intent: BESOIN,
});
