// Le chargement à la demande des pièces de `pdf-lib` : un raté ne condamne pas
// les générations suivantes.

import { describe, expect, it, vi } from "vitest";
import { PdfLibCerfaAdapter } from "../../../../front/socle/cerfa/pdf-lib/pdf-lib-cerfa.adapter";

type Charger = NonNullable<ConstructorParameters<typeof PdfLibCerfaAdapter>[0]>;

describe("les pièces du PDF du cerfa", () => {
  it("se rechargent à la génération suivante quand leur chargement a raté", async () => {
    const mesures = new Map();
    const pieces = {
      MeasureStrictTextsService: { lineMeasurersOf: () => mesures },
    } as unknown as Awaited<ReturnType<Charger>>;
    const charger = vi
      .fn<Charger>()
      .mockRejectedValueOnce(new Error("réseau coupé"))
      .mockResolvedValue(pieces);
    const pdf = new PdfLibCerfaAdapter(charger);

    await expect(pdf.lineMeasurers([])).rejects.toThrow("réseau coupé");

    await expect(pdf.lineMeasurers([])).resolves.toBe(mesures);
  });
});
