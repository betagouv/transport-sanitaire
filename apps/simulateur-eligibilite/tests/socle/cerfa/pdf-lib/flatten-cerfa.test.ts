import { describe, expect, it } from "vitest";
import { FillTheFormService } from "../../../../front/socle/cerfa/pdf-lib/fill-the-form.service";
import { FlattenTheFormService } from "../../../../front/socle/cerfa/pdf-lib/flatten-the-form.service";
import { drawnOn, markedStates } from "../pdf-aplati";
import { testForm, withoutOffAppearance } from "../test-form";

describe("flattenCerfa", () => {
  it("ne laisse aucun champ, et garde chaque valeur écrite", async () => {
    const filled = await FillTheFormService.fill(await testForm(), [
      { field: "nom", text: "DUPONT Marie" },
      { field: "motif", text: "Dialyse en centre." },
    ]);

    const { pdf } = await FlattenTheFormService.flatten(filled.pdf);

    expect(await drawnOn(pdf)).toEqual({
      fields: 0,
      texts: expect.arrayContaining(["DUPONT Marie", "Dialyse en centre."]),
    });
  });

  it("dessine une case cochée de l'apparence du gabarit, sans que pdf-lib ne redessine la case", async () => {
    const template = await withoutOffAppearance(await testForm(), "acc");
    const filled = await FillTheFormService.fill(template, [
      { field: "acc", checked: "sucre" },
    ]);

    const { pdf } = await FlattenTheFormService.flatten(filled.pdf);

    expect(await markedStates(template, pdf, "acc")).toEqual(["sucre"]);
  });
});
