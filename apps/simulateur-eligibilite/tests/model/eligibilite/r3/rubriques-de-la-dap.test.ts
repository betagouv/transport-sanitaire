// Les rubriques propres à la DAP : ses motifs d'accord préalable, la
// situation d'un transport par avion ou bateau de ligne, et son mode hormis
// l'avion ou le bateau. Des réponses d'un
// parcours complet et les cibles figées au verrou, les cellules qu'elles
// donnent. « Sources et cases » de `COMPLETION_DOCUMENTS.md` et
// `mapping_documents.json`, en v10.1.3.

import { describe, expect, it } from "vitest";
import { AVION_OU_BATEAU } from "../../../../core/models/eligibilite/r3/rubriques/avion-ou-bateau.rubrique";
import { LIENS } from "../../../../core/models/eligibilite/r3/rubriques/liens.rubrique";
import { MODE } from "../../../../core/models/eligibilite/r3/rubriques/mode.rubrique";
import { MODE_DE_LA_DAP } from "../../../../core/models/eligibilite/r3/rubriques/mode-de-la-dap.rubrique";
import { MOTIFS_DE_LA_DAP } from "../../../../core/models/eligibilite/r3/rubriques/motifs-de-la-dap.rubrique";
import {
  cellules,
  DAP,
  EN_LIGNE_REGULIERE,
  ETRANGER,
  type Reponses,
  TRAJET_MIXTE,
} from "./reponses-du-cerfa";

const SANS_MOTIF = {
  cible_dap_motif_longue_distance: false,
  cible_dap_motif_serie: false,
  cible_dap_motif_camsp_cmpp: false,
  cible_dap_motif_engagement_maternite: false,
  cible_dap_motif_avion_bateau: false,
};

