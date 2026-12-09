import { type CerfaDto, CerfaDtoService } from "../../../../core/socle/cerfa";
import type { Context } from "../../../../core/socle/questionnaire-engine";
import type { BoundCerfa } from "../../cerfa";
import type { Model } from "../../model.types";

export class BoundCerfaService {
  static of(model: Model, context: Context): BoundCerfa | null {
    const key = model.core.cerfa.document.in(context);
    if (key === null) return null;
    const cerfa = model.cerfa.places[key];
    const mapping = model.core.cerfa.values[key];
    if (!cerfa || !mapping)
      throw new Error(
        `Le modèle choisit le document « ${key} » sans en donner les endroits et les valeurs.`,
      );
    return { cerfa, mapping };
  }

  static dtoOf(
    { mapping, cerfa }: BoundCerfa,
    context: Context,
    accepted: Readonly<Record<string, string>>,
  ): CerfaDto {
    const dto = CerfaDtoService.from(mapping, context);
    const drawn = cerfa.drawings;
    const among = (inDrawings: boolean) =>
      Object.fromEntries(
        Object.entries(accepted).filter(([key]) => key in drawn === inDrawings),
      );
    return {
      ...dto,
      fields: { ...dto.fields, ...among(false) },
      drawings: { ...dto.drawings, ...among(true) },
    };
  }
}
