// @vitest-environment node

import { afterEach, describe, expect, it } from "vitest";
import type { EtablissementsDiffuses } from "../../../server/diffusion/etablissements-diffuses.port.ts";
import { EtablissementsDiffusesGrist } from "../../../server/diffusion/etablissements-diffuses-grist.adapter.ts";
import { GristApiClient } from "../../../server/grist/grist-api.client.ts";
import { snapshotReferentiel } from "../../../shared/snapshot-referentiel.adapter.ts";
import {
  demarrerGrist,
  type GristDeTest,
  type Ligne,
} from "../server/grist-de-test.ts";
import {
  type AppDeTest,
  demarrer,
  getFrom,
} from "../server/serveur-de-test.ts";

const JETON = "un-jeton-de-test-d-au-moins-32-caracteres";

const AVEC_JETON = { authorization: `Bearer ${JETON}` };

let grist: GristDeTest;
let app: AppDeTest;
afterEach(async () => {
  await app.close();
  await grist.close();
});

function jour(iso: string): number {
  return Date.parse(iso) / 1000;
}

function etablissement(ligne: number, id: string, diffusion?: string): Ligne {
  return {
    id: ligne,
    fields: {
      Id2: id,
      Nom: `Établissement fictif ${id}`,
      Date_premiere_diffusion: diffusion ? jour(diffusion) : null,
      Date_premiere_simulation: null,
    },
  };
}

async function servir(
  lignes: Ligne[],
  {
    etablissementsDiffuses,
  }: { etablissementsDiffuses?: EtablissementsDiffuses } = {},
): Promise<void> {
  grist = await demarrerGrist({ Etablissements: lignes });
  const client = new GristApiClient({ docUrl: grist.docUrl, cleApi: "test" });
  app = await demarrer(snapshotReferentiel, {
    journalReadToken: JETON,
    etablissementsDiffuses:
      etablissementsDiffuses ?? new EtablissementsDiffusesGrist(client),
  });
}

const lire = (headers: Record<string, string> = AVEC_JETON) =>
  getFrom(app.base, "/api/journal/v1/diffusions", headers);

describe("la lecture des diffusions", () => {
  it("donne chaque établissement diffusé et son jour, trié par établissement", async () => {
    await servir([
      etablissement(1, "12", "2026-11-18"),
      etablissement(2, "2", "2026-11-25"),
    ]);

    const { status, body } = await lire();

    expect(status).toBe(200);
    expect(body).toEqual({
      diffusions: [
        { establishment_id: "2", date: "2026-11-25" },
        { establishment_id: "12", date: "2026-11-18" },
      ],
    });
  });

  it("laisse hors de la liste le parent des structures et les lignes sans date", async () => {
    await servir([
      etablissement(1, "11", "2026-11-18"),
      etablissement(2, "30"),
      etablissement(3, "31", "2026-12-01"),
    ]);

    expect((await lire()).body).toEqual({
      diffusions: [{ establishment_id: "31", date: "2026-12-01" }],
    });
  });

  it("refuse une lecture sans le bon jeton", async () => {
    await servir([etablissement(1, "12", "2026-11-18")]);

    expect((await lire({})).status).toBe(401);
    expect((await lire({ authorization: "Bearer autre" })).status).toBe(401);
    expect((await lire({ authorization: JETON })).status).toBe(401);
  });

  it("répond que le référentiel est indisponible quand Grist échoue", async () => {
    await servir([etablissement(1, "12", "2026-11-18")], {
      etablissementsDiffuses: {
        async lister() {
          throw new Error("Grist ne répond pas");
        },
        async noterLesPremieresSimulations() {},
      },
    });

    const { status, body } = await lire();

    expect(status).toBe(503);
    expect(body).toEqual({ error: "référentiel indisponible" });
  });
});
