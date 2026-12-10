import { describe, expect, it } from "vitest";
import type { AnalyticsEvent } from "../../../shared/analytics/analytics-event.types";
import { journalDeTest } from "../analytics/envoi/journal-de-test";
import {
  ACCOMPAGNEMENTS,
  allerAuCerfa,
  allerAuResultat,
  BOISSON,
  bouton,
  ouvrirLeSimulateur,
  question,
  radio,
} from "./questionnaire";

const clics = (envoyes: AnalyticsEvent[]) =>
  envoyes
    .filter(({ type }) => type === "navigation_clicked")
    .map(({ screen, page_id, activity_origin }) => ({
      screen,
      page: page_id ?? null,
      origine: activity_origin,
    }));

async function ouvrirAvecUnJournal() {
  const { analytics, envoyes } = journalDeTest();
  const user = await ouvrirLeSimulateur({ analytics });
  await question(BOISSON);
  return { user, envoyes };
}

describe("le journal des navigations", () => {
  it("« Précédent » en questionnaire dit la page quittée", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();
    await user.click(radio("Un thé"));
    await question(ACCOMPAGNEMENTS);

    await user.click(bouton("Précédent"));

    expect(clics(envoyes)).toEqual([
      { screen: "P1", page: "accompagnements", origine: "user" },
    ]);
  });

  it("« Précédent » sur le premier résultat dit son écran, sans page", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();
    await allerAuResultat(user);

    await user.click(bouton("Précédent"));

    expect(clics(envoyes)).toEqual([
      { screen: "R2", page: null, origine: "user" },
    ]);
  });

  it("« Précédent » sur le document dit son écran, sans page", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();
    await allerAuCerfa(user);

    await user.click(bouton("Précédent"));

    expect(clics(envoyes)).toEqual([
      { screen: "R3", page: null, origine: "user" },
    ]);
  });
});
