import { cleanup, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  page,
  QuestionFactory,
  Reading,
  ReadingFactory,
} from "../../../core/socle";
import type { Model } from "../../../front/socle/model.types";
import {
  audienceDeTest,
  nomsEtValeurs,
} from "../analytics/envoi/audience-de-test";
import { modeleDeTest } from "../modele-de-test";
import {
  ACCOMPAGNEMENTS,
  BOISSON,
  bouton,
  ouvrirLeSimulateur,
  question,
  radio,
} from "./questionnaire";

// L'adresse de la page suit la position de la simulation (ADR-0041) : un rang,
// rien de ses réponses. Le bouton Retour du navigateur y revient, une adresse
// refusée revient à la page ouverte, et un rechargement recommence. La mesure
// d'audience n'en voit rien : pas d'évènement de plus. Testé par la vraie
// application, sur le questionnaire factice.

let mesure: ReturnType<typeof audienceDeTest>;
const evenements = () => nomsEtValeurs(mesure.mesures);
const adresse = () => window.location.hash;

beforeEach(() => {
  mesure = audienceDeTest();
});

// Le thé choisi : la page des accompagnements, au rang 2.
async function choisirUnThe() {
  const user = await ouvrirLeSimulateur({ analytics: mesure.analytics });
  await question(BOISSON);
  await user.click(radio("Un thé"));
  await question(ACCOMPAGNEMENTS);
  return user;
}

describe("l'adresse de la page", () => {
  it("donne le rang de la page ouverte", async () => {
    const user = await ouvrirLeSimulateur();
    await question(BOISSON);
    await waitFor(() => expect(adresse()).toBe("#/etape/1"));

    await user.click(radio("Un thé"));

    await question(ACCOMPAGNEMENTS);
    await waitFor(() => expect(adresse()).toBe("#/etape/2"));
  });

  it("revient en arrière, puis en avant, par les boutons du navigateur", async () => {
    await choisirUnThe();

    // L'adresse s'écrit dans un effet, et `popstate` puis `hashchange` suivent
    // un même geste : la page peut se remonter, ou l'adresse s'écrire, un
    // instant après qu'on l'a trouvée. On la relit jusqu'à ce qu'elle tienne.
    window.history.back();
    await waitFor(() =>
      expect(screen.getByRole("group", BOISSON)).toBeInTheDocument(),
    );
    expect(radio("Un thé")).toBeChecked();

    window.history.forward();
    await waitFor(() =>
      expect(screen.getByRole("group", ACCOMPAGNEMENTS)).toBeInTheDocument(),
    );
  });

  it("refusée, revient à la page ouverte", async () => {
    await choisirUnThe();

    window.location.hash = "#/etape/9";

    await waitFor(() => expect(adresse()).toBe("#/etape/2"));
    expect(screen.getByRole("group", ACCOMPAGNEMENTS)).toBeInTheDocument();
  });

  it("après un rechargement, recommence au début", async () => {
    await choisirUnThe();
    cleanup();

    await ouvrirLeSimulateur();

    expect(await question(BOISSON)).toBeInTheDocument();
    expect(radio("Un thé")).not.toBeChecked();
    await waitFor(() => expect(adresse()).toBe("#/etape/1"));
  });

  it("ne compte pas d'évènement", async () => {
    await choisirUnThe();
    const envoyes = evenements().length;

    window.history.back();
    await question(BOISSON);

    expect(evenements()).toHaveLength(envoyes);
  });
});

describe("une correction", () => {
  it("n'est pas une étape de plus pour la mesure d'audience", async () => {
    const user = await ouvrirLeSimulateur({
      modele: AVEC_UNE_ALERTE,
      analytics: mesure.analytics,
    });
    await user.click(await screen.findByLabelText("À domicile"));
    await user.click(await screen.findByLabelText("En espèces"));

    await user.click(screen.getByRole("link", { name: "Revoir la livraison" }));
    await waitFor(() => expect(adresse()).toBe("#/etape/1?retour=2"));
    await user.click(await screen.findByLabelText("En point relais"));
    await user.click(bouton("Suivant"));
    await user.click(await screen.findByRole("button", { name: "Suivant" }));

    expect(await screen.findByLabelText("Une note ?")).toBeInTheDocument();
    expect(evenements()).toEqual([
      "simulation_start",
      ["simulation_step", 2],
      ["simulation_step", 3],
    ]);
  });
});

// ---- implémentation ----

type Questions = {
  livraison: "domicile" | "relais";
  mode: "carte" | "especes";
  note: string;
};

const nouvelle = new QuestionFactory<Questions>();
const given = new ReadingFactory<Questions>();

// Le modèle de test, sur un questionnaire dont la deuxième page peut
// contredire la première.
const AVEC_UNE_ALERTE: Model = {
  ...modeleDeTest,
  core: {
    ...modeleDeTest.core,
    questionnaire: [
      {
        id: "commande",
        title: "Questionnaire factice",
        pages: [
          page(
            "livraison",
            nouvelle
              .singleChoice("livraison", "Comment livrer ?")
              .possibleAnswers({
                domicile: "À domicile",
                relais: "En point relais",
              }),
          ),
          page(
            "mode",
            nouvelle
              .singleChoice("mode", "Comment payer ?")
              .possibleAnswers({ carte: "Par carte", especes: "En espèces" })
              .inconsistentWhen(
                given
                  .question("livraison")
                  .answer()
                  .is("domicile")
                  .and(given.question("mode").answer().is("especes")),
                "Les espèces ne se paient pas à la livraison.",
                {
                  revisit: Reading.constant([
                    { label: "Revoir la livraison", question: "livraison" },
                  ]),
                },
              ),
          ),
          page("note", nouvelle.text("note", "Une note ?")),
        ],
      },
    ],
  } as Model["core"],
};
