import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { model } from "../../../../front/models/eligibilite";
import type { Model } from "../../../../front/socle/model.types";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import { ouvrirLeSimulateur } from "../../../socle/simulateur/questionnaire";
import { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";
import {
  AIDE,
  blocIdentite,
  champ,
  DAP,
  dansLOrdre,
  ENFANT,
  ERREUR_NAISSANCE,
  ERREUR_PRENOM,
  erreurAffichee,
  MEDICAL,
  NAISSANCE,
  ouvrirSurLIdentite,
  PATIENT,
  PMT,
  PRENOM,
  queryErreur,
  remplirIdentite,
  S3141,
  SUIVANT,
  USAGE,
} from "./identite-du-beneficiaire";

await R2.catalogue();
await model.core.seeds();

let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  RattachementSessionService.ranger(null);
  ecoute = ecouterLesTelechargements();
});

afterEach(() => ecoute.arreter());

describe("l'écran de saisie de l'identité", () => {
  it.each([
    [...PMT, PATIENT],
    [...DAP, PATIENT],
    [...S3141, ENFANT],
  ] as const)(
    "%s : montre le titre, l'aide et les trois champs dans l'ordre, après les questions et avant le texte médical",
    async (id, completer, titre) => {
      await ouvrirSurLIdentite(id, completer);

      const bloc = blocIdentite(titre);
      expect(within(bloc).getByText(AIDE)).toBeInTheDocument();
      const champs = [NAISSANCE, PRENOM, USAGE].map((label) =>
        within(bloc).getByLabelText(label),
      );
      expect(dansLOrdre(champs)).toBe(true);
      expect(
        dansLOrdre([
          within(bloc).getByText(titre),
          within(bloc).getByText(AIDE),
          champs[0] as HTMLElement,
        ]),
      ).toBe(true);
      const medical = screen.queryByRole("textbox", { name: MEDICAL });
      if (titre === ENFANT) {
        expect(medical).toBeNull();
        expect(screen.getByRole("button", SUIVANT)).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Terminer" })).toBeNull();
      } else {
        expect(
          dansLOrdre([
            screen.getByRole("group", { name: /^Un cas particulier/ }),
            bloc,
            medical as HTMLElement,
          ]),
        ).toBe(true);
        expect(screen.getByRole("button", SUIVANT)).toBeInTheDocument();
      }
    },
  );

  it("place l'aide et chaque champ sur sa propre ligne du fieldset", async () => {
    await ouvrirSurLIdentite(...PMT);

    const bloc = blocIdentite(PATIENT);
    const lignes = [
      within(bloc).getByText(AIDE),
      ...[NAISSANCE, PRENOM, USAGE].map((label) =>
        within(bloc).getByLabelText(label),
      ),
    ].map((element) => element.closest(".fr-fieldset__element"));
    for (const ligne of lignes) expect(ligne?.parentElement).toBe(bloc);
    expect(new Set(lignes).size).toBe(4);
  });

  it("nomme « Identité de l’enfant transporté » même pour un patient de 18 ou 19 ans", async () => {
    const seed = SEEDS.find(({ id }) => id === "issue-s3141");
    if (!seed) throw new Error("Seed S3141 absente.");
    const adulte = {
      ...seed,
      id: "issue-s3141-18-19",
      label: "Résultat : permission d'un patient de 16 à 19 ans",
      answers: {
        ...seed.answers,
        "Q2.7": "2_SEIZE_A_DIX_NEUF_ANS" as const,
      },
    };
    await ouvrirSurLIdentite(adulte.id, "Compléter la prescription", {
      seeds: [adulte],
    });

    expect(blocIdentite(ENFANT)).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: MEDICAL })).toBeNull();
  });

  it("affiche l'erreur d'un champ obligatoire vide à sa sortie, l'efface à la correction, et tait le nom d'usage", async () => {
    const user = await ouvrirSurLIdentite(...PMT);
    const naissance = champ(NAISSANCE);

    await user.click(naissance);
    await user.tab();
    expect(await erreurAffichee(ERREUR_NAISSANCE)).toBeInTheDocument();
    expect(naissance).toHaveAccessibleDescription(
      expect.stringContaining(ERREUR_NAISSANCE),
    );
    expect(naissance).toHaveAttribute("aria-invalid", "true");

    await user.type(naissance, "   ");
    await user.tab();
    expect(erreurAffichee(ERREUR_NAISSANCE)).toBeInTheDocument();

    await user.type(naissance, "Le Goff");
    expect(queryErreur(ERREUR_NAISSANCE)).toBeNull();
    expect(naissance).toHaveAttribute("aria-invalid", "false");

    const prenom = champ(PRENOM);
    await user.click(prenom);
    await user.tab();
    expect(await erreurAffichee(ERREUR_PRENOM)).toBeInTheDocument();
    expect(prenom).toHaveAccessibleDescription(
      expect.stringContaining(ERREUR_PRENOM),
    );
    await user.type(prenom, "Anne-Claire");
    expect(queryErreur(ERREUR_PRENOM)).toBeNull();

    const usage = champ(USAGE);
    await user.click(usage);
    await user.tab();
    expect(screen.queryByText(/Renseignez le nom d’usage/)).toBeNull();
  });

  it("un choix unique sur la dernière page n'avance pas seul, et attend « Suivant »", async () => {
    const user = await ouvrirSurLIdentite(...PMT, {
      model: sansLaSuiteDeP3(),
      arrive: () => screen.queryByRole("radio", { name: "Non" }) !== null,
    });
    const non = await screen.findByRole("radio", { name: "Non" });

    await user.click(non);
    await new Promise((resolve) => setTimeout(resolve, 350));

    expect(non).toBeChecked();
    expect(blocIdentite(PATIENT)).toBeInTheDocument();
    expect(screen.getByRole("button", SUIVANT)).toBeDisabled();
    await remplirIdentite(user);
    expect(screen.getByRole("button", SUIVANT)).toBeEnabled();
  });

  it("se fait au clavier, de champ en champ jusqu'à « Suivant »", async () => {
    const user = await ouvrirSurLIdentite(...S3141);
    const naissance = champ(NAISSANCE);
    naissance.focus();

    await user.keyboard("Le Goff");
    await user.tab();
    expect(champ(PRENOM)).toHaveFocus();
    await user.keyboard("Anne-Claire");
    await user.tab();
    expect(champ(USAGE)).toHaveFocus();
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", SUIVANT)).toHaveFocus();
  });

  it.each(["issue-pmt", "issue-non-eligible"])(
    "ne demande l'identité ni sur la fiche patient de R2 ni sur le parcours sans cerfa de %s",
    async (id) => {
      const seed = SEEDS.find((candidate) => candidate.id === id);
      if (!seed) throw new Error(`Seed inconnue : ${id}`);
      const user = await ouvrirLeSimulateur({
        modele: MODELE_AUX_GABARITS_DU_DISQUE,
        seeds: [seed],
      });
      await user.click(await screen.findByRole("button", { name: "Seeds" }));
      await user.click(
        await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
      );
      await screen.findByRole("heading", { level: 1 });
      expect(screen.queryByText(PATIENT)).toBeNull();
      expect(screen.queryByText(ENFANT)).toBeNull();
      expect(screen.queryByRole("textbox", { name: NAISSANCE })).toBeNull();
    },
  );
});

function sansLaSuiteDeP3(): Model {
  return {
    ...MODELE_AUX_GABARITS_DU_DISQUE,
    core: {
      ...MODELE_AUX_GABARITS_DU_DISQUE.core,
      complement: {
        ...MODELE_AUX_GABARITS_DU_DISQUE.core.complement,
        pages: MODELE_AUX_GABARITS_DU_DISQUE.core.complement.pages.slice(0, 4),
      },
    },
  };
}
