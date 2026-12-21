import { describe, expect, it } from "vitest";
import { FieldDateService } from "../../../../front/socle/cerfa/pdf-lib/field-date.service";
import { FillTheFormService } from "../../../../front/socle/cerfa/pdf-lib/fill-the-form.service";
import { TEXT_SIZES } from "../../../../front/socle/cerfa/text-sizes.constants";
import {
  drawnSizesOf,
  fontSizeOf,
  isMultilineIn,
  readBack,
  statesOf,
  testForm,
  withWidgetFontSize,
} from "../test-form";

const LONG = "Un motif médical beaucoup trop long pour ce cadre. ".repeat(8);
const MOYEN = "Clinique des Alpes, 12 avenue Victor Hugo, 38000 Grenoble";
const AU_PLANCHER =
  "Centre hospitalier des Alpes, 12 avenue Victor Hugo, 38000 Grenoble";
const SUR_DEUX_LIGNES =
  "Centre hospitalier universitaire des Alpes, 12 avenue Victor Hugo, 38000 Grenoble";
const SUR_TROIS_LIGNES =
  "EHPAD, Résidence Les Jardins du Lac, 125 avenue du Général de Gaulle, bâtiment B, 2e étage, 38120 Saint-Égrève";

const WIDGET_NIR = { gauche: 19.5, bas: 346.5 };
const MARGE_DU_TEXTE_DU_WIDGET_NIR = 2;

const remplir = async (...args: Parameters<typeof FillTheFormService.fill>) => {
  const filled = await FillTheFormService.fill(...args);
  return { ...filled, read: await readBack(filled.pdf) };
};

describe("fillCerfa", () => {
  it("écrit textes et cases, et les valeurs survivent à une relecture", async () => {
    const template = await testForm();
    const [state] = await statesOf(template, "ald");

    const { read } = await remplir(template, [
      { field: "nom", text: "DUPONT Marie" },
      { field: "ald", checked: state as string },
    ]);

    expect(read).toEqual({ nom: "DUPONT Marie", ald: `/${state}` });
  });

  it("écrit un texte qui tient à la taille visée par la configuration", async () => {
    const { pdf } = await FillTheFormService.fill(await testForm(), [
      { field: "nom", text: "DUPONT Marie" },
    ]);

    expect(await fontSizeOf(pdf, "nom")).toBe(TEXT_SIZES.target);
  });

  it("dessine chaque volet à la taille du champ, même si son widget en déclare une autre", async () => {
    const template = await withWidgetFontSize(await testForm(), "adresse", 14);

    const { pdf } = await FillTheFormService.fill(template, [
      {
        field: "adresse",
        text: "Clinique des Alpes, 12 avenue Victor Hugo, Grenoble",
      },
    ]);

    expect(await drawnSizesOf(pdf, "adresse")).toEqual([
      TEXT_SIZES.reduced,
      TEXT_SIZES.reduced,
    ]);
  });

  it("refuse un état d'export que la case ne sait pas rendre", async () => {
    const template = await testForm();
    await expect(
      FillTheFormService.fill(template, [{ field: "ald", checked: "OUI" }]),
    ).rejects.toThrow("ne connaît pas l'état « /OUI »");
  });

  it("refuse d'écrire un texte dans une case, et inversement", async () => {
    const template = await testForm();
    await expect(
      FillTheFormService.fill(template, [{ field: "ald", text: "oui" }]),
    ).rejects.toThrow("n'est pas un champ texte");
    await expect(
      FillTheFormService.fill(template, [{ field: "nom", checked: "Yes" }]),
    ).rejects.toThrow("n'est pas une case à cocher");
  });

  it("aplatit sur une ligne les champs qui n'en montrent qu'une", async () => {
    const { read } = await remplir(
      await testForm(),
      [{ field: "nom", text: "1 rue du Départ\n75001 Paris" }],
      { singleLineFields: ["nom"] },
    );
    expect(read).toEqual({ nom: "1 rue du Départ - 75001 Paris" });
  });
});

