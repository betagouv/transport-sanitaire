import type { ComponentProps } from "react";
import {
  type AnalyticsUseCases,
  type App,
  analyticsUseCases,
  type CerfaUseCases,
  CmsConsent,
  cerfaUseCases,
  configFromEnv,
  DiscardingAudience,
  loadMatomo,
  MatomoAudience,
  PaperPdfAdapter,
  PdfLibCerfaAdapter,
  referentielDuServeur,
  ServerApiClient,
  ServerJournal,
  type SheetUseCases,
  sheetUseCases,
  VERSION_APP,
} from "./socle";

type AppProps = ComponentProps<typeof App>;

export type Container = {
  serverApi: ServerApiClient;
  analytics: AnalyticsUseCases;
  cerfa: CerfaUseCases;
  sheet: SheetUseCases;
  referentiel: AppProps["referentiel"];
};

export function createContainer(): Container {
  const serverApi = new ServerApiClient();
  const consent = new CmsConsent();
  const journal = new ServerJournal(consent, { api: serverApi });
  return {
    serverApi,
    analytics: analyticsUseCases(audienceOf(consent), journal, {
      app_version: VERSION_APP,
    }),
    cerfa: cerfaUseCases(new PdfLibCerfaAdapter()),
    sheet: sheetUseCases(new PaperPdfAdapter()),
    referentiel: referentielDuServeur(serverApi),
  };
}

function audienceOf(consent: CmsConsent) {
  const config = configFromEnv();
  return config.enabled
    ? new MatomoAudience(config, consent, loadMatomo)
    : new DiscardingAudience();
}
