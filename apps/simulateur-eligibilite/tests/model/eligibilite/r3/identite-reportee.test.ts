import { describe, expect, it } from "vitest";
import type { CerfaDto } from "../../../../core/socle/cerfa";
import { CerfaDtoService } from "../../../../core/socle/cerfa";
import { PREVIEW_MARK } from "../../../socle/cerfa/generer-le-cerfa";
import { drawnOn, textsIn, textsOn } from "../../../socle/cerfa/pdf-aplati";
import { DOCUMENTS } from "../documents-lies";
import {
  DAP,
  donnees,
  gabarit,
  genere,
  PERMISSIONS,
  PMT,
  type Reponses,
} from "./reponses-du-cerfa";

type Support = keyof typeof DOCUMENTS;

const CAS = [
  {
    support: "S3138g",
    champ: "N et P bénéficiaire",
    pages: [3, 4],
    reponses: PMT,
    fileName: "prescription-medicale-de-transport",
    assure: "N et P assuré",
  },
  {
    support: "S3139h",
    champ: "n et p",
    pages: [2, 3, 4],
    reponses: DAP,
    fileName: "demande-d-accord-prealable",
    assure: "n et p ass",
  },
  {
    support: "S3141",
    champ: "nom ben",
    pages: [2],
    reponses: PERMISSIONS,
    fileName: "prescription-de-permission-de-sortie",
    assure: "nom ass",
  },
] as const;

const IDENTITE_55 = "Le Goff Martin Anne-Claire, 55 caractères comptés ici !";

describe("l'identité du bénéficiaire reportée sur les Cerfa", () => {
  it.each(CAS)(
    "écrit le nom, le nom d'usage et le prénom sur chaque volet du $support, puis sans le nom d'usage",
    async ({ support, champ, pages, reponses }) => {
      const avecUsage = await rempli(
        support,
        reponses,
        "Le Goff Martin Anne-Claire",
      );
      const sansUsage = await rempli(support, reponses, "Le Goff Anne-Claire");

      expect(await textsIn(await gabarit(support), avecUsage, champ)).toEqual(
        pages.map(() => "Le Goff Martin Anne-Claire"),
      );
      expect(await textsIn(await gabarit(support), sansUsage, champ)).toEqual(
        pages.map(() => "Le Goff Anne-Claire"),
      );
      for (const page of pages) {
        expect((await textsOn(avecUsage, page)).join(" ")).toContain(
          "Le Goff Martin Anne-Claire",
        );
        expect((await textsOn(sansUsage, page)).join(" ")).toContain(
          "Le Goff Anne-Claire",
        );
      }
    },
  );

  it.each(CAS)(
    "garde accents, apostrophe, traits d'union et espaces internes sur le $support",
    async ({ support, champ, pages, reponses }) => {
      const identite = "Lefèvre-D'Aubigné d’Origny de la Tour Éléonore-Marie";
      const pdf = await rempli(support, reponses, identite);

      expect(await textsIn(await gabarit(support), pdf, champ)).toEqual(
        pages.map(() => identite),
      );
    },
  );

  it("écrit en entier une identité de 55 caractères sur les pages 3 et 4 de la PMT", async () => {
    const { support, champ, reponses } = CAS[0];
    const pdf = await rempli(support, reponses, IDENTITE_55);
    const { texts } = await drawnOn(pdf);

    expect(await textsIn(await gabarit(support), pdf, champ)).toEqual([
      IDENTITE_55,
      IDENTITE_55,
    ]);
    for (const page of [3, 4])
      expect((await textsOn(pdf, page)).join(" ")).toContain(IDENTITE_55);
    expect(texts).not.toContain(PREVIEW_MARK);
  });

  it.each(CAS)(
    "laisse le cadre de l'assuré distinct vide sur le $support",
    async ({ support, reponses, assure }) => {
      const pdf = await rempli(support, reponses, "Le Goff Martin Anne-Claire");

      expect(await textsIn(await gabarit(support), pdf, assure)).toEqual([]);
    },
  );

  it.each(CAS)(
    "garde un nom de fichier fixe sur le $support, sans l'identité",
    async ({ support, fileName }) => {
      expect(DOCUMENTS[support].cerfa.fileName).toBe(fileName);
      expect(DOCUMENTS[support].cerfa.fileName).not.toContain("Le Goff");
    },
  );

  it("documente le comportement du socle sur un caractère hors de la police des cerfa", async () => {
    const { support, champ, reponses } = CAS[0];
    const pdf = await rempli(support, reponses, "Łukasz Kowalski");

    expect(await textsIn(await gabarit(support), pdf, champ)).toEqual([
      "?ukasz Kowalski",
      "?ukasz Kowalski",
    ]);
  });
});

async function rempli(
  support: Support,
  reponses: Reponses,
  identite: string,
): Promise<Uint8Array> {
  const dto = CerfaDtoService.from(
    DOCUMENTS[support].mapping,
    donnees(reponses),
  );
  return genere(DOCUMENTS[support].cerfa, support, avecIdentite(dto, identite));
}

function avecIdentite(dto: CerfaDto, identite: string): CerfaDto {
  return {
    ...dto,
    fields: { ...dto.fields, beneficiaire_nom_prenom: identite },
  };
}
