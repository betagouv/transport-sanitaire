import type { CerfaDto, CerfaMapping } from "../../../core/socle/cerfa";

export type Position = {
  readonly page: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
};

export type DrawingBinding = {
  readonly positions: readonly Position[];
  readonly singleLine?: boolean;
  readonly strict?: Strict;
};

export type TextBinding = {
  readonly field: string;
  readonly singleLine?: boolean;
  readonly date?: boolean;
  readonly beyondMaxLength?: boolean;
  readonly typed?: TypedText;
};

export type TypedText = {
  readonly title: string;
  readonly hint: string;
  readonly parts: readonly TypedPart[];
  readonly writtenAs: readonly string[];
};

export type TypedPart = {
  readonly name: string;
  readonly label: string;
  readonly missing?: string;
};

export type StrictTextBinding = {
  readonly field: string;
  readonly strict: Strict;
};

export type Strict = StrictOptions & {
  readonly label: string;
};

export type StrictOptions = {
  readonly size?: number;
  readonly oneLine?: boolean;
  readonly overflowMessage?: string;
  readonly requiredMessage?: string;
  readonly review?: StrictReview;
};

export type StrictReview = {
  readonly label: string;
  readonly overflowing: string;
  readonly fitting: string;
  readonly empty: string;
  readonly watched?: {
    readonly mentions: readonly string[];
    readonly message: string;
  };
};

export type BoxBinding = {
  readonly field: string;
  readonly state: string;
  readonly drawn?: boolean;
};

type Binding<Reading> = [Reading] extends [boolean]
  ? BoxBinding
  : TextBinding | StrictTextBinding;

export type Cerfa<Dto extends CerfaDto> = {
  readonly template: () => Promise<ArrayBuffer | Uint8Array>;
  readonly fileName: string;
  readonly fields: {
    readonly [Key in keyof Dto["fields"]]-?: Binding<
      NonNullable<Dto["fields"][Key]>
    >;
  };
  readonly drawings: {
    readonly [Key in keyof Dto["drawings"]]-?: DrawingBinding;
  };
  readonly typographicIds?: {
    readonly [Key in TextKey<Dto>]-?: string;
  };
};

type TextKey<Dto extends CerfaDto> =
  | {
      [Key in keyof Dto["fields"]]-?: [
        NonNullable<Dto["fields"][Key]>,
      ] extends [boolean]
        ? never
        : Key;
    }[keyof Dto["fields"]]
  | keyof Dto["drawings"];

export type BoundCerfa = {
  readonly cerfa: Cerfa<CerfaDto>;
  readonly mapping: CerfaMapping<CerfaDto>;
};

export type StrictMeasure = {
  readonly fits: boolean;
  readonly maximum: number;
};

export type StrictLayout = { readonly size: number; readonly oneLine: boolean };

export type StrictEntry = {
  readonly entry: string;
  readonly strict: Strict;
  readonly layout: StrictLayout;
  readonly place: StrictPlace;
};

type StrictPlace = { readonly field: string } | { readonly width: number };

export type Typography = {
  readonly sizes: Readonly<Record<string, number>>;
  readonly unmeasured: readonly string[];
};