describe("un texte strict", () => {
  const MULTILIGNE = { size: TEXT_SIZES.target, oneLine: false };

  it("s'écrit à la taille visée, en multiligne, quand il tient", async () => {
    const { pdf, read, overflowing } = await remplir(await testForm(), [
      { field: "motif", text: "Dialyse.", strict: MULTILIGNE },
    ]);

    expect(read).toEqual({ motif: "Dialyse." });
    expect(overflowing).toEqual([]);
    expect(await isMultilineIn(pdf, "motif")).toBe(true);
    expect(await fontSizeOf(pdf, "motif")).toBe(TEXT_SIZES.target);
  });

  it("n'écrit que son plus long début qui tient, à la taille visée, et le dit", async () => {
    const { pdf, read, overflowing, overflows } = await remplir(
      await testForm(),
      [{ field: "motif", text: LONG, strict: MULTILIGNE }],
    );

    const [deborde] = overflowing;
    expect(deborde?.field).toBe("motif");
    expect(read.motif).toBe(
      Array.from(LONG).slice(0, deborde?.maximum).join(""),
    );
    expect(overflows).toEqual([]);
    expect(await fontSizeOf(pdf, "motif")).toBe(TEXT_SIZES.target);
  });
});

describe("un texte trop long pour son cadre", () => {
  it("s'écrit à la taille réduite s'il n'y tient qu'à elle", async () => {
    const { pdf } = await FillTheFormService.fill(await testForm(), [
      {
        field: "nom",
        text: "Clinique des Alpes, 12 avenue Victor Hugo, Grenoble",
      },
    ]);

    expect(await fontSizeOf(pdf, "nom")).toBe(TEXT_SIZES.reduced);
  });

  it("rapetisse sous la taille réduite jusqu'à tenir dans son cadre", async () => {
    const { pdf, read, overflows } = await remplir(await testForm(), [
      { field: "nom", text: MOYEN },
    ]);

    expect(read).toEqual({ nom: MOYEN });
    expect(overflows).toEqual([]);
    expect(await fontSizeOf(pdf, "nom")).toBeLessThan(TEXT_SIZES.reduced);
    expect(await fontSizeOf(pdf, "nom")).toBeGreaterThan(TEXT_SIZES.floor);
  });

  it("rapetisse jusqu'au plancher, pas en dessous", async () => {
    const { pdf, read } = await remplir(await testForm(), [
      { field: "nom", text: AU_PLANCHER },
    ]);

    expect(read).toEqual({ nom: AU_PLANCHER });
    expect(await fontSizeOf(pdf, "nom")).toBe(TEXT_SIZES.floor);
  });

  it("se dessine sous son cadre à la taille réduite plutôt que sous le plancher", async () => {
    const { read, overflows } = await remplir(await testForm(), [
      { field: "nom", text: SUR_DEUX_LIGNES },
    ]);

    expect(read).toEqual({});
    expect(overflows).toMatchObject([
      { text: SUR_DEUX_LIGNES, size: TEXT_SIZES.reduced },
    ]);
  });

  it("se dessine sous son cadre à la taille où il en reste près, jusqu'au plancher", async () => {
    const { read, overflows } = await remplir(await testForm(), [
      { field: "nom", text: SUR_TROIS_LIGNES },
    ]);

    expect(read).toEqual({});
    expect(overflows[0]?.size).toBeLessThan(TEXT_SIZES.reduced);
    expect(overflows[0]?.size).toBeGreaterThanOrEqual(TEXT_SIZES.floor);
  });

  it("descend sous le plancher plutôt que de déborder de plus d'une ligne", async () => {
    const { pdf, read, overflows } = await remplir(await testForm(), [
      { field: "nom", text: LONG },
    ]);

    expect(read).toEqual({ nom: LONG });
    expect(overflows).toEqual([]);
    expect(await fontSizeOf(pdf, "nom")).toBeLessThan(TEXT_SIZES.floor);
  });

  it("rapetisse de même sur chacun de ses volets", async () => {
    const { pdf } = await FillTheFormService.fill(await testForm(), [
      { field: "adresse", text: MOYEN },
    ]);

    const [premier, second] = await drawnSizesOf(pdf, "adresse");
    expect(premier).toBeLessThan(TEXT_SIZES.reduced);
    expect(second).toBe(premier);
  });

  it("se dessine sous le haut de son cadre quand il dépasse la limite du champ", async () => {
    const { read, overflows } = await remplir(await testForm(), [
      { field: "nir", text: "26501751160051" },
    ]);

    expect(read).toEqual({});
    expect(overflows).toEqual([
      {
        text: "26501751160051",
        size: TEXT_SIZES.reduced,
        at: {
          page: 1,
          x: WIDGET_NIR.gauche + MARGE_DU_TEXTE_DU_WIDGET_NIR,
          y: expect.any(Number),
          width: 197,
        },
      },
    ]);
    expect(overflows[0]?.at.y).toBeLessThan(
      WIDGET_NIR.bas - MARGE_DU_TEXTE_DU_WIDGET_NIR,
    );
  });

  it("descend sous la taille réduite plutôt que de sortir de la page", async () => {
    const { overflows } = await remplir(await testForm(), [
      { field: "nir", text: LONG.repeat(5) },
    ]);

    expect(overflows[0]?.size).toBeLessThan(TEXT_SIZES.reduced);
    expect(overflows[0]?.size).toBeGreaterThan(TEXT_SIZES.floor);
  });

  it("s'écrit au plancher, même s'il sort de la page", async () => {
    const { overflows } = await remplir(await testForm(), [
      { field: "nir", text: LONG.repeat(10) },
    ]);

    expect(overflows[0]?.size).toBe(TEXT_SIZES.floor);
  });
});

