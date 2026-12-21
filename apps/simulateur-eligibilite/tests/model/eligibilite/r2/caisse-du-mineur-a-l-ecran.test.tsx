import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import type { Answers } from "../../../../core/socle/questionnaire-engine";
import { PageRefusal, Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import { pageDeR2 } from "../../../../front/models/eligibilite/r2/r2";
import { afficherLaPage, page } from "../formulaire-du-modele";
import { lectureDe } from "../p2/reponses-de-la-permission";

type Reponses = Answers<Questions>;

const MINEUR: Reponses = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["1_PAS_AUTONOME"],
  "Q1.3": ["8_MINEUR_SOINS_CONTINUS"],
  "Q2.1": "1_CONSULTATION",
  "Q2.2.1": ["0_AUCUNE"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
};

const LIBELLE =
  /Le service médical de l’Assurance Maladie a-t-il reconnu que cet enfant/;
const AIDE =
  /Vous pouvez notamment vérifier la décision sur la notification adressée à la famille/;

const seed = (id: string) => {
  const trouvee = SEEDS.find((candidate) => candidate.id === id);
  if (!trouvee) throw new Error(`Seed inconnue : ${id}`);
  return trouvee.answers;
};

describe("Q2.2.4 à l'écran", () => {
  it("sans réponse : les trois choix restent vides, la page ne se valide pas", async () => {
    afficherLaPage("P2/reconnaissance-du-mineur", MINEUR);
    const groupe = await page(LIBELLE);
    const radios = within(groupe).getAllByRole("radio");

    expect(radios.map((radio) => radio.getAttribute("value"))).toEqual([
      "1_OUI",
      "2_NON",
      "3_A_VERIFIER",
    ]);
    expect(radios.every((radio) => !(radio as HTMLInputElement).checked)).toBe(
      true,
    );
    expect(screen.getByText(AIDE)).toBeInTheDocument();

    const simulation = Simulation.resume(model.core, MINEUR);
    expect(simulation.page.id).toBe("P2/reconnaissance-du-mineur");
    let refus: unknown;
    try {
      simulation.validate({});
    } catch (erreur) {
      refus = erreur;
    }
    expect(refus).toBeInstanceOf(PageRefusal);
    if (!(refus instanceof PageRefusal)) throw refus;
    expect(refus.faults).toEqual([
      { question: "Q2.2.4", problems: [{ kind: "missing" }] },
    ]);
    expect(simulation.page.id).toBe("P2/reconnaissance-du-mineur");
  });

  it("Troisième choix, écran praticien, sans fiche, sans complétion", async () => {
    const reponses = seed("caisse-mineur-a-verifier") as Reponses;
    const resultat = await pageDeR2(lectureDe(reponses));
    render(resultat.body);

    expect(resultat.title).toBe(
      "Prise en charge à vérifier auprès de la caisse",
    );
    expect(resultat.label).toBe("Résultat pour le prescripteur");
    expect(
      screen.getByText(
        /consultez la notification adressée à la famille par la caisse d’assurance maladie/,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Compléter/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/fiche patient/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/seconde demande|nouvelle demande|nouveau dépôt/i),
    ).not.toBeInTheDocument();
  });
});
