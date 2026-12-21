import { page } from "../../../../socle/index.ts";
import { dansLeCircuit } from "./conditions/dans-le-circuit.condition.ts";
import { Q2_1, Q2_1_F, Q2_1_G } from "./questions/q2-1.question.ts";
import { Q2_2_1, Q2_2_1_B } from "./questions/q2-2-1.question.ts";
import { Q2_2_1_A } from "./questions/q2-2-1-a.question.ts";
import { Q2_2_1_CADRE } from "./questions/q2-2-1-cadre.question.ts";
import { Q2_2_1_HTNM } from "./questions/q2-2-1-htnm.question.ts";
import { Q2_2_1_INDICATION } from "./questions/q2-2-1-indication.question.ts";
import { Q2_2_4 } from "./questions/q2-2-4.question.ts";
import { Q2_2_5 } from "./questions/q2-2-5.question.ts";
import { Q2_3_1 } from "./questions/q2-3-1.question.ts";
import { Q2_3_1_FINALITE } from "./questions/q2-3-1-finalite.question.ts";
import { Q2_3_2 } from "./questions/q2-3-2.question.ts";
import { Q2_3_2_TERRESTRE } from "./questions/q2-3-2-terrestre.question.ts";
import { Q2_3_3 } from "./questions/q2-3-3.question.ts";
import { Q2_3_4 } from "./questions/q2-3-4.question.ts";
import { Q2_5 } from "./questions/q2-5.question.ts";
import { Q2_6, Q2_6_A } from "./questions/q2-6.question.ts";
import { Q2_7, Q2_7_A } from "./questions/q2-7.question.ts";
import { Q2_8_1 } from "./questions/q2-8-1.question.ts";
import { Q2_8_2 } from "./questions/q2-8-2.question.ts";
import { Q2_8_3 } from "./questions/q2-8-3.question.ts";
import { Q2_8_4 } from "./questions/q2-8-4.question.ts";
import { Q2_8_5 } from "./questions/q2-8-5.question.ts";
import { Q2_8_6, Q2_8_6_A, Q2_8_6_B } from "./questions/q2-8-6.question.ts";
import { Q2_8_DUREE_48H } from "./questions/q2-8-duree-48h.question.ts";
import { Q2_10, Q2_10_A, Q2_10_B } from "./questions/q2-10.question.ts";
import { Q2_13_DEPART, Q2_13_SENS } from "./questions/q2-13.question.ts";
import { Q2_13_ADMISSION_HAD } from "./questions/q2-13-admission-had.question.ts";
import {
  Q2_14_ELOIGNEMENT,
  Q2_14_MOTIF,
  Q2_14_TRAJET,
} from "./questions/q2-14.question.ts";

export const P2 = {
  id: "P2",
  title: "Éligibilité",
  pages: [
    page("P2/prestation", Q2_1, Q2_1_F, Q2_1_G),
    page(
      "P2/contextes-situations",
      Q2_2_1,
      Q2_2_1_CADRE,
      Q2_2_1_A,
      Q2_2_1_INDICATION,
      Q2_14_TRAJET,
      Q2_2_1_HTNM,
      Q2_2_5,
    ),
    ...[
      page("P2/contextes-soins", Q2_2_1_B),
      page(
        "P2/trajet",
        Q2_3_1,
        Q2_3_2,
        Q2_3_2_TERRESTRE,
        Q2_3_3,
        Q2_3_1_FINALITE,
        Q2_3_4,
      ),
      page("P2/transfert", Q2_13_ADMISSION_HAD, Q2_5),
      page("P2/permission", Q2_7, Q2_7_A),
      page("P2/exceptions", Q2_6_A, Q2_6),
      page(
        "P2/permission-mineur",
        Q2_8_1,
        Q2_8_2,
        Q2_8_3,
        Q2_8_DUREE_48H,
        Q2_8_4,
        Q2_8_5,
        Q2_8_6,
        Q2_8_6_A,
        Q2_8_6_B,
      ),
      page("P2/convocation", Q2_10, Q2_10_A, Q2_10_B),
      page(
        "P2/branche",
        Q2_13_DEPART,
        Q2_13_SENS,
        Q2_14_ELOIGNEMENT,
        Q2_14_MOTIF,
        Q2_3_1_FINALITE.unlessAskedBefore(),
        Q2_3_4.unlessAskedBefore(),
      ),
      page("P2/reconnaissance-du-mineur", Q2_2_4),
    ].map((suivante) => suivante.appliesWhen(dansLeCircuit)),
  ],
};
