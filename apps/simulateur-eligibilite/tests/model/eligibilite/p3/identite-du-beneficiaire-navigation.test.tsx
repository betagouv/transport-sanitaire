import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import { casDUsageDuCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { drawnOn } from "../../../socle/cerfa/pdf-aplati";
import { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import {
  champ,
  DAP,
  MEDICAL,
  NAISSANCE,
  ouvrirEncoreLIdentite,
  ouvrirSurLIdentite,
  PMT,
  PRECEDENT,
  PRENOM,
  remplirIdentite,
  SUIVANT,
  telecharger,
  USAGE,
  type User,
} from "./identite-du-beneficiaire";

await R2.catalogue();
await model.core.seeds();

let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  RattachementSessionService.ranger(null);
  ecoute = ecouterLesTelechargements();
});

afterEach(() => ecoute.arreter());

describe("la navigation et le document", () => {
  it("« Suivant » reste inactif sans nom de naissance ou prénom, et actif sans nom d'usage", async () => {
    const user = await ouvrirSurLIdentite(...PMT);
    const bouton = screen.getByRole("button", SUIVANT);

    for (const { cas, saisie, actif } of [
      { cas: "rien", saisie: {}, actif: false },
      { cas: "prénom seul", saisie: { prenom: "Anne-Claire" }, actif: false },
      { cas: "nom d'usage seul", saisie: { usage: "Martin" }, actif: false },
      {
        cas: "nom de naissance seul",
        saisie: { naissance: "Le Goff" },
        actif: false,
      },
      {
        cas: "nom de naissance fait d'espaces",
        saisie: { naissance: "   ", prenom: "Anne-Claire", usage: "Martin" },
        actif: false,
      },
      {
        cas: "prénom fait d'espaces",
        saisie: { naissance: "Le Goff", prenom: "   ", usage: "Martin" },
        actif: false,
      },
      {
        cas: "nom de naissance et prénom, sans nom d'usage",
        saisie: { naissance: "Le Goff", prenom: "Anne-Claire" },
        actif: true,
      },
      {
        cas: "les trois",
        saisie: {
          naissance: "Le Goff",
          prenom: "Anne-Claire",
          usage: "Martin",
        },
        actif: true,
      },
    ]) {
      await ressaisir(user, saisie);
      expect(bouton.hasAttribute("disabled"), cas).toBe(!actif);
    }
  });

  it.each([PMT, DAP])(
    "%s : le texte médical trop long retient « Suivant », vide ne le retient pas",
    async (id, completer) => {
      const user = await ouvrirSurLIdentite(id, completer, {
        cerfa: casDUsageDuCerfa(),
      });
      await remplirIdentite(user);
      const medical = screen.getByRole("textbox", { name: MEDICAL });
      const bouton = screen.getByRole("button", SUIVANT);
      await waitFor(() => expect(bouton).toBeEnabled());

      await user.clear(medical);
      await user.click(medical);
      await user.paste(" Hémodialyse trois fois par semaine.".repeat(20));
      await waitFor(() => expect(bouton).toBeDisabled());

      await user.clear(medical);
      await waitFor(() => expect(bouton).toBeEnabled());
      await user.type(medical, "Dialyse.");

      await user.clear(champ(PRENOM));
      expect(bouton).toBeDisabled();
    },
  );

  it("restitue les trois saisies au retour de R3, puis régénère le PDF corrigé sous le même nom de fichier", async () => {
    const user = await ouvrirSurLIdentite(...PMT, {
      cerfa: casDUsageDuCerfa(),
    });
    await remplirIdentite(user, {
      naissance: "Le Goff",
      prenom: "Anne-Claire",
      usage: "Martin",
    });
    const medical = screen.getByRole("textbox", { name: MEDICAL });
    await user.clear(medical);
    await user.type(medical, "Dialyse péritonéale.");
    await user.click(screen.getByRole("button", SUIVANT));

    const premier = await telecharger(user, 1, ecoute);
    expect(premier.pdf.length).toBeGreaterThan(0);
    expect(premier.nom).toMatch(/^prescription-medicale-de-transport/);
    expect(premier.nom).not.toContain("Le Goff");
    expect((await drawnOn(premier.pdf)).texts.join(" ")).toContain(
      "Le Goff Martin Anne-Claire",
    );

    await user.click(screen.getByRole("button", PRECEDENT));
    expect(champ(NAISSANCE)).toHaveValue("Le Goff");
    expect(champ(PRENOM)).toHaveValue("Anne-Claire");
    expect(champ(USAGE)).toHaveValue("Martin");
    expect(screen.getByRole("textbox", { name: MEDICAL })).toHaveValue(
      "Dialyse péritonéale.",
    );

    await user.clear(champ(USAGE));
    await user.type(champ(USAGE), "Bernard");
    const medicalCorrige = screen.getByRole("textbox", { name: MEDICAL });
    await user.clear(medicalCorrige);
    await user.type(medicalCorrige, "Dialyse.");
    await user.click(screen.getByRole("button", SUIVANT));

    const second = await telecharger(user, 2, ecoute);
    expect(second.pdf.length).toBeGreaterThan(0);
    const textes = (await drawnOn(second.pdf)).texts.join(" ");
    expect(textes).toContain("Le Goff Bernard Anne-Claire");
    expect(textes).not.toContain("Martin");
    expect(textes).toContain("Dialyse.");
    expect(second.nom).toBe(premier.nom);
  });

  it("après un échec de génération, « Réessayer » repart des mêmes saisies", async () => {
    const cerfa = casDUsageDuCerfa();
    vi.spyOn(cerfa.generateTheCerfa, "execute").mockRejectedValueOnce(
      new Error("panne"),
    );
    const user = await ouvrirSurLIdentite(...PMT, { cerfa });
    await remplirIdentite(user);
    await user.click(screen.getByRole("button", SUIVANT));

    const reessayer = await screen.findByRole("button", {
      name: "Réessayer",
    });
    expect(champ(NAISSANCE)).toHaveValue("Le Goff");
    expect(champ(PRENOM)).toHaveValue("Anne-Claire");
    await user.click(reessayer);

    const { pdf } = await telecharger(user, 1, ecoute);
    expect((await drawnOn(pdf)).texts.join(" ")).toContain(
      "Le Goff Anne-Claire",
    );
  });

  it("présente les champs vides au démarrage d'une nouvelle simulation", async () => {
    const user = await ouvrirSurLIdentite(...PMT);
    await remplirIdentite(user);
    await user.click(screen.getByRole("button", SUIVANT));
    await screen.findByText(/^Le document est prêt à être imprimé\./);

    await user.click(
      screen.getByRole("button", { name: "Faire une nouvelle simulation" }),
    );
    await ouvrirEncoreLIdentite(user, PMT[0], PMT[1]);

    expect(champ(NAISSANCE)).toHaveValue("");
    expect(champ(PRENOM)).toHaveValue("");
    expect(champ(USAGE)).toHaveValue("");
  });
});

async function ressaisir(
  user: User,
  saisie: { naissance?: string; prenom?: string; usage?: string },
) {
  for (const [nom, valeur] of [
    [NAISSANCE, saisie.naissance],
    [PRENOM, saisie.prenom],
    [USAGE, saisie.usage],
  ] as const) {
    await user.clear(champ(nom));
    if (valeur) await user.type(champ(nom), valeur);
  }
}
