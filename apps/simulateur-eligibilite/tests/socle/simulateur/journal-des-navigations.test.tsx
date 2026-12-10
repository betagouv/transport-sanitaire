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

const duType = (envoyes: AnalyticsEvent[], type: AnalyticsEvent["type"]) =>
  envoyes.filter((envoye) => envoye.type === type);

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

    expect(duType(envoyes, "navigation_clicked")).toEqual([
      expect.objectContaining({
        screen: "P1",
        page_id: "accompagnements",
        activity_origin: "user",
      }),
    ]);
  });

  it("« Précédent » sur le premier résultat dit son écran", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();
    await allerAuResultat(user);

    await user.click(bouton("Précédent"));

    expect(duType(envoyes, "navigation_clicked")).toContainEqual(
      expect.objectContaining({ screen: "R2", activity_origin: "user" }),
    );
  });

  it("« Précédent » sur le document dit son écran", async () => {
    const { user, envoyes } = await ouvrirAvecUnJournal();
    await allerAuCerfa(user);

    await user.click(bouton("Précédent"));

    expect(duType(envoyes, "navigation_clicked")).toContainEqual(
      expect.objectContaining({ screen: "R3", activity_origin: "user" }),
    );
  });
});
