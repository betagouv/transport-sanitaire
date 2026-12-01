// Ce que la pagination de la feuille lit et décide (`sheet-pagination.service.ts`) :
// les mesures de la feuille en papier, la mise en page retenue, et les tranches
// du PDF. Tout en millimètres.

/** Une zone de dessin d'une carte, et le dessin qui s'y trouve. */
export type MeasuredIllustration = {
  zoneWidth: number;
  zoneHeight: number;
  /** La largeur du dessin sur sa hauteur ; sans dessin chargé, rien. */
  ratio: number | NoDrawing;
};

/** Ce que la mesure lit sur la feuille en papier, en millimètres. */
export type SheetMeasures = {
  height: number;
  /** Le bloc de suivi : son haut, depuis celui de la feuille, et sa hauteur. */
  followUp: { top: number; height: number } | NoFollowUp;
  illustrations: readonly MeasuredIllustration[];
};

/**
 * La mise en page retenue. `one-page` : rien ne se force. `two-pages` : le
 * bloc de suivi ouvre la seconde page, et la zone des dessins prend
 * `illustrationZone` millimètres. `flowing` : le bloc de suivi est plus haut
 * qu'une page, il suit les cartes sans saut et se coupe. Au-delà de deux
 * pages, la feuille est en anomalie : `pages` le dit, rien ne le corrige.
 */
export type PrintLayout =
  | { kind: "one-page"; pages: 1 }
  | { kind: "two-pages"; pages: 2; illustrationZone: number }
  | { kind: "flowing"; pages: number };

/** Une tranche de la feuille en papier, depuis son haut : une page du PDF. */
export type PageSlice = { top: number; height: number };

/** La feuille ne s'imprime pas : elle garde son aspect d'écran. */
export type NotPrinting = null;

/** Une feuille sans bloc de suivi. */
export type NoFollowUp = undefined;

/** Un dessin qui se charge encore, a échoué, ou n'existe pas. */
export type NoDrawing = undefined;
