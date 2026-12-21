import { describe, expect, it } from "vitest";
import { CerfaFactory } from "../../../front/socle/cerfa/cerfa.factory";
import type { Cerfa } from "../../../front/socle/cerfa/cerfa.types";
import { PdfFileName } from "../../../front/socle/cerfa/pdf/pdf-file-name.vo";
import { generateCerfa, PREVIEW_MARK } from "./generer-le-cerfa";
import { drawnOn, markedStates, textsOn } from "./pdf-aplati";
import { statesOf, testForm } from "./test-form";

const { at, box, date, drawnBox, strictText, text, onOneLine } = CerfaFactory;

type Fiche = {
  fields: {
    nom?: string;
    motif?: string;
    beneficiaire?: string;
    en_ald?: boolean;
    avec_lait?: boolean;
    avec_sucre?: boolean;
    avec_citron?: boolean;
    echeance?: string;
  };
  drawings: { remarque?: string; consigne?: string };
};

const template = testForm();

async function fiche(): Promise<Cerfa<Fiche>> {
  const [ald] = await statesOf(await template, "ald");
  return {
    template: () => template,
    fileName: "fiche",
    fields: {
      nom: text("nom"),
      motif: strictText("motif", "Motif"),
      beneficiaire: text("beneficiaire", { beyondMaxLength: true }),
      en_ald: box("ald", ald ?? ""),
      avec_lait: drawnBox("acc", "lait"),
      avec_sucre: drawnBox("acc", "sucre"),
      avec_citron: drawnBox("acc", "citron"),
      echeance: date("echeance"),
    },
    drawings: {
      remarque: at(
        { page: 1, x: 20, y: 100, width: 300 },
        { page: 2, x: 20, y: 100, width: 300 },
      ),
      consigne: onOneLine(at({ page: 1, x: 20, y: 60, width: 170 })),
    },
  };
}

const pdfDe = async (pdf: Blob) => new Uint8Array(await pdf.arrayBuffer());

const generer = async (dto: Fiche) =>
  pdfDe((await generateCerfa(await fiche(), dto)).pdf);

const LONG = "Un motif médical beaucoup trop long pour ce cadre. ".repeat(4);

