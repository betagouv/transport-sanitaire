import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../../core/models/eligibilite/seeds-catalogue";
import { pageDeR2 } from "../../../../../front/models/eligibilite/r2/r2";
import { lectureDe } from "../../p2/reponses-de-la-permission";

await R2.catalogue();

const afficher = async (id: string) => {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  const resultat = await pageDeR2(lectureDe(seed.answers));
  render(resultat.body);
  return resultat;
};

const ORDINAIRES: readonly [string, string, string | RegExp][] = [
  [
    "permission-non-confirmee",
    "Un point précis reste à vérifier auprès de l’Assurance Maladie",
    "La prise en charge de la permission reste à qualifier",
  ],
  [
    "issue-etablissement",
    "Ce transport relève de la prise en charge de l’établissement",
    /^Le trajet a été qualifié comme un transfert entre établissements/,
  ],
  [
    "issue-permission-patient",
    "Le transport lié à cette permission est à la charge du patient",
    /^La permission concerne un patient âgé d’au moins 20 ans/,
  ],
  [
    "issue-convocation",
    "Ce déplacement relève d’une convocation ou d’un appareillage réglementaire",
    /^Ce déplacement relève du cadre réglementaire des convocations/,
  ],
];

describe.each(ORDINAIRES)("la page de la seed %s", (id, titre, pourquoi) => {
  it("donne le titre de l'issue et le pourquoi, sans introduction", async () => {
    const { title, intro, label } = await afficher(id);
    expect(title).toBe(titre);
    expect(intro).toBeUndefined();
    expect(label).toBe("Résultat pour le prescripteur");
    expect(screen.getByText(pourquoi)).toBeInTheDocument();
  });

  it("ne dit pas que faire maintenant", async () => {
    await afficher(id);
    expect(
      screen.queryByRole("heading", { name: "Que faire maintenant ?" }),
    ).not.toBeInTheDocument();
  });

  it("n'est pas une fiche patient", async () => {
    await afficher(id);
    expect(screen.queryByText(/fiche patient/i)).not.toBeInTheDocument();
  });
});

describe("la page de l'établissement", () => {
  it("met chaque bloc du pourquoi dans son paragraphe", async () => {
    await afficher("issue-etablissement");
    expect(
      screen.getByText("Aucun formulaire Assurance Maladie n’est à compléter"),
    ).toBeInTheDocument();
  });
});

describe("la page de la caisse", () => {
  it.todo("Article 80 · la page de la seed issue-caisse (Centre 15)");

  it("transmet les questions à la caisse", async () => {
    await afficher("permission-non-confirmee");
    expect(
      screen.getByRole("heading", {
        name: "Questions à transmettre à la caisse",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Quel financeur et quel justificatif retenir pour le trajet réellement demandé ?",
      ),
    ).toBeInTheDocument();
  });
});

describe("la page du transport à l'étranger", () => {
  it("ne garde que le titre et l'introduction", async () => {
    const { title, intro, label } = await afficher(
      "issue-dap-etranger-a-examiner",
    );
    expect(title).toBe(
      "Prise en charge spécifique d’un transport à l’étranger",
    );
    expect(intro).toMatch(/^Le départ ou l’arrivée du trajet se situe hors/);
    expect(label).toBe("Résultat pour le prescripteur");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