describe("les motifs de la DAP", () => {
  it("cochent la longue distance du parcours", () => {
    expect(cellules(MOTIFS_DE_LA_DAP, DAP)).toEqual({
      longue_distance: true,
      serie: false,
      camsp_cmpp: false,
      engagement_maternite: false,
      avion_bateau: false,
    });
  });

  it("cochent ensemble tous les fondements établis", () => {
    const cibles = {
      cible_dap_motif_longue_distance: true,
      cible_dap_motif_serie: true,
      cible_dap_motif_camsp_cmpp: true,
      cible_dap_motif_engagement_maternite: true,
      cible_dap_motif_avion_bateau: true,
    };

    expect(Object.values(cellules(MOTIFS_DE_LA_DAP, DAP, cibles))).toEqual([
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  // Depuis R31 (v10.2.1), l'étranger à examiner a toujours un motif : sans
  // lui, il va vers la caisse. Le seul motif établi, ici la série, est coché.
  it("cochent le seul motif établi du transport à l'étranger à examiner", () => {
    expect(cellules(MOTIFS_DE_LA_DAP, ETRANGER)).toEqual({
      longue_distance: false,
      serie: true,
      camsp_cmpp: false,
      engagement_maternite: false,
      avion_bateau: false,
    });
  });
});

describe("la situation d'un transport par avion ou bateau", () => {
  const AVION = {
    cible_dap_motif_avion_bateau: true,
    cible_personne_accompagnante: true,
    cible_hospitalisation_ou_seances_assimilees: true,
    cible_ald_juridiquement_qualifiante_3_ou_4_degres: true,
    cible_situation_at_mp: true,
  };
  const DATE_AT_MP: Reponses = { ...DAP, "Q3.6.1": "2026-08-12" };

  it("reprend l'accompagnant de P1 et les motifs établis, avec la date de Q3.6.1", () => {
    expect(cellules(AVION_OU_BATEAU, DATE_AT_MP, AVION)).toEqual({
      air_accompagnant: true,
      air_hospitalisation: true,
      air_ald_exo: true,
      air_ald_non_exo: false,
      air_atmp: true,
      air_atmp_date: "2026-08-12",
    });
  });

  it("sans avion ni bateau, ne coche rien", () => {
    const cibles = { ...AVION, cible_dap_motif_avion_bateau: false };

    expect(cellules(AVION_OU_BATEAU, DATE_AT_MP, cibles)).toEqual({
      air_accompagnant: false,
      air_hospitalisation: false,
      air_ald_exo: false,
      air_ald_non_exo: false,
      air_atmp: false,
      air_atmp_date: undefined,
    });
  });

  it("coche « ALD non exonérante » pour le mineur reconnu, même sans avion ni bateau", () => {
    const cibles = {
      ...SANS_MOTIF,
      cible_ald_juridiquement_qualifiante_3_ou_4_degres: false,
      cible_mineur_ald_non_exonerante_reconnue: true,
    };

    expect(cellules(AVION_OU_BATEAU, DAP, cibles)).toMatchObject({
      air_ald_exo: false,
      air_ald_non_exo: true,
    });
  });
});

// La recette du 19 novembre 2026 : la surveillance et le fauteuil établis en
// P1, l'accompagnant, l'ALD et l'AT/MP avec sa date.
describe("le mode de la DAP, hormis l'avion ou le bateau", () => {
  const CRITERES = {
    cible_mode_tap_ou_tpmr: true,
    cible_ambulance_surveillance_constante: true,
    cible_fauteuil_roulant: true,
    cible_personne_accompagnante: true,
    cible_ald_juridiquement_qualifiante_3_ou_4_degres: true,
    cible_situation_at_mp: true,
  };
  const DATE_AT_MP: Reponses = { "Q3.6.1": "2026-08-12" };

  it("sans partie terrestre, laisse chaque case vide", () => {
    const reponses = { ...EN_LIGNE_REGULIERE, ...DATE_AT_MP };

    expect(cellules(MODE_DE_LA_DAP, reponses, CRITERES)).toEqual({
      mode_tap_ou_tpmr: false,
      mode_individual: false,
      mode_public: false,
      ambulance_position_allongee_demi_assise: false,
      ambulance_surveillance_constante: false,
      ambulance_oxygene: false,
      ambulance_brancardage_portage: false,
      ambulance_isolement_asepsie: false,
      partage_incompatible: false,
      fauteuil: false,
      accompagnant: false,
      lien_ald: false,
      lien_atmp: false,
      lien_atmp_date: undefined,
    });
  });

  // Sans avion ni bateau, Q2.3.2.terrestre n'a pas de réponse : elle ne vaut
  // pas « Non » (R03).
  it.each([
    ["avec une partie terrestre", TRAJET_MIXTE],
    ["sans avion ni bateau", DAP],
  ])("%s, coche le mode et les liens de la PMT", (_, parcours) => {
    const reponses = { ...parcours, ...DATE_AT_MP };

    expect(cellules(MODE_DE_LA_DAP, reponses, CRITERES)).toEqual({
      ...cellules(MODE, reponses, CRITERES),
      ...cellules(LIENS, reponses, CRITERES),
    });
    expect(cellules(MODE_DE_LA_DAP, reponses, CRITERES)).toMatchObject({
      ambulance_surveillance_constante: true,
      fauteuil: true,
      lien_atmp_date: "2026-08-12",
    });
  });

  // Les règles de la dialyse établissent le TAP, non partagé.
  it("revenue à « Oui », recoche ce que les règles établissent depuis P1", () => {
    const revenue: Reponses = {
      ...EN_LIGNE_REGULIERE,
      "Q2.3.2.terrestre": "1_OUI",
    };

    expect(cellules(MODE_DE_LA_DAP, revenue)).toMatchObject({
      mode_tap_ou_tpmr: true,
      partage_incompatible: true,
    });
    expect(cellules(MODE_DE_LA_DAP, revenue)).toEqual(
      cellules(MODE_DE_LA_DAP, TRAJET_MIXTE),
    );
  });
});
