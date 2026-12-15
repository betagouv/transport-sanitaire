import type { Referentiel } from "../shared/referentiel.port.ts";
import { snapshotReferentiel } from "../shared/snapshot-referentiel.adapter.ts";
import type { Configuration } from "./configuration.types.ts";
import { DaterLesPremieresSimulations } from "./diffusion/dater-les-premieres-simulations.usecase.ts";
import type { EtablissementsDiffuses } from "./diffusion/etablissements-diffuses.port.ts";
import { EtablissementsDiffusesGrist } from "./diffusion/etablissements-diffuses-grist.adapter.ts";
import { GristApiClient } from "./grist/grist-api.client.ts";
import { CachedReferentiel } from "./journal/cached-referentiel.adapter.ts";
import { CheckAlive } from "./journal/check-alive.usecase.ts";
import { CollectAnEvent } from "./journal/collect-an-event.usecase.ts";
import { DiscardingJournal } from "./journal/discarding-journal.adapter.ts";
import { JournalController } from "./journal/journal.controller.ts";
import type { Journal } from "./journal/journal.port.ts";
import type { Build } from "./journal/journal-entry.entity.ts";
import type { JournalPages } from "./journal/journal-pages.port.ts";
import { JournalReadingController } from "./journal/journal-reading.controller.ts";
import { PostgresJournal } from "./journal/postgres-journal.adapter.ts";
import { ReadAPage } from "./journal/read-a-page.usecase.ts";
import { ReportAlive } from "./journal/report-alive.usecase.ts";
import type { StartedSimulations } from "./journal/started-simulations.port.ts";
import { PostgresClient } from "./postgres/postgres.client.ts";
import { creerReferentielGrist } from "./rattachement/referentiel-grist.adapter.ts";

export type Adapters = {
  referentiel: Referentiel;
  journal: Journal & JournalPages & StartedSimulations;
  journalReadToken: string | undefined;
  environment: string;
  build: Build;
  etablissementsDiffuses?: EtablissementsDiffuses | undefined;
};

export type Container = {
  referentiel: Referentiel;
  journalController: JournalController;
  journalReadingController: JournalReadingController | undefined;
  reportAlive: ReportAlive;
  daterLesPremieresSimulations: DaterLesPremieresSimulations | undefined;
};

export function adaptersFor({
  grist,
  journal,
  journalReadToken,
  environment,
  build,
  daterLesPremieresSimulations,
}: Configuration): Adapters {
  const client = grist && new GristApiClient(grist);
  return {
    referentiel: client ? creerReferentielGrist(client) : snapshotReferentiel,
    journal: journal
      ? new PostgresJournal(new PostgresClient(journal))
      : new DiscardingJournal(),
    journalReadToken,
    environment,
    build,
    etablissementsDiffuses:
      client && daterLesPremieresSimulations
        ? new EtablissementsDiffusesGrist(client)
        : undefined,
  };
}

export function createContainer({
  referentiel,
  journal,
  journalReadToken,
  environment,
  build,
  etablissementsDiffuses,
}: Adapters): Container {
  const collectAnEvent = new CollectAnEvent(
    journal,
    new CachedReferentiel(referentiel),
    environment,
    build,
  );
  return {
    referentiel,
    journalController: new JournalController(
      collectAnEvent,
      new CheckAlive(journal, build, environment),
    ),
    journalReadingController:
      journalReadToken === undefined
        ? undefined
        : new JournalReadingController(
            new ReadAPage(journal),
            journalReadToken,
          ),
    reportAlive: new ReportAlive(journal, build, environment),
    daterLesPremieresSimulations:
      etablissementsDiffuses &&
      new DaterLesPremieresSimulations(
        etablissementsDiffuses,
        journal,
        environment,
      ),
  };
}
