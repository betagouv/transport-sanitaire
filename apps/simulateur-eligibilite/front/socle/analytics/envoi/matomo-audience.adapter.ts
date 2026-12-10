import type { Audience } from "./audience.port";
import type { AudienceEvent } from "./audience-event.entity";
import type { Consent, ConsentSource } from "./consent.port";

declare global {
  interface Window {
    _paq?: unknown[][];
  }
}

export type MatomoConfig = {
  enabled: boolean;
  url: string;
  siteId: string;
};

export function configFromEnv(env: Env = import.meta.env): MatomoConfig {
  return {
    enabled: env.PROD === true || env.VITE_MATOMO_ENABLED === "true",
    url: env.VITE_MATOMO_URL || DEFAULT_URL,
    siteId: env.VITE_MATOMO_SITE_ID || DEFAULT_SITE_ID,
  };
}

export function loadMatomo(url: string): void {
  if (document.getElementById("matomo-js")) return;
  const script = document.createElement("script");
  script.id = "matomo-js";
  script.async = true;
  script.src = `${url}matomo.js`;
  document.head.appendChild(script);
}

export class MatomoAudience implements Audience {
  readonly #config: MatomoConfig;
  readonly #load: (url: string) => void;
  #choice: Consent | "en-attente" = "en-attente";
  #pending: unknown[][] = [];
  #bootstrapped = false;

  constructor(
    config: MatomoConfig,
    consent: ConsentSource,
    load: (url: string) => void = () => {},
  ) {
    this.#config = config;
    this.#load = load;
    consent.follow((choice) => this.#apply(choice));
  }

  track(event: AudienceEvent): void {
    if (this.#choice === "refus") return;
    const command = trackEventOf(event);
    if (this.#choice === "en-attente") this.#pending.push(command);
    else queue().push(command);
  }

  #apply(choice: Consent) {
    const pending = this.#pending;
    this.#pending = [];
    this.#choice = choice;
    if (choice === "refus") return;
    if (!this.#bootstrapped) this.#bootstrap();
    queue().push(...pending);
  }

  #bootstrap() {
    const { url, siteId } = this.#config;
    queue().push(
      ["disableCookies"],
      ["setTrackerUrl", `${url}matomo.php`],
      ["setSiteId", siteId],
      ["trackPageView"],
    );
    this.#load(url);
    this.#bootstrapped = true;
  }
}

type Env = {
  PROD?: boolean;
  VITE_MATOMO_ENABLED?: string;
  VITE_MATOMO_URL?: string;
  VITE_MATOMO_SITE_ID?: string;
};

const CATEGORY = "simulateur";
const DEFAULT_URL = "https://stats.beta.gouv.fr/";
const DEFAULT_SITE_ID = "275";

function queue(): unknown[][] {
  window._paq ??= [];
  return window._paq;
}

function trackEventOf({ name, serviceId, value }: AudienceEvent): unknown[] {
  const command: unknown[] = ["trackEvent", CATEGORY, name];
  if (serviceId !== undefined) command.push(serviceId);
  if (value !== undefined) {
    if (serviceId === undefined) command.push("");
    command.push(value);
  }
  return command;
}
