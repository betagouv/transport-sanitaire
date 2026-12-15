import { describe, expect, it } from "vitest";
import { JourDeParis } from "../../../server/diffusion/jour-de-paris.vo.ts";

const MINUIT_UTC_LE_19_NOVEMBRE = Date.parse("2026-11-19") / 1000;

describe("le jour à Paris", () => {
  it("passe au lendemain avant minuit UTC, l'hiver comme l'été", () => {
    expect(JourDeParis.de(new Date("2026-11-18T23:30:00Z")).enGrist).toBe(
      MINUIT_UTC_LE_19_NOVEMBRE,
    );
    expect(JourDeParis.de(new Date("2026-06-30T22:30:00Z")).enGrist).toBe(
      Date.parse("2026-07-01") / 1000,
    );
  });

  it("se relit tel quel depuis une date Grist", () => {
    expect(JourDeParis.deGrist(MINUIT_UTC_LE_19_NOVEMBRE).enGrist).toBe(
      MINUIT_UTC_LE_19_NOVEMBRE,
    );
  });

  it("s'écrit en ISO, au jour près", () => {
    expect(JourDeParis.deGrist(MINUIT_UTC_LE_19_NOVEMBRE).enIso).toBe(
      "2026-11-19",
    );
    expect(JourDeParis.de(new Date("2026-11-18T23:30:00Z")).enIso).toBe(
      "2026-11-19",
    );
  });

  it("précède un jour plus tardif, et pas lui-même", () => {
    const le18 = JourDeParis.de(new Date("2026-11-18T12:00:00Z"));
    const le19 = JourDeParis.deGrist(MINUIT_UTC_LE_19_NOVEMBRE);

    expect(le18.precede(le19)).toBe(true);
    expect(le19.precede(le18)).toBe(false);
    expect(le18.precede(le18)).toBe(false);
  });
});
