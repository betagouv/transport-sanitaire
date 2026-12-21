import { describe, expect, it } from "vitest";
import { FondementDeLAccordPrealable } from "../../../../../core/models/eligibilite/r2/textes/fondement-de-l-accord-prealable.service";
import {
  ciblesValant,
  type ValeursDesCibles,
  vrai,
} from "../traces-du-prescripteur";
import {
  DIALYSE,
  demande,
  LONGUE_DISTANCE,
  motif,
  PRECISION_DIALYSE,
  SANS_URGENCE,
  URGENCE,
} from "./demandes-du-test";
import {
  badges,
  carteRetenue,
  dapSansUrgence,
  dapUrgence,
  NIVEAU_1,
  NIVEAU_2,
} from "./fiches-du-test";

const DIALYSE_ET_150_KM =
  "Votre déplacement est lié à une séance de dialyse, prise en compte comme une hospitalisation.";

describe("la raison d'une demande sans urgence", () => {
  it("dit la dialyse, puis la distance de plus de 150 km", () => {
    const texte = demande(
      { ...DIALYSE, ...LONGUE_DISTANCE },
      PRECISION_DIALYSE,
    );
    expect(texte?.raison).toBe(
      `${DIALYSE_ET_150_KM} La prise en charge de votre transport nécessite l’accord préalable de l’Assurance Maladie car le trajet dépasse 150 km.`,
    );
  });

  it("sans contexte, ne garde que la justification", () => {
    expect(demande(LONGUE_DISTANCE)?.raison).toBe(
      "La prise en charge de votre transport nécessite l’accord préalable de l’Assurance Maladie car le trajet dépasse 150 km.",
    );
  });

  it("une précision absente prend le repli du catalogue", () => {
    expect(demande({ ...DIALYSE, ...LONGUE_DISTANCE })?.raison).toMatch(
      /^Votre déplacement est lié à des soins pris en compte comme une hospitalisation\. /,
    );
  });
});

describe("la raison d'une demande avec urgence attestée", () => {
  it("dit la dialyse, puis l'envoi de documents complémentaires", () => {
    const texte = demande(
      { ...DIALYSE, ...LONGUE_DISTANCE },
      PRECISION_DIALYSE,
      URGENCE,
    );
    expect(texte?.raison).toBe(
      `${DIALYSE_ET_150_KM} La prise en charge de votre transport nécessite l’envoi de documents complémentaires à l’Assurance Maladie car le trajet dépasse 150 km.`,
    );
  });
});

describe("la justification suit l'ensemble exact des motifs établis", () => {
  const cible = {
    L: "cible_dap_motif_longue_distance",
    S: "cible_dap_motif_serie",
    V: "cible_dap_motif_avion_bateau",
    C: "cible_dap_motif_camsp_cmpp",
    N: "cible_dap_motif_engagement_maternite",
  } as const;
  const motifs = (codes: readonly string[]): ValeursDesCibles =>
    Object.fromEntries(
      Object.entries(cible).map(([code, nom]) => [nom, codes.includes(code)]),
    );

  const lu = (texte: string) =>
    texte
      .replaceAll(
        "{segment_ligne_reguliere}",
        "avion de ligne régulière ou en bateau de ligne régulière",
      )
      .replaceAll(
        "{cadre_camsp_cmpp}",
        "un Centre d’Action Médico-Sociale Précoce (CAMSP) ou un Centre Médico-Psycho-Pédagogique (CMPP)",
      );

  it.each(
    dapSansUrgence.dapPhrases.map(({ id, codes, text }) => [id, codes, text]),
  )("%s : une phrase sans urgence", (_id, codes, text) => {
    expect(demande(motifs(codes as string[]))?.raison).toBe(lu(text as string));
  });

  it.each(
    dapUrgence.dapPhrases.map(({ id, codes, text }) => [id, codes, text]),
  )("%s : une phrase avec urgence", (_id, codes, text) => {
    expect(demande(motifs(codes as string[]), {}, URGENCE)?.raison).toBe(
      lu(text as string),
    );
  });

  it("lit les codes dans l'ordre L, S, V, C, N", () => {
    expect(
      FondementDeLAccordPrealable.codes(
        ciblesValant(motifs(["N", "C", "V", "S", "L"])),
      ),
    ).toEqual(["L", "S", "V", "C", "N"]);
  });

  it("sans motif établi, ou sans phrase pour eux, n'écrit aucune justification", () => {
    expect(demande({})?.raison).toBeUndefined();
    expect(demande(motifs(["C"]), {}, URGENCE)?.raison).toBeUndefined();
    expect(demande(motifs(["L", "N"]), {}, URGENCE)?.raison).toBeUndefined();
  });

  it("un motif non prouvé n'est jamais écrit", () => {
    expect(
      demande({ cible_dap_motif_longue_distance: undefined })?.raison,
    ).toBeUndefined();
    expect(
      demande({ cible_dap_motif_longue_distance: false })?.raison,
    ).toBeUndefined();
  });
});

