import type { Reading } from "../questionnaire-engine/index.ts";

export type CerfaDto = {
  readonly fields: Readonly<Record<string, string | boolean | undefined>>;
  readonly drawings: Readonly<Record<string, string | undefined>>;
};

export type CerfaMapping<Dto extends CerfaDto> = {
  readonly fields: {
    readonly [Key in keyof Dto["fields"]]-?: Reading<Dto["fields"][Key]>;
  };
  readonly drawings: {
    readonly [Key in keyof Dto["drawings"]]-?: Reading<Dto["drawings"][Key]>;
  };
};