describe("générer un cerfa", () => {
  it("le remplit d'après son DTO, puis l'aplatit", async () => {
    const pdf = await generer({
      fields: { nom: "Dupont", motif: "Dialyse" },
      drawings: {},
    });

    expect(await drawnOn(pdf)).toEqual({
      fields: 0,
      texts: expect.arrayContaining(["Dupont", "Dialyse"]),
    });
  });

  it("laisse vide une entrée absente, vide ou fausse", async () => {
    const pdf = await generer({
      fields: { nom: "", en_ald: false },
      drawings: { remarque: "" },
    });

    expect((await drawnOn(pdf)).texts).toEqual([]);
    expect(await markedStates(await template, pdf, "acc")).toEqual([]);
  });

  it("coche chaque widget d'un champ selon l'état qu'il sait rendre, sans que `PDFCheckBox.check()` ne choisisse le premier", async () => {
    const pdf = await generer({
      fields: { avec_lait: true, avec_citron: true },
      drawings: {},
    });

    expect(await markedStates(await template, pdf, "acc")).toEqual([
      "lait",
      "citron",
    ]);
  });

  it("coche une case seule dans son champ", async () => {
    const pdf = await generer({ fields: { en_ald: true }, drawings: {} });

    expect(await markedStates(await template, pdf, "ald")).toEqual(
      await statesOf(await template, "ald"),
    );
  });

  it("refuse de marquer un état que la case ne connaît pas", async () => {
    const cerfa = await fiche();
    const fautive = {
      ...cerfa,
      fields: { ...cerfa.fields, avec_lait: drawnBox("acc", "Lait") },
    };

    await expect(
      generateCerfa(fautive, { fields: { avec_lait: true }, drawings: {} }),
    ).rejects.toThrow("« acc » ne connaît pas l'état « /Lait »");
  });

  it("écrit une date au format de son champ", async () => {
    const pdf = await generer({
      fields: { echeance: "2026-10-06" },
      drawings: {},
    });

    expect((await drawnOn(pdf)).texts).toEqual(["06/10/2026"]);
  });

  it("dessine un texte là où le gabarit n'a pas de champ", async () => {
    const pdf = await generer({
      fields: {},
      drawings: { remarque: "Sans mousse." },
    });

    expect(await textsOn(pdf, 1)).toEqual(["Sans mousse."]);
  });

  it("dessine ce texte sur chaque volet qui le porte", async () => {
    const pdf = await generer({
      fields: {},
      drawings: { remarque: "Sans mousse." },
    });

    expect(await textsOn(pdf, 2)).toEqual(["Sans mousse."]);
  });

  it("garde sur une ligne, en rapetissant, le texte qui doit y tenir", async () => {
    const consigne = "Sans mousse, lait à part, sucre en morceaux, citron.";

    const pdf = await generer({ fields: {}, drawings: { consigne } });

    expect(await textsOn(pdf, 1)).toEqual([consigne]);
  });

  it("passe à la ligne au plancher, plutôt que de rien couper", async () => {
    const consigne =
      "Sans mousse, lait à part, sucre en morceaux, citron. ".repeat(2);

    const pdf = await generer({ fields: {}, drawings: { consigne } });

    const lignes = await textsOn(pdf, 1);
    expect(lignes.length).toBeGreaterThan(1);
    expect(lignes.map((ligne) => ligne.trim()).join(" ")).toBe(consigne.trim());
  });

  it("écrit un texte strict qui tient, sans marque d'aperçu", async () => {
    const genere = await generateCerfa(await fiche(), {
      fields: { motif: "Dialyse." },
      drawings: {},
    });

    const { texts } = await drawnOn(await pdfDe(genere.pdf));
    expect(genere.overflowing).toEqual([]);
    expect(texts).toContain("Dialyse.");
    expect(texts).not.toContain(PREVIEW_MARK);
  });

  it("signale un texte strict qui déborde, avec son maximum, et n'en écrit que le début", async () => {
    const genere = await generateCerfa(await fiche(), {
      fields: { motif: LONG },
      drawings: {},
    });

    const [deborde] = genere.overflowing;
    const { texts } = await drawnOn(await pdfDe(genere.pdf));
    expect(deborde).toMatchObject({
      entry: "motif",
      label: "Motif",
      text: LONG,
    });
    expect(deborde?.maximum).toBeGreaterThan(0);
    expect(deborde?.maximum).toBeLessThan(Array.from(LONG).length);
    expect(texts.join(" ")).toContain(LONG.slice(0, deborde?.maximum).trim());
    expect(texts).toContain(PREVIEW_MARK);
  });

  it("marque l'aperçu demandé, même quand tout tient", async () => {
    const genere = await generateCerfa(
      await fiche(),
      { fields: { motif: "Dialyse." }, drawings: {} },
      { preview: true },
    );

    expect((await drawnOn(await pdfDe(genere.pdf))).texts).toContain(
      PREVIEW_MARK,
    );
  });

  it("écrit en entier, sur plusieurs lignes de son cadre, un texte qui n'y tient pas", async () => {
    const pdf = await generer({ fields: { nom: LONG }, drawings: {} });

    const { fields, texts } = await drawnOn(pdf);
    expect(fields).toBe(0);
    expect(texts.length).toBeGreaterThan(1);
    expect(texts.map((line) => line.trim()).join(" ")).toBe(LONG.trim());
  });

  it("écrit en entier un champ déclaré au-delà de sa longueur native", async () => {
    const CINQUANTE_CINQ =
      "Le Goff Martin Anne-Claire, 55 caractères comptés ici !";

    const pdf = await generer({
      fields: { beneficiaire: CINQUANTE_CINQ },
      drawings: {},
    });

    const { texts } = await drawnOn(pdf);
    expect(texts.join(" ").replace(/\s+/g, " ")).toContain(CINQUANTE_CINQ);
  });

  it("date le nom du fichier au jour de Paris", () => {
    expect(
      new PdfFileName("fiche", new Date("2026-10-14T23:30:00Z")).value,
    ).toBe("fiche-2026-10-15.pdf");
  });
});
