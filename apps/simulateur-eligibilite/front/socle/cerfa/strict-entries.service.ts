import type { CerfaDto } from "../../../core/socle/cerfa";
import type {
  BoxBinding,
  Cerfa,
  Strict,
  StrictEntry,
  StrictLayout,
  StrictTextBinding,
  TextBinding,
} from "./cerfa.types";
import { TEXT_SIZES } from "./text-sizes.constants";

type Binding = TextBinding | StrictTextBinding | BoxBinding;

export class StrictEntriesService {
  static of(cerfa: Cerfa<CerfaDto>): StrictEntry[] {
    const fields = Object.entries(cerfa.fields as Record<string, Binding>);
    const drawings = Object.entries(cerfa.drawings);
    return [
      ...fields.flatMap(([entry, binding]) =>
        "strict" in binding
          ? [
              {
                entry,
                strict: binding.strict,
                layout: StrictEntriesService.layoutOf(binding.strict),
                place: { field: binding.field },
              },
            ]
          : [],
      ),
      ...drawings.flatMap(([entry, { strict, positions }]) =>
        strict
          ? [
              {
                entry,
                strict,
                layout: StrictEntriesService.layoutOf(strict),
                place: { width: StrictEntriesService.#narrowest(positions) },
              },
            ]
          : [],
      ),
    ];
  }

  static layoutOf(strict: Strict): StrictLayout {
    return {
      size: strict.size ?? TEXT_SIZES.target,
      oneLine: strict.oneLine ?? false,
    };
  }

  static textOf(dto: CerfaDto, entry: string): string {
    return String(dto.fields[entry] ?? dto.drawings[entry] ?? "");
  }

  static #narrowest(positions: readonly { readonly width: number }[]): number {
    return Math.min(...positions.map(({ width }) => width));
  }
}
