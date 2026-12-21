import { beforeEach, describe, expect, it, vi } from "vitest";

let R2: typeof import("../../../../core/models/eligibilite/r2/r2.service").R2;
let TextesDeLEditeur: typeof import("../../../../front/models/eligibilite/r2/components/textes-de-l-editeur.service").TextesDeLEditeur;

const lire = () =>
  TextesDeLEditeur.memePromessePourTouteLaSessionSansJamaisRejeter();

beforeEach(async () => {
  vi.resetModules();
  ({ R2 } = await import("../../../../core/models/eligibilite/r2/r2.service"));
  ({ TextesDeLEditeur } = await import(
    "../../../../front/models/eligibilite/r2/components/textes-de-l-editeur.service"
  ));
});

describe("les textes de l'éditeur", () => {
  it("disent l'échec sans rejeter, puis retentent à la lecture suivante", async () => {
    const chargement = vi
      .spyOn(R2, "catalogue")
      .mockRejectedValueOnce(new Error("réseau"));
    expect(await lire()).toEqual({ echec: true });
    expect(await lire()).toHaveProperty("catalogue");
    expect(chargement).toHaveBeenCalledTimes(2);
  });

  it("rendent la même promesse à chaque lecture, pour que `use()` ne la recrée pas", () => {
    expect(lire()).toBe(lire());
  });
});
