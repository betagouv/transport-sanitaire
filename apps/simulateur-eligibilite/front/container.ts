// Le conteneur du navigateur : il instancie une fois les classes qui parlent à
// l'extérieur, et les exporte à `main.tsx`. Rien ne s'instancie au chargement du
// module (QUAL-004) : le choix du prescripteur se demande au CMS dès la
// création de Matomo et du journal, qui le partagent.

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

// Matomo ne mesure qu'en build de prod, ou en local sur demande
// (`configFromEnv`). Il ne charge matomo.js qu'au suivi accepté.
function audienceOf(consent: CmsConsent): MatomoAudience | DiscardingAudience {
  const config = configFromEnv();
  return config.enabled
    ? new MatomoAudience(config, consent, loadMatomo)
    : new DiscardingAudience();
}
