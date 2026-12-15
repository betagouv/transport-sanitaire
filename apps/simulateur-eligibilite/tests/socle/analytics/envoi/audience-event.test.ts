import { describe, expect, it } from "vitest";
import { AudienceEvent } from "../../../../front/socle/analytics/envoi/audience-event.entity";
import { RegisterTheRattachement } from "../../../../front/socle/rattachement/register-the-rattachement.usecase";
import { RattachementDuReferentiel } from "../../../../shared/rattachement-du-referentiel.vo";
import type { RattachementSaisi } from "../../../../shared/rattachement-saisi.vo";
import type { Referentiel } from "../../../../shared/referentiel.port";
import { snapshotReferentiel } from "../../../../shared/snapshot-referentiel.adapter";

describe("un événement de la mesure d'audience", () => {
  it("porte l'id du service rattaché", () => {
    const rattachement = RattachementDuReferentiel.choisi({
      etabId: "7",
      serviceId: "42",
    });

    expect(AudienceEvent.of("simulation_step", rattachement, 3)).toEqual({
      name: "simulation_step",
      serviceId: "42",
      value: 3,
    });
  });

  it("service saisi sous « Autre » : l'id du service créé, jamais celui de l'entrée « Autre » ni le libellé saisi", async () => {
    const rattachement = await new RegisterTheRattachement(
      QUI_ENREGISTRE,
    ).execute(SERVICE_SAISI);

    expect(AudienceEvent.of("simulation_start", rattachement)).toEqual({
      name: "simulation_start",
      serviceId: "s_cree",
    });
  });

  it("service saisi sous « Autre », référentiel muet : sans service", async () => {
    const rattachement = await new RegisterTheRattachement(MUET).execute(
      SERVICE_SAISI,
    );

    expect(AudienceEvent.of("simulation_start", rattachement)).toEqual({
      name: "simulation_start",
    });
  });

  it("sans rattachement, ne porte pas de service", () => {
    expect(
      AudienceEvent.of("simulation_start", null).serviceId,
    ).toBeUndefined();
  });
});

const SERVICE_SAISI: RattachementSaisi = {
  etabId: "e_chu_grenoble",
  serviceId: "s_grenoble_autre",
  serviceEstAutre: true,
  serviceLibre: "Néphrologie",
};

const QUI_ENREGISTRE: Referentiel = {
  ...snapshotReferentiel,
  async enrichirDepuisSaisie({ etabId }) {
    return { etabId, serviceId: "s_cree" };
  },
};

const MUET: Referentiel = {
  ...snapshotReferentiel,
  async enrichirDepuisSaisie() {
    throw new Error("Grist ne répond pas");
  },
};
