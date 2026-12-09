import type { CerfaDto } from "../../../core/socle/cerfa";
import {
  type Cerfa,
  type CerfaUseCases,
  cerfaUseCases,
  type GeneratedCerfa,
  GenerateTheCerfa,
  PdfLibCerfaAdapter,
} from "../../../front/socle/cerfa";

export const PREVIEW_MARK = GenerateTheCerfa.PREVIEW_MARK;

export function casDUsageDuCerfa(): CerfaUseCases {
  return cerfaUseCases(new PdfLibCerfaAdapter());
}

export function generateCerfa<Dto extends CerfaDto>(
  cerfa: Cerfa<Dto>,
  dto: Dto,
  options?: { preview?: boolean },
): Promise<GeneratedCerfa> {
  return casDUsageDuCerfa().generateTheCerfa.execute(cerfa, dto, options);
}
