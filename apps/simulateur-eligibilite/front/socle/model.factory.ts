import type { AnyCibles } from "../../core/socle/decision-engine";
import type { AnyDocuments, AnyFaits } from "../../core/socle/model.types";
import type { AnyQuestions } from "../../core/socle/questionnaire-engine";
import type { Model } from "./model.types";

export class ModelFactory {
  static define<
    Questions extends AnyQuestions,
    Faits extends AnyFaits,
    Cibles extends AnyCibles,
    FirstReading,
    CerfaReading,
    Documents extends AnyDocuments,
  >(
    model: Model<
      Questions,
      Faits,
      Cibles,
      FirstReading,
      CerfaReading,
      Documents
    >,
  ): Model {
    return model as unknown as Model;
  }
}
