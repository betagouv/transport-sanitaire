import type {
  Answered,
  GivenAnswers,
  ReadByObject,
  Reading,
} from "../../../../../socle/index.ts";
import { Q1_3 } from "../../p1/questions/q1-3.question.ts";
import { RolesDesLieux } from "../../p2/lieux/roles-des-lieux.service.ts";
import { SituationsDesLieux } from "../../p2/lieux/situations-des-lieux.service.ts";
import type { Orientation } from "../../p2/lieux/situations-des-lieux.types.ts";
import { Q2_1_G } from "../../p2/questions/q2-1.question.ts";
import { Q2_2_1 } from "../../p2/questions/q2-2-1.question.ts";
import { Q2_2_1_A } from "../../p2/questions/q2-2-1-a.question.ts";
import { Q2_2_1_CADRE } from "../../p2/questions/q2-2-1-cadre.question.ts";
import { Q2_2_1_HTNM } from "../../p2/questions/q2-2-1-htnm.question.ts";
import { Q2_5 } from "../../p2/questions/q2-5.question.ts";
import { Q2_6 } from "../../p2/questions/q2-6.question.ts";
import { Q2_13_DEPART, Q2_13_SENS } from "../../p2/questions/q2-13.question.ts";
import { given } from "../../question.ts";
import type { Inconnu } from "../../question.types.ts";
import { Q3_1_2 } from "../questions/q3-1-2.question.ts";
import type {
  Entrees,
  Extremite,
  Lues,
  Nature,
} from "./roles-dans-le-sens.types.ts";
import { SensDuTrajet } from "./sens-du-trajet.service.ts";

const LUES: Lues = {
  soins: Q1_3,
  sousType: Q2_1_G,
  situations: Q2_2_1,
  couple: Q2_2_1_HTNM,
  sejour: Q2_2_1_CADRE,
  enPermission: Q2_2_1_A,
  transfert: Q2_5,
  contexte: Q2_6,
  departDeLEntree: Q2_13_DEPART,
  trajetEvalue: Q2_13_SENS,
  sens: Q3_1_2,
};

export class RolesDansLeSens {
  static readonly ENTREES_DES_LIEUX = given.all(
    Object.fromEntries(
      Object.entries(LUES).map(([nom, lue]) => [
        nom,
        nom === "situations"
          ? SituationsDesLieux.lectureDesSituations(lue as Lues["situations"])
          : given.question(lue).answer(),
      ]),
    ),
  ) as unknown as Reading<Entrees>;

  static entreesDe(answers: GivenAnswers<ReadByObject>): Entrees {
    return Object.fromEntries(
      (Object.entries(LUES) as [string, Answered][]).map(([nom, lue]) => [
        nom,
        answers.question(lue),
      ]),
    ) as unknown as Entrees;
  }

  static lieuxEtablis(entrees: Entrees) {
    return RolesDesLieux.lieuxEtablis(entrees, orientationDe(entrees));
  }

  static desRolesContradictoires(entrees: Entrees): boolean {
    return RolesDesLieux.desRolesContradictoires(
      entrees,
      orientationDe(entrees),
    );
  }

  static naturesPermises(
    extremite: Extremite,
    entrees: Entrees,
  ): readonly Nature[] {
    return RolesDesLieux.naturesPermises(
      extremite,
      entrees,
      orientationDe(entrees),
    );
  }
}

function orientationDe(entrees: Entrees): Orientation | Inconnu {
  const sens = SensDuTrajet.choisi(entrees);
  if (sens === undefined) return undefined;
  return sens === "2_RETOUR" ? "retour" : "aller";
}
