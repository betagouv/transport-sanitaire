import type {
  AddressFieldName,
  AskedAddress,
  AskedField,
} from "../../../core/socle/questionnaire-engine";

import { LabelAQuestionService } from "./label-a-question.service";

export type DisplayedField = AskedField & {
  readonly label: string;
  readonly hint?: string;
  readonly short?: boolean;
  readonly sameLine?: boolean;
};

export class LayOutAnAddressService {
  static displayedFields(question: AskedAddress): DisplayedField[] {
    return question.fields().map((field) => ({
      ...field,
      ...LayOutAnAddressService.#PRESENTATION[field.name],
      label: LabelAQuestionService.displayedLabel(
        LayOutAnAddressService.#LABELS[field.name],
        field.optional,
      ),
      ...(field.name === "postalCode" &&
        !field.optional && { hint: "Format attendu : 5 chiffres" }),
    }));
  }

  static readonly #LABELS: Record<AddressFieldName, string> = {
    placeName: "Nom du lieu",
    street: "Numéro et voie",
    complement: "Complément",
    postalCode: "Code postal",
    city: "Commune",
    country: "Pays",
  };

  static readonly #PRESENTATION: Partial<
    Record<AddressFieldName, { short?: boolean; sameLine?: boolean }>
  > = {
    postalCode: { short: true },
    city: { sameLine: true },
  };
}
