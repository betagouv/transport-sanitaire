import { describe, expect, it } from "vitest";
import {
  joindrePlateformes,
  separerPlateformes,
} from "../src/04-marts/plateformes.ts";

describe("joindrePlateformes", () => {
  it("trie les noms et les joint par un « + » entouré d'espaces, lisibles dans Grist", () => {
    expect(joindrePlateformes(new Set(["Plateforme B", "Plateforme A"]))).toBe(
      "Plateforme A + Plateforme B",
    );
  });
});

describe("separerPlateformes", () => {
  it("retrouve les noms que joindrePlateformes a réunis", () => {
    expect(separerPlateformes("Plateforme A + Plateforme B")).toEqual([
      "Plateforme A",
      "Plateforme B",
    ]);
  });
});