describe("un texte au-delà de la longueur native de son champ", () => {
  const CINQUANTE_CINQ =
    "Le Goff Martin Anne-Claire, 55 caractères comptés ici !";

  it("s'écrit en entier sur chacun de ses volets quand le champ le déclare", async () => {
    const { pdf, read, overflows } = await remplir(
      await testForm(),
      [{ field: "beneficiaire", text: CINQUANTE_CINQ }],
      { beyondMaxLengthFields: ["beneficiaire"] },
    );

    const sizes = await drawnSizesOf(pdf, "beneficiaire");
    expect(read).toEqual({ beneficiaire: CINQUANTE_CINQ });
    expect(overflows).toEqual([]);
    expect(sizes).toHaveLength(2);
    expect(sizes[0]).toBeGreaterThan(0);
    expect(sizes[1]).toBe(sizes[0]);
  });

  it("se dessine sous son cadre sur chacun de ses volets sans l'option", async () => {
    const { read, overflows } = await remplir(await testForm(), [
      { field: "beneficiaire", text: CINQUANTE_CINQ },
    ]);

    expect(read).toEqual({});
    expect(overflows).toHaveLength(2);
    expect(overflows.map(({ text }) => text)).toEqual([
      CINQUANTE_CINQ,
      CINQUANTE_CINQ,
    ]);
  });
});

describe("date sur un champ peigné", () => {
  it("s'écrit sans séparateur sur huit cases, avec sur dix", () => {
    expect(FieldDateService.format("2026-10-06", 8)).toBe("06102026");
    expect(FieldDateService.format("2026-10-06", 10)).toBe("06/10/2026");
  });

  it("s'écrit selon les cases du champ qui la reçoit", async () => {
    const { read } = await remplir(
      await testForm(),
      [
        { field: "naissance", text: "2026-10-06" },
        { field: "echeance", text: "2026-10-06" },
      ],
      { dateFields: ["naissance", "echeance"] },
    );

    expect(read).toMatchObject({
      naissance: "06102026",
      echeance: "06/10/2026",
    });
  });

  it("rend telle quelle une valeur qui n'est pas une date ISO", () => {
    expect(FieldDateService.format("", 8)).toBe("");
  });
});
