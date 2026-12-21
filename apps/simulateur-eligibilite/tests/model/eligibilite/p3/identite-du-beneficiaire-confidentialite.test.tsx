import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import {
  AnalyticsProvider,
  type AnalyticsUseCases,
  analyticsUseCases,
} from "../../../../front/socle/analytics";
import type { AudienceEvent } from "../../../../front/socle/analytics/envoi/audience-event.entity";
import { CerfaUseCasesProvider } from "../../../../front/socle/cerfa";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import {
  SheetUseCasesProvider,
  Simulateur,
} from "../../../../front/socle/simulateur";
import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types";
import { BUILD } from "../../../socle/analytics/envoi/journal-de-test";
import { casDUsageDuCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { casDUsageDeLaFeuilleFactice } from "../../../socle/simulateur/pdf-factice-de-la-feuille";
import { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import { completerP3 } from "../completer-p3";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";
import {
  remplirIdentite,
  SUIVANT,
  type User,
} from "./identite-du-beneficiaire";

await R2.catalogue();
await model.core.seeds();

let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  RattachementSessionService.ranger(null);
  ecoute = ecouterLesTelechargements();
});

afterEach(() => ecoute.arreter());

describe("la confidentialité de l'identité", () => {
  it("ne met dans aucun événement, stockage ni adresse les valeurs ni leur concaténation", async () => {
    const espion = await parcourirJusquAuDocument({
      naissance: "Zénobie",
      prenom: "Quarante-Deux",
      usage: "Trébuchet",
    });

    const tout = JSON.stringify([espion.mesures, espion.envoyes]);
    for (const secret of [
      "Zénobie",
      "Quarante-Deux",
      "Trébuchet",
      "Zénobie Trébuchet Quarante-Deux",
    ])
      expect(tout).not.toContain(secret);
    expect(location.href).not.toContain("Zénobie");
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");

    const typographie = espion.envoyes.find(
      ({ type }) => type === "document_typography_measured",
    );
    const mesure = typographie?.field_measurements?.find(
      ({ field_id }) => field_id === "S3138g.beneficiaire_nom_prenom",
    );
    expect(mesure).toBeDefined();
    expect(Object.keys(mesure ?? {}).sort()).toEqual([
      "field_id",
      "font_size_pt",
    ]);
    expect(typographie?.expected_field_ids).toContain(
      "S3138g.beneficiaire_nom_prenom",
    );
  });

  it("donne les mêmes événements, à la taille de police près, quelles que soient la longueur de l'identité et la présence du nom d'usage", async () => {
    const longue = await parcourirJusquAuDocument({
      naissance: "Zénobie-Victorine de la Tour d'Auvergne",
      prenom: "Quarante-Deux",
      usage: "Trébuchet",
    });
    cleanup();
    const courte = await parcourirJusquAuDocument({
      naissance: "Li",
      prenom: "Al",
    });

    expect(sansCeQuiVarieDUnParcoursALAutre(longue)).toEqual(
      sansCeQuiVarieDUnParcoursALAutre(courte),
    );
  });
});

async function parcourirJusquAuDocument(identite: {
  naissance: string;
  prenom: string;
  usage?: string;
}) {
  RattachementSessionService.ranger(null);
  const espion = analyticsEspionne();
  const user = await ouvrirParcoursSansSeed(espion.analytics);
  await waitFor(() =>
    expect(espion.envoyes.some(({ type }) => type === "result_displayed")).toBe(
      true,
    ),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  await user.click(
    await screen.findByRole("button", { name: "Compléter la prescription" }),
  );
  await completerP3(
    user,
    () => screen.queryByRole("group", { name: /^Identité/ }) !== null,
  );
  const avant = [espion.mesures.length, espion.envoyes.length];
  await remplirIdentite(user, identite);
  expect([espion.mesures.length, espion.envoyes.length]).toEqual(avant);

  await user.click(screen.getByRole("button", SUIVANT));
  await screen.findByText(/^Le document est prêt à être imprimé\./);
  await waitFor(() =>
    expect(
      espion.envoyes.some(
        ({ type }) => type === "document_typography_measured",
      ),
    ).toBe(true),
  );
  return espion;
}

function sansCeQuiVarieDUnParcoursALAutre({
  mesures,
  envoyes,
}: ReturnType<typeof analyticsEspionne>) {
  return {
    mesures,
    envoyes: envoyes.map(
      ({
        event_id: _event_id,
        simulation_id,
        occurred_at: _occurred_at,
        inactivity_ms: _inactivity_ms,
        field_measurements,
        font_size_pt: _font_size_pt,
        ...reste
      }) => ({
        ...reste,
        exposure_id: reste.exposure_id?.replace(simulation_id, ""),
        field_measurements: field_measurements?.map(({ field_id }) => field_id),
      }),
    ),
  };
}

function analyticsEspionne() {
  const mesures: AudienceEvent[] = [];
  const envoyes: AnalyticsEvent[] = [];
  const analytics: AnalyticsUseCases = analyticsUseCases(
    { track: (evenement: AudienceEvent) => mesures.push(evenement) },
    {
      record: (evenement: AnalyticsEvent) => {
        envoyes.push(evenement);
        return Promise.resolve();
      },
    },
    BUILD,
  );
  return { analytics, mesures, envoyes };
}

async function ouvrirParcoursSansSeed(
  analytics: AnalyticsUseCases,
): Promise<User> {
  const seed = SEEDS.find(({ id }) => id === "issue-pmt");
  if (!seed) throw new Error("Seed PMT absente.");
  const resumed = Simulation.resume(model.core, seed.answers);
  const user = userEvent.setup();
  render(
    <AnalyticsProvider value={analytics}>
      <CerfaUseCasesProvider value={casDUsageDuCerfa()}>
        <SheetUseCasesProvider value={casDUsageDeLaFeuilleFactice()}>
          <Simulateur
            model={MODELE_AUX_GABARITS_DU_DISQUE}
            onNewSimulation={() => {}}
            seedAnswers={null}
            resumedSimulation={resumed}
          />
        </SheetUseCasesProvider>
      </CerfaUseCasesProvider>
    </AnalyticsProvider>,
  );
  return user;
}
