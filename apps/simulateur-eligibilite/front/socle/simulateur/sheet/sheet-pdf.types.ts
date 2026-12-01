// Ce qui traverse le port du PDF de la feuille (`sheet-pdf.port.ts`).

/** Une page de la feuille, photographiée : sa JPEG et sa hauteur en mm. */
export type PageImage = { jpeg: Uint8Array; height: number };
