import { describe, expect, it } from "vitest";
import {
  AMBULANCE_NECESSAIRE,
  badges,
  carteRetenue,
  fiche,
  NIVEAU_1,
  NIVEAU_2,
  puces,
  s3141,
  TAP,
} from "./fiches-du-test";

describe("le motif du modus", () => {
  it("PMT : le motif de la trace, après « au titre d’ »", () => {
    const texte = fiche(
      { ...TAP, cible_hospitalisation_ou_seances_assimilees: true },
      { criteres: [1], precisions: { hospitalisation: "H-SEANCE-HE" } },
    );
    expect(puces(texte).map(({ texte: ligne }) => ligne)).toContain(
      "que votre transport sera pris en charge par l’Assurance Maladie au titre d’un transport lié à une séance de dialyse, prise en compte comme une hospitalisation ;",
    );
  });

  it("PMT sans motif établi : la clause « au titre de » disparaît", () => {
    const texte = fiche(TAP, { criteres: [1] });
    expect(texte?.raison).toBeUndefined();
    expect(JSON.stringify(texte)).not.toContain("au titre d");
  });
});

describe("la permission de sortie (S3141, Q2.8.5)", () => {
  const phrase = (id: string) =>
    s3141.permissionPhrases.find((entree) => entree.id === id)?.text;

  it.each([
    [false, TAP, "E-S3141-U"],
    [true, TAP, "E-S3141-R"],
    [false, AMBULANCE_NECESSAIRE, "E-S3141-U-B"],
    [true, AMBULANCE_NECESSAIRE, "E-S3141-R-B"],
  ] as const)("Q2.8.5 %s, %j : %s", (repetee, cibles, id) => {
    const texte = fiche(cibles, { permissionRepeated: repetee }, "ISSUE_S3141");
    expect(texte?.raison).toBe(phrase(id));
    expect(texte?.raison).toBeTruthy();
  });

  it("une permission unique : la phrase de l'éditeur", () => {
    expect(
      fiche(TAP, { permissionRepeated: false }, "ISSUE_S3141")?.raison,
    ).toMatch(
      /^Vous avez moins de 20 ans et votre permission de sortie a été autorisée pendant votre hospitalisation, à compter du quatorzième jour\./,
    );
  });

  it("le motif du modus suit Q2.8.5", () => {
    const motif = (repetee: boolean) =>
      puces(fiche(TAP, { permissionRepeated: repetee }, "ISSUE_S3141")).map(
        ({ texte }) => texte,
      );
    expect(motif(false)).toContain(
      "que votre transport sera pris en charge par l’Assurance Maladie au titre d’un transport lié à une permission de sortie autorisée pendant votre hospitalisation ;",
    );
    expect(motif(true).join(" ")).toContain(
      "au titre d’un transport lié à des permissions de sortie autorisées pendant votre hospitalisation",
    );
  });

  it("sans réponse à Q2.8.5, ni phrase ni clause « au titre de »", () => {
    const texte = fiche(TAP, {}, "ISSUE_S3141");
    expect(texte?.raison).toBeUndefined();
    expect(JSON.stringify(texte)).not.toContain("au titre d");
  });

  it("avec un niveau 1 en ambulance, le badge et la phrase d'équipement", () => {
    const texte = fiche(
      {
        ...AMBULANCE_NECESSAIRE,
        cible_ambulance_equipement_bariatrique: true,
      },
      { criteres: [8], faits: NIVEAU_1 },
      "ISSUE_S3141",
    );
    expect(badges(texte)).toEqual([
      "Transport bariatrique de niveau 1",
      "Brancardage ou portage nécessaire",
    ]);
    expect(carteRetenue(texte)?.texte).toContain(
      "L’ambulance doit disposer d’un équipement adapté à votre corpulence.",
    );
  });

  it("avec un niveau 2 en ambulance, le badge de niveau 2", () => {
    const texte = fiche(
      {
        ...AMBULANCE_NECESSAIRE,
        cible_ambulance_equipement_bariatrique: true,
      },
      { criteres: [8], faits: NIVEAU_2 },
      "ISSUE_S3141",
    );
    expect(badges(texte)).toContain("Transport bariatrique de niveau 2");
  });

  it("sans niveau retenu, ni badge ni phrase d'équipement", () => {
    const texte = fiche(AMBULANCE_NECESSAIRE, { criteres: [8] }, "ISSUE_S3141");
    expect(JSON.stringify(texte)).not.toMatch(/bariatrique|équipement adapté/);
  });

  it("ne reprend ni le contexte du soin ni les motifs de la prescription médicale", () => {
    const texte = fiche(
      {
        ...TAP,
        cible_hospitalisation_ou_seances_assimilees: true,
        cible_ald_juridiquement_qualifiante_3_ou_4_degres: true,
      },
      {
        permissionRepeated: false,
        precisions: { hospitalisation: "H-SEANCE-HE" },
      },
      "ISSUE_S3141",
    );
    expect(texte?.raison).toBe(phrase("E-S3141-U"));
    expect(JSON.stringify(texte)).not.toContain("maladie de longue durée");
    expect(JSON.stringify(texte)).not.toContain("dialyse");
  });
});
