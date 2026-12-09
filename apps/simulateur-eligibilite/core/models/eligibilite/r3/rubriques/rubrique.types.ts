import type { Reading } from "../../../../socle/index.ts";

export type Rubrique<Cellules> = {
  readonly [Cellule in keyof Cellules]-?: Reading<Cellules[Cellule]>;
};
