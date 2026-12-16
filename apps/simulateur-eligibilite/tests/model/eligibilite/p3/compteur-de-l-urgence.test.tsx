import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import { casDUsageDuCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { ouvrirLeSimulateur } from "../../../socle/simulateur/questionnaire";
import { completerP3 } from "../completer-p3";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";

await model.core.seeds();

const Q3_5 = { name: /^Quelle précision faut-il apporter sur l’urgence/ };
const DEBORDE =
  "Raccourcissez la précision sur l’urgence pour pouvoir imprimer ou télécharger le document.";
const COMPTEUR = /^(\d+) \/ (\d+) caractères$/;

beforeEach(() => RattachementSessionService.ranger(null));

describe("la précision de l'urgence, en P3", () => {
  it("attend la mesure puis permet de la relancer sans perdre la précision", async () => {
    const cerfa = casDUsageDuCerfa();
    let echouer: (cause: Error) => void = () => {};
    const tentative = new Promise<never>((_, reject) => {
      echouer = reject;
    });
    vi.spyOn(cerfa.measureTheStrictTexts, "execute").mockReturnValueOnce(
      tentative,
    );
    const user = await jusquAQ35(cerfa);
    const champ = screen.getByRole("textbox", Q3_5);
    const suivant = screen.getByRole("button", { name: "Suivant" });
    await user.type(champ, "Douleur thoracique");
    expect(suivant).toBeDisabled();

    echouer(new Error("Gabarit indisponible"));
    const reessayer = await screen.findByRole("button", { name: "Réessayer" });
    expect(suivant).toBeDisabled();
    await user.click(reessayer);

    await compteur();
    expect(champ).toHaveValue("Douleur thoracique");
    expect(suivant).toBeEnabled();
  });

  it("compte ce qui est saisi contre le maximum mesuré sur la DAP", async () => {
    const user = await jusquAQ35();
    const champ = screen.getByRole("textbox", Q3_5);

    await user.type(champ, "Douleur thoracique");

    const [saisis, maximum] = await compteur();
    expect(saisis).toBe(18);
    expect(maximum).toBeGreaterThan(18);
    expect(champ).not.toHaveAttribute("maxlength");
    expect(screen.queryByText(DEBORDE)).toBeNull();
  });

  it("trop longue, a le message de l'éditeur, et retient « Suivant »", async () => {
    const user = await jusquAQ35();
    const champ = screen.getByRole("textbox", Q3_5);

    await user.type(champ, "Douleur thoracique aiguë ".repeat(4));

    expect(await screen.findByText(DEBORDE)).toBeInTheDocument();
    const [saisis, maximum] = await compteur();
    expect(saisis).toBeGreaterThan(maximum);
    expect(screen.getByRole("button", { name: "Suivant" })).toBeDisabled();
  });

  it("raccourcie, garde sa saisie et laisse passer", async () => {
    const user = await jusquAQ35();
    const champ = screen.getByRole("textbox", Q3_5);
    await user.type(champ, "Douleur thoracique aiguë ".repeat(4));
    await screen.findByText(DEBORDE);

    await user.clear(champ);
    await user.type(champ, "Douleur thoracique");

    await waitFor(() => expect(screen.queryByText(DEBORDE)).toBeNull());
    expect(screen.getByRole("button", { name: "Suivant" })).toBeEnabled();
  });

  it("coupée d'un retour à la ligne, ne tient pas", async () => {
    const user = await jusquAQ35();

    await user.type(screen.getByRole("textbox", Q3_5), "Douleur{Enter}aiguë");

    expect(await screen.findByText(DEBORDE)).toBeInTheDocument();
  });

  it("blanche, se dit avec la phrase de l'éditeur", async () => {
    const user = await jusquAQ35();

    await user.type(screen.getByRole("textbox", Q3_5), "   ");

    expect(await screen.findByText("Précisez l’urgence.")).toBeInTheDocument();
  });
});

const SEED = SEEDS.filter(({ id }) => id === "issue-dap-urgence-attestee");

async function jusquAQ35(cerfa = casDUsageDuCerfa()) {
  const user = await ouvrirLeSimulateur({
    modele: MODELE_AUX_GABARITS_DU_DISQUE,
    seeds: SEED,
    cerfa,
  });
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${SEED[0]?.label}` }),
  );
  await user.click(
    await screen.findByRole("button", {
      name: "Compléter la demande d’accord préalable",
    }),
  );
  await completerP3(user, () => screen.queryByRole("textbox", Q3_5) !== null);
  return user;
}

async function compteur(): Promise<[number, number]> {
  const texte = await waitFor(() => {
    const trouve = screen.getByText(COMPTEUR).textContent ?? "";
    return trouve;
  });
  const [, saisis, maximum] = texte.match(COMPTEUR) ?? [];
  return [Number(saisis), Number(maximum)];
}
