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
const TERMINER = { name: "Suivant" };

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

  it("trop long, a la phrase de l'éditeur, et « Suivant » attend", async () => {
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

  it("composé trop long pour le gabarit, retient « Suivant » d'emblée", async () => {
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

describe("le texte médical, quand sa source change après le second résultat", () => {
  const DAP = [
    "issue-dap-sans-urgence",
    "Compléter la demande d’accord préalable",
  ] as const;
  const DISTANCE = { name: /^Justification médicale du lieu de soins éloigné/ };

  it.each(["Texte réécrit.", ""])(
    "conserve la saisie %j pendant un aller-retour dans le complément",
    async (texte) => {
      const user = await jusquAuTexteMedical(...DAP);
      const champ = screen.getByRole("textbox", CHAMP);
      await compteurDe(champ);
      await user.clear(champ);
      if (texte) await user.type(champ, texte);

      await changerLaJustification(user, "Centre expert de Lyon");

      expect(screen.getByRole("textbox", CHAMP)).toHaveValue(texte);
    },
  );

  it("réécrit par le prescripteur, reste tel quel jusqu'au document exporté", async () => {
    const user = await jusquAuTexteMedical(...DAP);
    const champ = screen.getByRole("textbox", CHAMP);
    await compteurDe(champ);
    await user.clear(champ);
    await user.type(champ, "Texte réécrit.");
    await user.click(screen.getByRole("button", TERMINER));

    await changerLaJustification(user, "Centre expert de Lyon");

    expect(screen.getByRole("textbox", CHAMP)).toHaveValue("Texte réécrit.");
    const { texts } = await drawnOn(await documentExporte(user));
    expect(texts).toContain("Texte réécrit.");
    expect(texts.join(" ")).not.toContain("Centre expert de Lyon");
  });

  it("encore composé, se recompose de la nouvelle source jusqu'au document exporté", async () => {
    const user = await jusquAuTexteMedical(...DAP);
    await compteurDe(screen.getByRole("textbox", CHAMP));
    await user.click(screen.getByRole("button", TERMINER));

    await changerLaJustification(user, "Centre expert de Lyon");

    const { texts } = await drawnOn(await documentExporte(user));
    expect(texts.join(" ")).toContain("Centre expert de Lyon");
  });

  async function changerLaJustification(user: User, texte: string) {
    await user.click(await screen.findByRole("button", { name: "Précédent" }));
    while (!screen.queryByRole("textbox", DISTANCE))
      await user.click(screen.getByRole("button", { name: "Précédent" }));
    const justification = screen.getByRole("textbox", DISTANCE);
    await user.clear(justification);
    await user.type(justification, texte);
    await completerP3(
      user,
      () => screen.queryByRole("textbox", CHAMP) !== null,
    );
    await compteurDe(screen.getByRole("textbox", CHAMP));
  }
});

async function documentExporte(user: User): Promise<Uint8Array> {
  await user.click(screen.getByRole("button", TERMINER));
  const telecharger = await screen.findByRole("button", {
    name: "Télécharger",
  });
  await waitFor(() => expect(telecharger).toBeEnabled());
  await user.click(telecharger);
  await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));
  const pdf = await ecoute.telechargements[0]?.contenu();
  if (!pdf) throw new Error("Aucun téléchargement.");
  return pdf;
}

type User = Awaited<ReturnType<typeof jusquAuTexteMedical>>;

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
  await remplirIdentite(user);
  return user;
}

async function remplirIdentite(user: User) {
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
