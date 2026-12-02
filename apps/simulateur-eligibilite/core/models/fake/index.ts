import { Module } from "../../../shared/module.vo.ts";
import {
  CoreModelFactory,
  SocleModule,
  type ValueOf,
} from "../../socle/index.ts";
import { BESOIN } from "./besoin.ts";
import { CiblesDeLaCommande } from "./cibles/cibles-de-la-commande.service.ts";
import { CIBLES_DE_LA_COMMANDE } from "./cibles/evaluation.ts";
import type { Cibles } from "./cibles/noms.types.ts";
import { CATALOGUE_DES_FAITS, FakeFaitsModule } from "./faits/index.ts";
import type { Faits } from "./faits/noms.constants.ts";
import { FaitsDesReponses } from "./faits/preconisation.service.ts";
import { COMMANDE } from "./questions/p1/partie-1.constants.ts";
import { COMPLEMENT } from "./questions/p2/partie-2.constants.ts";
import type { Questions } from "./questions/reponses.types.ts";
import { type LuParLeResultat, R2 } from "./r2/r2.service.ts";
import { R3 } from "./r3/r3.service.ts";
import type { DtosDesDocuments } from "./r3/r3.types.ts";

export class FakeModule extends Module {
  readonly title = "Modèle de démonstration";
  readonly description =
    "Le métier du modèle de démonstration : une commande de boisson, sans " +
    "rapport avec le transport sanitaire. Il déclare ses questions, ses " +
    "faits et ses règles, comme le modèle de l'éditeur. Chaque capacité du " +
    "socle y sert au moins une fois.";
  readonly components = [
    { module: FakeFaitsModule, role: "établit les faits du modèle" },
  ];
  readonly uses = [
    { module: SocleModule, to: "déclare un modèle et ses questions" },
    {
      from: CiblesDeLaCommande,
      module: FakeFaitsModule,
      to: "type les faits dont il tire les cibles",
    },
  ];
}

export const model = CoreModelFactory.define<
  Questions,
  Faits,
  Cibles,
  LuParLeResultat,
  ValueOf<typeof R3.lit>,
  DtosDesDocuments
>({
  preconisation: {
    faits: FaitsDesReponses.de,
    cibles: (faits) => CIBLES_DE_LA_COMMANDE.de(faits),
    reads: CATALOGUE_DES_FAITS.reads,
  },
  questionnaire: [COMMANDE],
  complement: COMPLEMENT,
  seeds: () => import("./seeds-catalogue.ts").then((m) => m.SEEDS),
  result: { reading: R2.lit },
  cerfa: {
    document: R3.document,
    values: R3.valeurs,
    title: R3.titre,
    reading: R3.lit,
    startLabel: R3.boutonDeDepart,
  },
  intent: BESOIN,
});
