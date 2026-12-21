import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import { declencheurDe } from "../../../socle/questionnaire/panneaux";
import { afficherLaPage, cocher, page } from "../formulaire-du-modele";
import { BRANCARD } from "./reponses-des-contextes";

const SITUATIONS = /^L’une de ces situations/;
const CADRE = /^Entre quels lieux ce transport est-il prévu/;
const HTNM =
  /^Hébergement temporaire non médicalisé lié aux soins, hors éloignement d’une maternité/;
const DOMICILE_HTNM =
  /^Entre le domicile du patient et l’Hébergement Temporaire Non Médicalisé \(HTNM\)/;
const HTNM_SOINS =
  /^Entre l’Hébergement Temporaire Non Médicalisé \(HTNM\) et l’établissement où le patient reçoit ses soins/;
const AUTRE_TRAJET = /^Un autre trajet/;
const SUIVANT = () => screen.getByRole("button", { name: "Suivant" });

describe("le cadre des lieux d’un HTNM, sous l’option 5 de Q2.2.1", () => {
  it("s’ouvre sous la case cochée, avec trois radios vierges et les autres choix visibles", async () => {
    const user = afficherLaPage("P2/contextes-situations", BRANCARD);
    await page(SITUATIONS);

    await cocher(user, HTNM);

    const cadre = await page(CADRE);
    expect(declencheurDe(cadre)).toBe(screen.getByLabelText(HTNM));
    expect(
      screen.getByRole("checkbox", { name: /^Non, aucune de ces situations/ }),
    ).toBeInTheDocument();
    for (const radio of within(cadre).getAllByRole("radio"))
      expect(radio).not.toBeChecked();
    expect(SUIVANT()).toBeDisabled();
    expect(screen.queryByLabelText(/adresse/i)).toBeNull();
  });

  it("ne change pas de page au clic d’un radio, et « Suivant » attend la réponse", async () => {
    const user = afficherLaPage("P2/contextes-situations", BRANCARD);
    await page(SITUATIONS);
    await cocher(user, HTNM);
    await page(CADRE);

    await user.click(screen.getByRole("radio", { name: DOMICILE_HTNM }));

    expect(screen.getByRole("group", { name: SITUATIONS })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: CADRE })).toBeInTheDocument();
    expect(SUIVANT()).toBeEnabled();
    expect(screen.getByRole("radio", { name: DOMICILE_HTNM })).toBeChecked();
    expect(screen.getByRole("radio", { name: HTNM_SOINS })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: AUTRE_TRAJET })).not.toBeChecked();
  });

  it("se ferme et s’efface quand on décoche l’option 5, puis revient vierge quand on la recoche", async () => {
    const user = afficherLaPage("P2/contextes-situations", BRANCARD);
    await page(SITUATIONS);
    await cocher(user, HTNM);
    await page(CADRE);
    await user.click(screen.getByRole("radio", { name: DOMICILE_HTNM }));

    await cocher(user, HTNM);

    expect(screen.queryByRole("group", { name: CADRE })).toBeNull();

    await cocher(user, HTNM);

    const cadre = await page(CADRE);
    for (const radio of within(cadre).getAllByRole("radio"))
      expect(radio).not.toBeChecked();
  });

  it("« Précédent » garde une réponse encore applicable", () => {
    const simulation = Simulation.resume(model.core, {
      ...BRANCARD,
      "Q2.2.1": ["5_HTNM"],
    });
    expect(simulation.page.id).toBe("P2/contextes-situations");

    const apres = simulation.validate({
      "Q2.2.1": ["5_HTNM"],
      "Q2.2.1.htnm": "1_DOMICILE_HEBERGEMENT",
    });
    const retour = apres.back();

    expect(retour.page.id).toBe("P2/contextes-situations");
    expect(retour.answers["Q2.2.1.htnm"]).toBe("1_DOMICILE_HEBERGEMENT");
  });
});
