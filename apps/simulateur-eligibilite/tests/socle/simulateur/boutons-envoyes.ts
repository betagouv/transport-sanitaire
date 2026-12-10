import { Reading } from "../../../core/socle";
import type { Intent, Model } from "../../../front/socle/model.types";
import type { AnalyticsEvent } from "../../../shared/analytics/analytics-event.types";
import { journalDeTest } from "../analytics/envoi/journal-de-test";
import { modeleDeTest } from "../modele-de-test";
import { ouvrirLeSimulateur } from "./questionnaire";

export const LIBELLE_DE_L_AVIS = "Donnez votre avis";

export const venuPour = (intent: Intent, modele = modeleDeTest): Model => ({
  ...modele,
  core: { ...modele.core, intent: Reading.constant(intent) },
  feedback: { url: "https://exemple.test/avis", label: LIBELLE_DE_L_AVIS },
});

export async function ouvrirAvecUnJournal(
  options: Parameters<typeof ouvrirLeSimulateur>[0] = {},
) {
  const { analytics, envoyes } = journalDeTest();
  const user = await ouvrirLeSimulateur({ analytics, ...options });
  return { user, envoyes };
}

export const boutons = (envoyes: AnalyticsEvent[]) =>
  envoyes
    .filter(({ type }) => DES_BOUTONS.includes(type))
    .map(
      ({ type, button_id, artifact_id, document_id, revision, screen }) =>
        `${type} ${button_id ?? "-"} ${artifact_id ?? document_id ?? revision} ${screen}`,
    );

export const sansRang = (envoyes: AnalyticsEvent[], type: string) =>
  envoyes
    .filter((event) => event.type === type)
    .map(({ event_id: _id, sequence: _rang, occurred_at: _date, ...e }) => e);

export function sansDialogue() {
  window.print = () => {};
  document.addEventListener("click", sansOnglet);
  return {
    arreter() {
      Reflect.deleteProperty(window, "print");
      document.removeEventListener("click", sansOnglet);
    },
  };
}

const DES_BOUTONS: readonly string[] = [
  "button_exposed",
  "button_clicked",
  "feedback_exposed",
  "feedback_clicked",
  "document_print_requested",
  "document_download_requested",
  "document_download_succeeded",
];

function sansOnglet(event: Event) {
  if (event.target instanceof HTMLAnchorElement && event.target.target)
    event.preventDefault();
}
