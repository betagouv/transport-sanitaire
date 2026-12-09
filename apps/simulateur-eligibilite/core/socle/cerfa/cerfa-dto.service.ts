import { type Context, Reading, Reads } from "../questionnaire-engine/index.ts";
import type { CerfaDto, CerfaMapping } from "./cerfa.types.ts";

export class CerfaDtoService {
  static readingRequiredByDocumentChoice<Value>(
    mapping: CerfaMapping<CerfaDto>,
    document: Value,
  ): Reading<Value> {
    const { fields, drawings } = mapping;
    const values = [...Object.values(fields), ...Object.values(drawings)];
    const reads = Reads.union(...values.map((entry) => entry.reads));
    return new Reading(reads, () => document);
  }

  static from(mapping: CerfaMapping<CerfaDto>, context: Context): CerfaDto {
    const apply = (values: Readonly<Record<string, Reading<unknown>>>) =>
      Object.fromEntries(
        Object.entries(values).map(([key, value]) => [key, value.in(context)]),
      );
    return {
      fields: apply(mapping.fields) as CerfaDto["fields"],
      drawings: apply(mapping.drawings) as CerfaDto["drawings"],
    };
  }
}
