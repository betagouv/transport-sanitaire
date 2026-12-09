import type { Typography } from "./cerfa.types";

type Unread = undefined;

type Printed = {
  readonly texts: readonly (readonly [key: string, field: string])[];
  readonly fieldSizes: ReadonlyMap<string, number>;
  readonly drawn: readonly (readonly [key: string, size: number | Unread])[];
  readonly ids?: Readonly<Record<string, string>>;
};

export class TypographyService {
  static of({ texts, fieldSizes, drawn, ids = {} }: Printed): Typography {
    const measured = [
      ...texts.map(([key, field]) => [key, fieldSizes.get(field)] as const),
      ...drawn,
    ].map(([key, size]) => [ids[key] ?? key, size] as const);
    const sizes: Record<string, number> = {};
    const unmeasured = new Set<string>();
    for (const [key, size] of measured) {
      if (size === undefined) unmeasured.add(key);
      else sizes[key] = Math.min(size, sizes[key] ?? size);
    }
    for (const key of unmeasured) delete sizes[key];
    return { sizes, unmeasured: [...unmeasured] };
  }
}
