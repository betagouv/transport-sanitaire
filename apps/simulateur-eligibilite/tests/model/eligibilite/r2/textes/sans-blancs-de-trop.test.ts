import { describe, expect, it } from "vitest";
import { SansBlancsDeTrop } from "../../../../../core/models/eligibilite/r2/textes/sans-blancs-de-trop.service";

describe("un texte sans blancs de trop", () => {
  it("ramène toute suite de blancs à une espace, sans en garder devant ni derrière", () => {
    expect(SansBlancsDeTrop.texte("  un\n\n deux\t\ttrois  ")).toBe(
      "un deux trois",
    );
  });
});