describe("l'équipement bariatrique d'une ambulance", () => {
  const AMBULANCE_BARIATRIQUE = {
    cible_mode_id: "AMBULANCE",
    cible_mode_ambulance: true,
    cible_ambulance_equipement_bariatrique: true,
  } as const;

  it.each([SANS_URGENCE, URGENCE] as const)(
    "%s : avec un niveau 1, le badge et la phrase d'équipement",
    (issue) => {
      const texte = demande(
        AMBULANCE_BARIATRIQUE,
        { criteres: [8], faits: NIVEAU_1 },
        issue,
      );
      expect(badges(texte)).toEqual([
        "Transport bariatrique de niveau 1",
        "Brancardage ou portage nécessaire",
      ]);
      expect(carteRetenue(texte)?.texte).toContain(
        "L’ambulance doit disposer d’un équipement adapté à votre corpulence.",
      );
    },
  );

  it("avec un niveau 2, le badge de niveau 2", () => {
    const texte = demande(
      AMBULANCE_BARIATRIQUE,
      { criteres: [8], faits: NIVEAU_2 },
      SANS_URGENCE,
    );
    expect(badges(texte)).toContain("Transport bariatrique de niveau 2");
  });

  it("sans niveau retenu : ni badge ni phrase d'équipement", () => {
    const texte = demande(
      { cible_mode_id: "AMBULANCE", cible_mode_ambulance: true },
      { criteres: [8] },
      URGENCE,
    );
    expect(JSON.stringify(texte)).not.toMatch(/bariatrique|équipement adapté/);
  });
});

