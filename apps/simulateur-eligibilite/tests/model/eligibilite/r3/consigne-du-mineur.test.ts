import { describe, expect, it } from "vitest";
import { CerfaDtoService } from "../../../../core/socle/cerfa";
import type { BoundCerfa, Overflowing } from "../../../../front/socle/cerfa";
import { generateCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { markedStates, textsOn } from "../../../socle/cerfa/pdf-aplati";
import { DOCUMENTS } from "../documents-lies";
import type { ValeursDesCibles } from "../r2/traces-du-prescripteur";
import { DAP, donnees, gabarit, PMT, type Reponses } from "./reponses-du-cerfa";

const MENTION =
  "Mineur nécessitant des soins prolongés en raison d’un handicap, d’une incapacité ou d’un accident";

const MINEUR = { cible_mineur_ald_non_exonerante_reconnue: true };
const ALD_A_100 = {
  cible_ald_juridiquement_qualifiante_3_ou_4_degres: true,
  cible_mineur_ald_non_exonerante_reconnue: false,
};
const SANS_AVION = { cible_dap_motif_avion_bateau: false };
const SERIE = {
  ...SANS_AVION,
  cible_dap_motif_serie: true,
  cible_dap_motif_longue_distance: false,
};

type Support = {
  readonly nom: string;
  readonly cerfa: BoundCerfa;
  readonly reponses: Reponses;
  readonly cibles: ValeursDesCibles;
  readonly case: string;
  readonly etat: string;
  readonly volets: readonly number[];
  readonly medical: number;
};

const LA_PMT: Support = {
  ...{ nom: "S3138g", cerfa: DOCUMENTS.S3138g, reponses: PMT, cibles: {} },
  ...{ case: "ALD exo", etat: "NON", volets: [3, 4], medical: 3 },
};
const LA_DAP: Support = {
  ...{ nom: "S3139h", cerfa: DOCUMENTS.S3139h, reponses: DAP, cibles: SERIE },
  ...{ case: "sit", etat: "ald", volets: [2, 3, 4], medical: 2 },
};
const SUPPORTS = [LA_PMT, LA_DAP];

const VOLETS = SUPPORTS.flatMap((support) =>
  support.volets.map((page) => [support.nom, page, support] as const),
);

describe("le mineur reconnu en soins prolongés", () => {
  it.each(VOLETS)(
    "%s : coche « ALD non exonérante » sur la page %i",
    async (_nom, page, support) => {
      const { pdf } = await rempli(support, MINEUR);

      expect(await marquees(support, pdf, support.case, page)).toEqual([
        support.etat,
      ]);
    },
  );

  it.each(SUPPORTS)(
    "$nom : met la mention une fois dans le texte médical à réécrire, sur aucun autre volet",
    async (support) => {
      const { pdf, overflowing } = await rempli(support, MINEUR);

      const [cellule] = overflowing;
      expect(cellule?.entry).toBe("elements_medicaux");
      expect(cellule?.text.split(MENTION)).toHaveLength(2);
      for (const page of support.volets.filter((p) => p !== support.medical))
        expect(await mentions(pdf, page)).toBe(0);
    },
  );
});

describe("la DAP du mineur reconnu", () => {
  it.each([
    ["en série", SERIE, ["non"]],
    ["à plus de 150 km", SANS_AVION, ["Oui"]],
  ] as const)("%s, garde son motif : %j", async (_cas, cibles, etats) => {
    const { pdf } = await rempli({ ...LA_DAP, cibles }, MINEUR);

    expect(await marquees(LA_DAP, pdf, "km")).toEqual(etats);
  });

  it("ne coche ni avion ni bateau, ni la personne accompagnante", async () => {
    const { pdf } = await rempli(LA_DAP, MINEUR);

    expect(await marquees(LA_DAP, pdf, "bat ou av")).toEqual([]);
    expect(await marquees(LA_DAP, pdf, "pers acc")).toEqual([]);
    expect(await marquees(LA_DAP, pdf, "sit")).toEqual(["ald"]);
  });
});

describe("hors du mineur reconnu", () => {
  it.each([
    ["S3138g", "sans le cas 8 de Q1.3", LA_PMT, {}, []],
    ["S3139h", "sans le cas 8 de Q1.3", LA_DAP, {}, []],
    ["S3138g", "avec une ALD à 100 %", LA_PMT, ALD_A_100, ["OUI"]],
    ["S3139h", "avec une ALD à 100 %", LA_DAP, ALD_A_100, []],
  ] as const)(
    "%s, %s : ni sa case ni sa mention",
    async (_nom, _cas, support, cibles, etats) => {
      const { pdf } = await rempli(support, cibles);

      expect(await marquees(support, pdf, support.case)).toEqual(etats);
      expect(await mentions(pdf, support.medical)).toBe(0);
    },
  );
});

async function rempli(
  { nom, cerfa, reponses, cibles }: Support,
  choisies: ValeursDesCibles,
): Promise<{ pdf: Uint8Array; overflowing: readonly Overflowing[] }> {
  const dto = CerfaDtoService.from(
    cerfa.mapping,
    donnees(reponses, { ...cibles, ...choisies }),
  );
  const depuisLeDisque = { ...cerfa.cerfa, template: () => gabarit(nom) };
  const genere = await generateCerfa(depuisLeDisque, dto);
  const pdf = new Uint8Array(await genere.pdf.arrayBuffer());
  return { pdf, overflowing: genere.overflowing };
}

async function marquees(
  support: Support,
  pdf: Uint8Array,
  champ: string,
  page?: number,
): Promise<string[]> {
  return markedStates(await gabarit(support.nom), pdf, champ, page);
}

async function mentions(pdf: Uint8Array, page: number): Promise<number> {
  const ecrit = (await textsOn(pdf, page)).join(" ").replaceAll("\x92", "’");
  return ecrit.split(MENTION).length - 1;
}
