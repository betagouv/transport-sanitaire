export type MeasuredIllustration = {
  zoneWidth: number;
  zoneHeight: number;
  ratio: number | NoDrawing;
};

export type SheetMeasures = {
  height: number;
  followUp: { top: number; height: number } | NoFollowUp;
  illustrations: readonly MeasuredIllustration[];
};

export type PrintLayout =
  | { kind: "one-page"; pages: 1 }
  | { kind: "two-pages"; pages: 2; illustrationZone: number }
  | { kind: "flowing"; pages: number };

export type PageSlice = { top: number; height: number };

export type NotPrinting = null;

export type NoFollowUp = undefined;

export type NoDrawing = undefined;
