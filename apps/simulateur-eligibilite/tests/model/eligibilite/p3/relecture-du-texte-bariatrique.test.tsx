import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Simulation, TextEdits } from "../../../../core/socle/simulation";
import { AnalyticsProvider } from "../../../../front/socle/analytics";
import { CerfaUseCasesProvider } from "../../../../front/socle/cerfa";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import {
  SheetUseCasesProvider,
  Simulateur,
} from "../../../../front/socle/simulateur";
import { casDUsageDuCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { drawnOn } from "../../../socle/cerfa/pdf-aplati";
import { casDUsageDeLaFeuilleFactice } from "../../../socle/simulateur/pdf-factice-de-la-feuille";
import { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";
import { DAP, PMT, type Reponses } from "../r3/reponses-du-cerfa";

const CHAMP = { name: "Éléments d’ordre médical" };
const COMPTEUR = /(\d+) \/ (\d+) caractères$/;
const TERMINER = { name: "Suivant" };

let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  RattachementSessionService.ranger(null);
  ecoute = ecouterLesTelechargements();
});

afterEach(() => ecoute.arreter());

describe("le texte médical bariatrique, en fin de P3", () => {
  const MESSAGE =
    "Le niveau de transport bariatrique a changé. Vérifiez la mention dans votre texte.";
  const MENTION_1 = "transport bariatrique de niveau 1";
  const MENTION_2 = "transport bariatrique de niveau 2";
  const COMPOSE_1 = `Ce déplacement concerne une séance de dialyse en centre ; ${MENTION_1}.`;

  const reponsesBariatriques = (
    niveau: "1_NIVEAU_1" | "2_NIVEAU_2" | undefined,
    base: Reponses = PMT,
  ): Reponses => {
    const { "Q1.3.bariatrique": _tranche, ...reste } = base;
    return {
      ...reste,
      "Q1.2": ["8_BRANCARDAGE"],
      "Q1.3": ["1_FORTE_CORPULENCE", "5_DIALYSE"],
      "Q1.3.a": "1_OUI",
      ...(niveau === undefined ? {} : { "Q1.3.bariatrique": niveau }),
    };
  };

  const simulationBariatrique = (
    niveau: "1_NIVEAU_1" | "2_NIVEAU_2" | undefined,
    edits = TextEdits.none(),
    base: Reponses = PMT,
  ) => {
    const reprise = Simulation.resume(
      MODELE_AUX_GABARITS_DU_DISQUE.core,
      reponsesBariatriques(niveau, base),
    );
    if (reprise.stage.name !== "cerfa")
      throw new Error("La simulation n'atteint pas le complément.");
    return reprise.reopen().withEdits(edits);
  };

  const afficher = (simulation: Simulation) => {
    const vue = render(
      <AnalyticsProvider value={null}>
        <CerfaUseCasesProvider value={casDUsageDuCerfa()}>
          <SheetUseCasesProvider value={casDUsageDeLaFeuilleFactice()}>
            <Simulateur
              model={MODELE_AUX_GABARITS_DU_DISQUE}
              onNewSimulation={() => {}}
              resumedSimulation={simulation}
            />
          </SheetUseCasesProvider>
        </CerfaUseCasesProvider>
      </AnalyticsProvider>,
    );
    return { user: userEvent.setup(), ...vue };
  };

  const editsAvec = (texte: string) =>
    TextEdits.none()
      .draft("elements_medicaux", texte)
      .accept("elements_medicaux", COMPOSE_1);

  it("texte composé, niveau 1 : porte la mention 1, sans message", async () => {
    afficher(simulationBariatrique("1_NIVEAU_1"));
    const champ = screen.getByRole("textbox", CHAMP);

    await compteurDe(champ);

    expect(champ).toHaveValue(COMPOSE_1);
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it("texte composé, niveau 2 : remplace la mention, sans doublon ni message", async () => {
    afficher(simulationBariatrique("2_NIVEAU_2"));
    const champ = screen.getByRole("textbox", CHAMP);
    const valeur = (champ as HTMLTextAreaElement).value;

    await compteurDe(champ);

    expect(valeur).toContain(MENTION_2);
    expect(valeur).not.toContain(MENTION_1);
    expect(valeur.split(MENTION_2)).toHaveLength(2);
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it.each(["Mon texte à moi", ""] as const)(
    "texte retouché (%j), niveau 2 : garde la saisie et affiche le message",
    async (texte) => {
      afficher(simulationBariatrique("2_NIVEAU_2", editsAvec(texte)));

      expect(screen.getByRole("textbox", CHAMP)).toHaveValue(texte);
      expect(screen.getByText(MESSAGE)).toBeInTheDocument();
    },
  );

  it("niveau retiré : garde le texte retouché et affiche le message", async () => {
    afficher(simulationBariatrique(undefined, editsAvec("Mon texte à moi")));

    expect(screen.getByRole("textbox", CHAMP)).toHaveValue("Mon texte à moi");
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
  });

  it("retour au niveau 1 : le message disparaît", async () => {
    afficher(simulationBariatrique("1_NIVEAU_1", editsAvec("Mon texte à moi")));

    expect(screen.getByRole("textbox", CHAMP)).toHaveValue("Mon texte à moi");
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it("une nouvelle retouche efface le message", async () => {
    const { user } = afficher(
      simulationBariatrique("2_NIVEAU_2", editsAvec("Mon texte à moi")),
    );
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();

    await user.type(screen.getByRole("textbox", CHAMP), " !");

    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it("le message ne bloque pas « Suivant » et ne figure pas dans le PDF", async () => {
    const { user } = afficher(
      simulationBariatrique("2_NIVEAU_2", editsAvec("Mon texte à moi")),
    );
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
    await remplirIdentite(user);
    const bouton = screen.getByRole("button", TERMINER);
    await waitFor(() => expect(bouton).toBeEnabled());

    await user.click(bouton);
    const telecharger = await screen.findByRole("button", {
      name: "Télécharger",
    });
    await waitFor(() => expect(telecharger).toBeEnabled());
    await user.click(telecharger);
    await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));
    const pdf = await ecoute.telechargements[0]?.contenu();
    if (!pdf) throw new Error("Aucun téléchargement.");
    const { texts } = await drawnOn(pdf);

    expect(texts.join(" ")).toContain("Mon texte à moi");
    expect(texts.join(" ")).not.toContain(MESSAGE);
  });

  it("un texte qui déborde après la mention bloque « Suivant » (cas 21)", async () => {
    const long = "Suivi pluridisciplinaire au long cours ".repeat(20).trim();
    const { user } = afficher(
      simulationBariatrique("1_NIVEAU_1", TextEdits.none(), {
        ...DAP,
        "Q3.4.distance": long,
      }),
    );
    await remplirIdentite(user);
    const champ = screen.getByRole("textbox", CHAMP);
    const [saisis, maximum] = await compteurDe(champ);

    expect((champ as HTMLTextAreaElement).value).toContain(MENTION_1);
    expect(saisis).toBeGreaterThan(maximum);
    await waitFor(() =>
      expect(screen.getByRole("button", TERMINER)).toBeDisabled(),
    );
  });
});

async function remplirIdentite(user: ReturnType<typeof userEvent.setup>) {
  const champ = (nom: string) => screen.getByRole("textbox", { name: nom });
  await user.type(
    champ("Nom de naissance de la personne transportée"),
    "Le Goff",
  );
  await user.type(champ("Prénom de la personne transportée"), "Anne-Claire");
}

async function compteurDe(champ: HTMLElement): Promise<[number, number]> {
  const [, saisis, maximum] = await waitFor(() => {
    const trouve = (champ.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .match(COMPTEUR);
    if (!trouve) throw new Error("Le compteur n'est pas encore là.");
    return trouve;
  });
  return [Number(saisis), Number(maximum)];
}
