// @vitest-environment node

import { describe, expect, it } from "vitest";
import { lireConfiguration } from "../../../server/configuration.adapter.ts";
import { adaptersFor } from "../../../server/container.ts";

const actif =
  process.env.GRIST_ECRITURE_TEST === "1" &&
  !!process.env.GRIST_API_KEY?.trim() &&
  !!process.env.GRIST_DOC_URL?.trim();

describe.skipIf(!actif)(
  "écriture réelle dans le référentiel partagé, à purger à la main (smoke)",
  () => {
    const ref = adaptersFor(lireConfiguration()).referentiel;

    it("service « Autre » : crée le vrai service, puis le déduplique", async () => {
      const marqueur = `TEST-SVC-${Date.now()}`;
      const sel = {
        etabId: "11",
        serviceId: "0",
        serviceEstAutre: true as const,
        serviceLibre: marqueur,
      };

      await ref.enrichirDepuisSaisie!(sel);
      await ref.enrichirDepuisSaisie!(sel);

      const services = await ref.listerServices("11");
      const svc = services.filter((s) => s.libelle === marqueur);
      expect(svc).toHaveLength(1);
    });

    it("établissement saisi : le crée avec son service et « Autre », puis les déduplique", async () => {
      const marqueur = `TEST-ETAB-${Date.now()}`;
      const sel = {
        etabId: "",
        etabEstAutre: true as const,
        etabLibre: marqueur,
        serviceLibre: `${marqueur}-SVC`,
      };

      await ref.enrichirDepuisSaisie!(sel);
      await ref.enrichirDepuisSaisie!(sel);

      const etabs = (await ref.listerEtablissements()).filter(
        (e) => e.libelle === marqueur,
      );
      expect(etabs).toHaveLength(1);
      const services = await ref.listerServices(etabs[0]!.id);
      expect(
        services.filter((s) => s.libelle === `${marqueur}-SVC`),
      ).toHaveLength(1);
      expect(services.filter((s) => s.libelle === "Autre")).toHaveLength(1);
    });
  },
);
