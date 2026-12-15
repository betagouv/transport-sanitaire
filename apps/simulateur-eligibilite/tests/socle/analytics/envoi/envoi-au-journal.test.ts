import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterEach, describe, expect, it } from "vitest";
import { ServerJournal } from "../../../../front/socle/analytics/envoi/server-journal.adapter";
import { creerApp } from "../../../../server/app.ts";
import { createContainer } from "../../../../server/container.ts";
import type { JournalEntry } from "../../../../server/journal/journal-entry.entity.ts";
import { MemoryJournal } from "../../../../server/journal/memory-journal.adapter.ts";
import type { AnalyticsEvent } from "../../../../shared/analytics/analytics-event.types.ts";
import { snapshotReferentiel } from "../../../../shared/snapshot-referentiel.adapter.ts";
import { BUILD, simulationStarted } from "../../journal/evenements.ts";
import { type AppDeTest, demarrer } from "../../server/serveur-de-test.ts";
import { ConsentementDeTest } from "./consentement-de-test.ts";

let app: AppDeTest;
afterEach(() => app.close());

const evenement = simulationStarted;
const suivi = new ConsentementDeTest("suivi");
const DELAI_D_UNE_SEULE_NOUVELLE_TENTATIVE_EN_MS = 60_000;

async function journalDuServeur(journal = new MemoryJournal()) {
  app = await demarrer(snapshotReferentiel, { journal });
  servirLaPageSurLOrigineDuServeur(app.base);
  return journal;
}

type HappyDomWindow = { happyDOM: { setURL: (url: string) => void } };

function servirLaPageSurLOrigineDuServeur(base: string) {
  (window as unknown as HappyDomWindow).happyDOM.setURL(base);
}

class JournalIndisponible extends MemoryJournal {
  #echecs: number;

  constructor(echecs: number) {
    super();
    this.#echecs = echecs;
  }

  override async append(entry: JournalEntry): Promise<void> {
    if (this.#echecs-- > 0) throw new Error("la base ne répond pas");
    return super.append(entry);
  }
}

async function serveurSature(refus: number, journal: MemoryJournal) {
  const sature = express();
  sature.post("/api/journal/v1/events", (_req, res, next) => {
    if (refus-- > 0) res.status(429).json({ error: "trop de requêtes" });
    else next();
  });
  sature.use(
    creerApp(
      createContainer({
        referentiel: snapshotReferentiel,
        journal,
        journalReadToken: undefined,
        environment: "test",
        build: BUILD,
        etablissementsDiffuses: undefined,
        daterLesPremieresSimulations: false,
      }),
    ),
  );
  const srv = await new Promise<Server>((resolve) => {
    const s = sature.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  app = {
    base,
    close: () => new Promise<void>((resolve) => srv.close(() => resolve())),
  };
  servirLaPageSurLOrigineDuServeur(base);
}

describe("envoi au journal des parcours", () => {
  it("réessaie quand le journal ne répond pas, puis l'écrit", async () => {
    const journal = await journalDuServeur(new JournalIndisponible(2));

    await new ServerJournal(suivi, { delays: [0, 0, 0, 0] }).record(evenement);

    expect((await journal.find("s-1:1"))?.event).toEqual(evenement);
  });

  it("réessaie quand le serveur a reçu trop d'écritures dans la minute", async () => {
    const journal = new MemoryJournal();
    await serveurSature(2, journal);

    await new ServerJournal(suivi, { delays: [0, 0, 0, 0] }).record(evenement);

    expect((await journal.find("s-1:1"))?.event).toEqual(evenement);
  });

  it("ne réessaie pas un événement que le contrat refuse", async () => {
    const journal = await journalDuServeur();
    const horsContrat = { ...evenement, reponse: "domicile" } as AnalyticsEvent;

    await new ServerJournal(suivi, {
      delays: [DELAI_D_UNE_SEULE_NOUVELLE_TENTATIVE_EN_MS],
    }).record(horsContrat);

    expect(await journal.find("s-1:1")).toBeUndefined();
  });

  it("n'envoie rien quand le prescripteur s'oppose à la mesure", async () => {
    const journal = await journalDuServeur();
    const refus = new ConsentementDeTest("refus");

    await new ServerJournal(refus).record(evenement);

    expect(await journal.find("s-1:1")).toBeUndefined();
  });
});
