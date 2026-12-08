// Les motifs que la DAP remplie coche : les fondements que les règles
// établissent, l'Engagement maternité, le seul motif de la demande d'examen à
// l'étranger, et l'avion ou le bateau avec ses cases, puis le mode terrestre
// qu'il laisse. Le reste de la DAP se vérifie dans `s3139h-rempli.test.ts`.

import { describe, expect, it } from "vitest";
import { CerfaDtoService } from "../../../../core/socle/cerfa";
import { markedStates, textsOn } from "../../../socle/cerfa/pdf-aplati";
import { DOCUMENTS } from "../documents-lies";
import type { ValeursDesCibles } from "../r2/traces-du-prescripteur";
import {
  DAP,
  donnees,
  EN_LIGNE_REGULIERE,
  ETRANGER,
  EXAMEN_DE_MATERNITE,
  gabarit,
  genere,
  Q38,
  type Reponses,
  TRAJET_MIXTE,
} from "./reponses-du-cerfa";

const VOLETS = [2, 3, 4];

describe("les motifs de la DAP", () => {
  it("cochent ensemble les fondements établis", async () => {
    const cibles = {
      cible_dap_motif_longue_distance: true,
      cible_dap_motif_serie: true,
      cible_dap_motif_camsp_cmpp: true,
    };

    expect(await marquees(DAP, cibles, "km")).toEqual(["Oui", "non", "camsp"]);
  });

  it("cochent l'Engagement maternité, Q3.8 répondue", async () => {
    const reponses: Reponses = { ...EXAMEN_DE_MATERNITE, ...Q38 };

    expect(await marquees(reponses, {}, "km")).toEqual(["engag"]);
  });

  // Depuis R31 (v10.2.1), l'étranger à examiner a toujours un motif : ici la
  // série (« non » est l'état de sa case dans le gabarit).
  it("cochent le seul motif établi du transport à l'étranger à examiner", async () => {
    expect(await marquees(ETRANGER, {}, "km")).toEqual(["non"]);
    expect(await marquees(ETRANGER, {}, "bat ou av")).toEqual([]);
  });
});

describe("le transport par avion ou bateau", () => {
  const AVION = {
    cible_dap_motif_avion_bateau: true,
    cible_personne_accompagnante: true,
    cible_hospitalisation_ou_seances_assimilees: true,
    cible_ald_juridiquement_qualifiante_3_ou_4_degres: true,
    cible_situation_at_mp: true,
  };
  const DATE_AT_MP: Reponses = { ...DAP, "Q3.6.1": "2026-08-12" };

  it.each([
    ["bat ou av", ["Oui"]],
    ["pers acc", ["Oui"]],
    ["sit", ["Oui", "non", "atmp"]],
  ])("coche « %s » : %j", async (champ, etats) => {
    expect(await marquees(DATE_AT_MP, AVION, champ)).toEqual(etats);
  });

  // Une fois sous l'avion ou le bateau, une fois sous le mode de transport.
  it.each(VOLETS)(
    "écrit deux fois la date de l'AT/MP sur la page %i",
    async (page) => {
      const pdf = await rempli(DATE_AT_MP, AVION);
      const ecrit = (await textsOn(pdf, page)).join("");

      expect(ecrit.split("12082026")).toHaveLength(3);
    },
  );

  // La recette du 19 novembre 2026 : la surveillance, le TAP et le fauteuil
  // établis en P1. Un champ natif porte les trois volets, pages 2 à 4.
  const RECETTE = {
    ...AVION,
    cible_mode_tap_ou_tpmr: true,
    cible_ambulance_surveillance_constante: true,
    cible_fauteuil_roulant: true,
  };
  const SANS_PARTIE_TERRESTRE: Reponses = {
    ...EN_LIGNE_REGULIERE,
    "Q3.6.1": "2026-08-12",
  };

  describe("sans partie terrestre", () => {
    it.each(["surv", "vsl", "faut adapt", "pat acc", "ald"])(
      "laisse « %s » vierge",
      async (champ) => {
        expect(await marquees(SANS_PARTIE_TERRESTRE, RECETTE, champ)).toEqual(
          [],
        );
      },
    );

    it.each([
      ["bat ou av", ["Oui"]],
      ["pers acc", ["Oui"]],
      ["sit", ["Oui", "non", "atmp"]],
    ])("coche « %s » : %j", async (champ, etats) => {
      expect(await marquees(SANS_PARTIE_TERRESTRE, RECETTE, champ)).toEqual(
        etats,
      );
    });

    it.each(VOLETS)(
      "écrit une seule fois la date de l'AT/MP sur la page %i",
      async (page) => {
        const pdf = await rempli(SANS_PARTIE_TERRESTRE, RECETTE);
        const ecrit = (await textsOn(pdf, page)).join("");

        expect(ecrit.split("12082026")).toHaveLength(2);
      },
    );
  });

  // Volet par volet : une marque absente d'un seul volet ne se cache pas
  // derrière celles des deux autres.
  it.each(
    ["surv", "vsl", "faut adapt"].flatMap((champ) =>
      VOLETS.map((page) => [champ, page] as const),
    ),
  )(
    "avec une partie terrestre, coche « %s » sur la page %i",
    async (champ, page) => {
      const mixte: Reponses = { ...TRAJET_MIXTE, "Q3.6.1": "2026-08-12" };

      expect(await marquees(mixte, RECETTE, champ, page)).toEqual(["Oui"]);
    },
  );
});

// ---- implémentation ----

// La DAP de ce parcours, remplie sur son gabarit.
function rempli(
  reponses: Reponses,
  cibles: ValeursDesCibles = {},
): Promise<Uint8Array> {
  const dto = CerfaDtoService.from(
    DOCUMENTS.S3139h.mapping,
    donnees(reponses, cibles),
  );
  return genere(DOCUMENTS.S3139h.cerfa, "S3139h", dto);
}

// Les états marqués de la case `champ`, sur la DAP de ce parcours : sur tous
// ses volets, ou sur la seule page `page` si elle est donnée.
async function marquees(
  reponses: Reponses,
  cibles: ValeursDesCibles,
  champ: string,
  page?: number,
): Promise<string[]> {
  const pdf = await rempli(reponses, cibles);
  return markedStates(await gabarit("S3139h"), pdf, champ, page);
}
