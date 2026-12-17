import type { Referentiel } from "../shared/referentiel.port.ts";
import { snapshotReferentiel } from "../shared/snapshot-referentiel.adapter.ts";
import type { Configuration } from "./configuration.types.ts";
import { DaterLesPremieresSimulations } from "./diffusion/dater-les-premieres-simulations.usecase.ts";
import { DiffusionsReadingController } from "./diffusion/diffusions-reading.controller.ts";
import type { EtablissementsDiffuses } from "./diffusion/etablissements-diffuses.port.ts";
import { EtablissementsDiffusesGrist } from "./diffusion/etablissements-diffuses-grist.adapter.ts";
import { LireLesDiffusions } from "./diffusion/lire-les-diffusions.usecase.ts";
import { GristApiClient } from "./grist/grist-api.client.ts";
import { CachedReferentiel } from "./journal/cached-referentiel.adapter.ts";
import { CheckAlive } from "./journal/check-alive.usecase.ts";
import { CollectAnEvent } from "./journal/collect-an-event.usecase.ts";
import { DiscardingJournal } from "./journal/discarding-journal.adapter.ts";
import { JetonDeLecture } from "./journal/jeton-de-lecture.vo.ts";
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

type NonConfigure = undefined;

export type Adapters = {
  referentiel: Referentiel;
  journal: Journal & JournalPages & StartedSimulations;
  journalReadToken: string | undefined;
  environment: string;
  build: Build;
  etablissementsDiffuses: EtablissementsDiffuses | undefined;
  daterLesPremieresSimulations: boolean;
};

export type Container = {
  referentiel: Referentiel;
  journalController: JournalController;
  journalReadingController: JournalReadingController | undefined;
  diffusionsReadingController: DiffusionsReadingController | undefined;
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
    etablissementsDiffuses: client
      ? new EtablissementsDiffusesGrist(client)
      : undefined,
    daterLesPremieresSimulations,
  };
}

export function createContainer(adapters: Adapters): Container {
  const { referentiel, journal, environment, build } = adapters;
  const jeton = jetonDe(adapters.journalReadToken);
  return {
    referentiel,
    journalController: new JournalController(
      new CollectAnEvent(
        journal,
        new CachedReferentiel(referentiel),
        environment,
        build,
      ),
      sondeDuJournal(adapters),
    ),
    journalReadingController: lectureDuJournal(journal, jeton),
    diffusionsReadingController: lectureDesDiffusions(
      adapters.etablissementsDiffuses,
      jeton,
    ),
    reportAlive: new ReportAlive(journal, build, environment),
    daterLesPremieresSimulations: traitementHoraire(adapters),
  };
}

function sondeDuJournal({
  journal,
  build,
  environment,
}: Adapters): CheckAlive | NonConfigure {
  return journal instanceof DiscardingJournal
    ? undefined
    : new CheckAlive(journal, build, environment);
}

function jetonDe(
  journalReadToken: string | NonConfigure,
): JetonDeLecture | NonConfigure {
  return journalReadToken ? new JetonDeLecture(journalReadToken) : undefined;
}

function lectureDuJournal(
  journal: Journal & JournalPages,
  jeton: JetonDeLecture | NonConfigure,
): JournalReadingController | NonConfigure {
  return jeton && new JournalReadingController(new ReadAPage(journal), jeton);
}

function lectureDesDiffusions(
  etablissementsDiffuses: EtablissementsDiffuses | NonConfigure,
  jeton: JetonDeLecture | NonConfigure,
): DiffusionsReadingController | NonConfigure {
  return etablissementsDiffuses && jeton
    ? new DiffusionsReadingController(
        new LireLesDiffusions(etablissementsDiffuses),
        jeton,
      )
    : undefined;
}

function traitementHoraire({
  etablissementsDiffuses,
  journal,
  environment,
  daterLesPremieresSimulations,
}: Adapters): DaterLesPremieresSimulations | NonConfigure {
  return daterLesPremieresSimulations && etablissementsDiffuses
    ? new DaterLesPremieresSimulations(
        etablissementsDiffuses,
        journal,
        environment,
      )
    : undefined;
}
