// Le texte médical se relit en fin de P3, sur la PMT et la DAP : le champ « Éléments
// d’ordre médical » vient sous les dernières questions, prérempli du texte
// composé, avec la phrase de l'éditeur et le compteur mesuré sur le gabarit.
// Trop long, « Terminer » attend. Raccourci, il s'écrit tel quel sur le volet
// médical du document.

import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import { casDUsageDuCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { drawnOn } from "../../../socle/cerfa/pdf-aplati";
import { ouvrirLeSimulateur } from "../../../socle/simulateur/questionnaire";
import { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import { completerP3 } from "../completer-p3";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";

await model.core.seeds();

const CHAMP = { name: "Éléments d’ordre médical" };
const TIENT =
  "Ce texte figurera sur le volet médical de la prescription. Vous pouvez le modifier si nécessaire.";
const TROP_LONG =
  "Ce texte est trop long pour tenir sur le volet médical de la prescription. Raccourcissez-le pour continuer.";
const COMPTEUR = /(\d+) \/ (\d+) caractères$/;
const TERMINER = { name: "Terminer" };

let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  RattachementSessionService.ranger(null);
  ecoute = ecouterLesTelechargements();
});

afterEach(() => ecoute.arreter());

describe("le texte médical, en fin de P3 d'une PMT", () => {
  it("s'affiche prérempli, avec la phrase de l'éditeur et le compteur du gabarit", async () => {
    await jusquAuTexteMedical();
    const champ = screen.getByRole("textbox", CHAMP);

    const [saisis, maximum] = await compteurDe(champ);

    expect((champ as HTMLTextAreaElement).value).not.toBe("");
    expect(saisis).toBe(
      Array.from((champ as HTMLTextAreaElement).value).length,
    );
    expect(maximum).toBeGreaterThan(saisis);
    expect(champ).toHaveAccessibleDescription(expect.stringContaining(TIENT));
    expect(screen.getByRole("button", TERMINER)).toBeEnabled();
  });

  it("trop long, a la phrase de l'éditeur, et « Terminer » attend", async () => {
    const user = await jusquAuTexteMedical();
    const champ = screen.getByRole("textbox", CHAMP);
    await compteurDe(champ);

    await user.click(champ);
    await user.paste(" Hémodialyse trois fois par semaine.".repeat(30));

    await waitFor(() =>
      expect(champ).toHaveAccessibleDescription(
        expect.stringContaining(TROP_LONG),
      ),
    );
    expect(screen.getByRole("button", TERMINER)).toBeDisabled();
  });

  it("composé trop long pour le gabarit, retient « Terminer » d'emblée", async () => {
    await jusquAuTexteMedical("pmt-mineur-soins-continus");
    const champ = screen.getByRole("textbox", CHAMP);

    const [saisis, maximum] = await compteurDe(champ);

    expect(saisis).toBeGreaterThan(maximum);
    expect(champ).toHaveAccessibleDescription(
      expect.stringContaining(TROP_LONG),
    );
    expect(screen.getByRole("button", TERMINER)).toBeDisabled();
  });

  it("réécrit, s'écrit tel quel sur le document téléchargé", async () => {
    const user = await jusquAuTexteMedical();
    const champ = screen.getByRole("textbox", CHAMP);
    await compteurDe(champ);

    await user.clear(champ);
    await user.type(champ, "Dialyse péritonéale.");
    await user.click(screen.getByRole("button", TERMINER));
    const telecharger = await screen.findByRole("button", {
      name: "Télécharger",
    });
    await waitFor(() => expect(telecharger).toBeEnabled());
    await user.click(telecharger);
    await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));

    const pdf = await ecoute.telechargements[0]?.contenu();
    if (!pdf) throw new Error("Aucun téléchargement.");
    expect((await drawnOn(pdf)).texts).toContain("Dialyse péritonéale.");
  });
});

describe("le texte médical, en fin de P3 d'une DAP", () => {
  it("se relit de même, mesuré sur son gabarit", async () => {
    await jusquAuTexteMedical(
      "issue-dap-sans-urgence",
      "Compléter la demande d’accord préalable",
    );
    const champ = screen.getByRole("textbox", CHAMP);

    const [saisis, maximum] = await compteurDe(champ);

    expect(saisis).toBe(
      Array.from((champ as HTMLTextAreaElement).value).length,
    );
    expect(maximum).toBeGreaterThan(0);
  });
});

// ---- implémentation ----

// La seed `id`, menée par P3 jusqu'au texte à relire.
async function jusquAuTexteMedical(
  id = "issue-pmt",
  completer = "Compléter la prescription",
) {
  const SEED = SEEDS.filter((seed) => seed.id === id);
  const user = await ouvrirLeSimulateur({
    modele: MODELE_AUX_GABARITS_DU_DISQUE,
    seeds: SEED,
    cerfa: casDUsageDuCerfa(),
  });
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${SEED[0]?.label}` }),
  );
  await user.click(await screen.findByRole("button", { name: completer }));
  await completerP3(user, () => screen.queryByRole("textbox", CHAMP) !== null);
  return user;
}

// « saisis / maximum », sous le champ, une fois la mesure chargée.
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