describe("le lexique de l'accord préalable", () => {
  const SEGMENT = { cible_dap_motif_avion_bateau: true } as const;
  const CAMSP = { cible_dap_motif_camsp_cmpp: true } as const;

  it("avion ou bateau : la valeur commune, faute de précision", () => {
    expect(demande(SEGMENT)?.raison).toBe(
      "La prise en charge de votre transport nécessite l’accord préalable de l’Assurance Maladie car le trajet comprend un segment en avion de ligne régulière ou en bateau de ligne régulière.",
    );
  });

  it.each([
    ["avion", "un segment en avion de ligne régulière."],
    ["bateau", "un segment en bateau de ligne régulière."],
    [
      "both",
      "un segment en avion de ligne régulière et en bateau de ligne régulière.",
    ],
  ] as const)(
    "avion ou bateau : la précision %s, si une réponse la prouve",
    (lineType, fin) => {
      expect(demande(SEGMENT, { precisions: { lineType } })?.raison).toMatch(
        new RegExp(`${fin}$`),
      );
    },
  );

  it("CAMSP ou CMPP : la valeur commune, faute de précision", () => {
    expect(demande(CAMSP)?.raison).toBe(
      "La prise en charge de votre transport nécessite l’accord préalable de l’Assurance Maladie car le déplacement est lié à des soins ou traitements dans un Centre d’Action Médico-Sociale Précoce (CAMSP) ou un Centre Médico-Psycho-Pédagogique (CMPP).",
    );
  });

  it.each([
    ["CAMSP", "dans un Centre d’Action Médico-Sociale Précoce (CAMSP)."],
    ["CMPP", "dans un Centre Médico-Psycho-Pédagogique (CMPP)."],
  ] as const)("CAMSP ou CMPP : la précision %s", (camspType, fin) => {
    expect(
      demande(CAMSP, { precisions: { camspType } })?.raison?.endsWith(fin),
    ).toBe(true);
  });

  it("ambulance sans avion ni bateau : le contexte n'en dit rien", () => {
    const texte = demande({
      cible_mode_ambulance: true,
      ...LONGUE_DISTANCE,
    });
    expect(texte?.raison).toBe(
      "La prise en charge de votre transport nécessite l’accord préalable de l’Assurance Maladie car le trajet dépasse 150 km.",
    );
  });

  it.each([
    ["sans réponse sur la partie terrestre", {}],
    ["avec une partie terrestre", { partieTerrestre: true }],
  ])(
    "ambulance avec avion ou bateau, %s : pour les portions terrestres",
    (_, ajouts) => {
      const texte = demande(
        {
          cible_mode_ambulance: true,
          cible_dap_motif_avion_bateau: true,
        },
        ajouts,
      );
      expect(texte?.raison).toMatch(
        /^Un transport en ambulance est médicalement nécessaire pour les portions terrestres concernées\. /,
      );
      expect(motif(texte)).toContain(
        "un transport en ambulance médicalement nécessaire pour les portions terrestres concernées,",
      );
    },
  );

  it("ambulance avec avion ou bateau, sans partie terrestre : ni la raison ni le motif ne disent l'ambulance", () => {
    const texte = demande(
      {
        ...DIALYSE,
        cible_mode_ambulance: true,
        cible_dap_motif_avion_bateau: true,
      },
      { partieTerrestre: false },
    );
    expect(texte?.raison).toMatch(
      /^Votre déplacement est lié à des soins pris en compte comme une hospitalisation\. La prise en charge de votre transport nécessite l’accord préalable /,
    );
    expect(texte?.raison).not.toMatch(/ambulance/);
    expect(motif(texte)).toContain(
      "au titre d’un transport lié à des soins pris en compte comme une hospitalisation",
    );
    expect(motif(texte)).not.toMatch(/ambulance/);
  });

  it("ambulance sans avion ni bateau : le motif ne dit pas de portée", () => {
    expect(
      motif(demande({ cible_mode_ambulance: true, ...LONGUE_DISTANCE })),
    ).toContain(
      "au titre d’un transport en ambulance médicalement nécessaire, sur un trajet de plus de 150 km ;",
    );
  });

  it("ne laisse aucun repère dans aucun texte", () => {
    const texte = demande(
      { ...DIALYSE, cible_mode_ambulance: true, ...SEGMENT, ...CAMSP },
      {
        faits: { fait_convocation: vrai },
      },
    );
    expect(JSON.stringify(texte)).not.toMatch(/\{[a-z_]+\}|\[INTRO\]/);
  });
});

describe("les motifs d'une demande", () => {
  it("le contexte puis la justification", () => {
    expect(demande({ ...DIALYSE, ...LONGUE_DISTANCE })?.motifs).toEqual([
      expect.objectContaining({ id: "EC-H" }),
      expect.objectContaining({ id: "ED-L" }),
    ]);
  });

  it("sans contexte, le contexte vide ne compte pas", () => {
    expect(demande(LONGUE_DISTANCE)?.motifs).toEqual([
      expect.objectContaining({ id: "ED-L" }),
    ]);
  });
});
