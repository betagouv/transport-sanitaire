import { AskedAddress, type AskedAddressData } from "./address.vo.ts";
import {
  AskedMultipleChoice,
  type AskedMultipleChoiceData,
  AskedSingleChoice,
  type AskedSingleChoiceData,
} from "./choices.vo.ts";
import {
  AskedCheckbox,
  type AskedCheckboxData,
  AskedDate,
  type AskedDateData,
  AskedNumber,
  type AskedNumberData,
  AskedText,
  type AskedTextData,
} from "./inputs.vo.ts";

export type AskedQuestion =
  | AskedSingleChoice
  | AskedMultipleChoice
  | AskedNumber
  | AskedText
  | AskedDate
  | AskedCheckbox
  | AskedAddress;

export type AskedQuestionData =
  | AskedSingleChoiceData
  | AskedMultipleChoiceData
  | AskedNumberData
  | AskedTextData
  | AskedDateData
  | AskedCheckboxData
  | AskedAddressData;

export function askedQuestion(data: AskedQuestionData): AskedQuestion {
  switch (data.kind) {
    case "single choice":
      return new AskedSingleChoice(data);
    case "multiple choice":
      return new AskedMultipleChoice(data);
    case "number":
      return new AskedNumber(data);
    case "text":
    case "long text":
      return new AskedText(data);
    case "date":
    case "datetime":
      return new AskedDate(data);
    case "checkbox":
      return new AskedCheckbox(data);
    case "address":
      return new AskedAddress(data);
  }
}
