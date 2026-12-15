import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { journalDeTest } from "../analytics/envoi/journal-de-test";
import {
  ACCOMPAGNEMENTS,
  BOISSON,
  bouton,
  caseACocher,
  ouvrirLeSimulateur,
  question,
} from "../simulateur/questionnaire";

type User = Awaited<ReturnType<typeof ouvrirLeSimulateur>>;

async function charger(user: User, scenario: object) {
  const fichier = new File([JSON.stringify(scenario)], "cas.json", {
    type: "application/json",
  });
  await user.upload(screen.getByLabelText("Fichier de recette JSON"), fichier);
}

describe("rejouer un cas de recette", () => {
  it("ouvre une page déjà répondue et restaure le brouillon de la trace", async () => {
    const user = await ouvrirLeSimulateur();
    await charger(user, {
      title: "chemin parcouru",
      currentPage: "accompagnements",
      answers: { boisson: "the", accompagnements: ["sucre"] },
      draft: { accompagnements: ["lait"] },
    });

    expect(await question(ACCOMPAGNEMENTS)).toHaveAccessibleName(
      /^accompagnements Avec quoi/,
    );
    expect(caseACocher("Du lait")).toBeChecked();
    await user.click(bouton("Voir le résultat"));
    expect(await screen.findByText("Commande : thé, lait")).toBeInTheDocument();
  });

  it("recalcule le résultat avec les réponses et ne mesure pas le parcours rejoué", async () => {
    const { analytics, envoyes } = journalDeTest();
    const user = await ouvrirLeSimulateur({ analytics });
    const mesureAvantImport = envoyes.slice();
    await charger(user, {
      screen: "résultat",
      answers: { boisson: "the", accompagnements: ["lait"] },
      cibles: { commande: "café" },
    });

    expect(await screen.findByText("Commande : thé, lait")).toBeInTheDocument();
    await user.click(bouton("Précédent"));
    await question(ACCOMPAGNEMENTS);
    expect(envoyes).toEqual(mesureAvantImport);
  });

  it("ouvre la première page à compléter lorsque l'écran demandé est inaccessible", async () => {
    const user = await ouvrirLeSimulateur();
    await charger(user, { screen: "résultat", answers: { boisson: "the" } });

    await question(ACCOMPAGNEMENTS);
    expect(
      await screen.findByText(/Écran demandé : « résultat »/),
    ).toHaveTextContent("Écran ouvert : « accompagnements »");
  });

  it("laisse le parcours ouvert si le scénario ne correspond pas au modèle", async () => {
    const user = await ouvrirLeSimulateur();
    await charger(user, { screen: "résultat", answers: { boisson: 1 } });

    expect(await screen.findByRole("alert")).toHaveTextContent("« boisson »");
    await question(BOISSON);
  });
});
