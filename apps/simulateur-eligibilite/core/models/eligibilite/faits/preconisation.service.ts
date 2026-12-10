import {
  Fait,
  type GivenAnswers,
  Questionnaire,
  type Relevance,
  type ValidatedAnswers,
} from "../../../socle/index.ts";
import { P1 } from "../questions/p1/partie-1.constants.ts";
import { CircuitDePrescription } from "../questions/p2/circuit-de-prescription.service.ts";
import { P2 } from "../questions/p2/partie-2.constants.ts";
import type { Questions } from "../questions/reponses.types.ts";
import { CATALOGUE_DES_FAITS } from "./index.ts";
import { type Faits, PAS_ENCORE_ETABLI } from "./noms.constants.ts";

const P1_SEULE = new Questionnaire<Questions>(P1.pages);
const P1_ET_P2 = new Questionnaire<Questions>([...P1.pages, ...P2.pages]);

export class FaitsDesReponses {
  static readonly IMPOSES = ["fait_p1_complete", "fait_p2_complete"] as const;

  static readonly LECTURES = CATALOGUE_DES_FAITS.readsWith({
    fait_p1_complete: P1_SEULE.reads,
    fait_p2_complete: P1_ET_P2.reads,
  });

  static de(
    answers: GivenAnswers<Questions>,
    validated: ValidatedAnswers<Questions>,
    relevance?: Relevance,
  ): Faits {
    return CATALOGUE_DES_FAITS.read(validated, {
      fait_p1_complete: p1Complete(answers, relevance),
      fait_p2_complete: p2Complete(answers, validated, relevance),
    });
  }

  static sansLaDecision(validated: ValidatedAnswers<Questions>): Faits {
    return CATALOGUE_DES_FAITS.read(validated);
  }
}

function p1Complete(
  answers: GivenAnswers<Questions>,
  relevance?: Relevance,
): Fait {
  return avec(P1_SEULE, relevance).readWith(answers).isComplete()
    ? Fait.oui("Toutes les questions de P1 ont leur réponse.")
    : Fait.non("Une question de P1 attend sa réponse.");
}

function p2Complete(
  answers: GivenAnswers<Questions>,
  validated: ValidatedAnswers<Questions>,
  relevance?: Relevance,
): Fait {
  const complete = avec(P1_ET_P2, relevance).readWith(answers).isComplete();
  return !CircuitDePrescription.estQuitte(validated) && complete
    ? Fait.oui("Toutes les questions de P1 et de P2 ont leur réponse.")
    : Fait.inconnu(PAS_ENCORE_ETABLI);
}

function avec(
  parties: Questionnaire<Questions>,
  relevance?: Relevance,
): Questionnaire<Questions> {
  return new Questionnaire<Questions>(parties.pages, relevance);
}
