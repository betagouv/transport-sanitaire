import { describe, expect, it } from "vitest";
import {
  AMBULANCE,
  badges,
  fiche,
  NIVEAU_1,
  NIVEAU_2,
  TAP,
  TPMR,
  TRANSPORT_COMMUN,
  VEHICULE_PERSONNEL,
} from "./fiches-du-test";

describe("les badges bariatriques", () => {
  it("niveau 2 : le badge de niveau 2", () => {
    expect(
      badges(
        fiche(
          { ...AMBULANCE, cible_ambulance_equipement_bariatrique: true },
          { criteres: [7], faits: NIVEAU_2 },
        ),
      ),
    ).toEqual([
      "Transport bariatrique de niveau 2",
      "Position allongée ou demi-assise nécessaire",
    ]);
  });

  it("sans niveau déclaré : aucun badge bariatrique", () => {
    expect(
      badges(
        fiche(
          { ...AMBULANCE, cible_ambulance_equipement_bariatrique: true },
          { criteres: [7] },
        ),
      ),
    ).toEqual(["Position allongée ou demi-assise nécessaire"]);
  });

  it.each([
    ["Véhicule personnel", VEHICULE_PERSONNEL],
    ["Transports en commun", TRANSPORT_COMMUN],
    ["TAP", TAP],
    ["TPMR", TPMR],
  ] as const)(
    "hors ambulance (%s) : ni badge ni consigne bariatrique",
    (_, cibles) => {
      const texte = fiche(
        { ...cibles, cible_ambulance_equipement_bariatrique: true },
        { criteres: [1], faits: NIVEAU_1 },
      );
      expect(JSON.stringify(texte)).not.toMatch(/bariatrique|corpulence/);
    },
  );
});
