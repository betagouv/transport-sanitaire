import type { CerfaPdf } from "./cerfa-pdf.port";
import { GenerateTheCerfa } from "./generate-the-cerfa.usecase";
import { MeasureTheStrictTexts } from "./measure-the-strict-texts.usecase";

export type CerfaUseCases = ReturnType<typeof cerfaUseCases>;

export function cerfaUseCases(pdf: CerfaPdf) {
  return {
    generateTheCerfa: new GenerateTheCerfa(pdf),
    measureTheStrictTexts: new MeasureTheStrictTexts(pdf),
  };
}
