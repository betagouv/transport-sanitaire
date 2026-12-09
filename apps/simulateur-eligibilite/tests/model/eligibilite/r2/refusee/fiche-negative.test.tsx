import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../../core/models/eligibilite/seeds-catalogue";
import { pageDeR2 } from "../../../../../front/models/eligibilite/r2/r2";
import { lectureDe, type Reponses } from "../../p2/reponses-de-la-permission";

const { issues } = await R2.catalogue();
const issue = issues.ISSUE_NON_ELIGIBLE;

const seed = SEEDS.find(({ id }) => id === "issue-non-eligible");
if (!seed) throw new Error("Seed inconnue : issue-non-eligible");

const afficher = async (answers: Reponses) => {
  const resultat = await pageDeR2(lectureDe(answers));
  render(resultat.sheet?.body);
  return resultat;
};

const AVEC_ALD = {
  ...seed.answers,
  "Q1.1": "1_SEUL",
  "Q1.4": "1_VEHICULE_PERSONNEL",
  "Q1.3": ["2_ALD"],
  "Q1.3.b": "1_LIEN_DIRECT",
} as Reponses;

describe("la fiche de la seed issue-non-eligible", () => {
  it("donne le titre du prescripteur à la page, et celui du patient à la feuille", async () => {
    const { title, intro, sheet } = await afficher(seed.answers);
    expect(title).toBe(issue.prescriberTitle);
    expect(intro).toMatch(/^Vous trouverez ci-dessous une fiche explicative/);
    expect(sheet?.title).toBe(issue.title);
  });

  it("donne à la feuille la raison de la consultation", async () => {
    const { sheet } = await afficher(seed.answers);
    expect(sheet?.intro).toMatch(
      /^Votre déplacement concerne une consultation médicale/,
    );
  });

  it("met en avant ce que l'Assurance Maladie ne rembourse pas", async () => {
    await afficher(seed.answers);
    const { title, items } = issue.institutionalInformation;
    const bloc = screen.getByRole("complementary", { name: title });
    expect(
      within(bloc)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(items);
  });

  it("titre le prescripteur d'un refus", async () => {
    const { tone } = await afficher(seed.answers);
    expect(tone).toBe("refusal");
  });

  it("donne les consignes et le bloc des frais", async () => {
    await afficher(seed.answers);
    const { intro } = issue.instructions;
    expect(
      screen.getByRole("heading", { name: intro.title }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/^La prescription de transport est un acte médical/),
    ).toBeInTheDocument();
    const regles = screen.getByRole("region", { name: intro.title });
    expect(within(regles).getAllByRole("listitem")).toHaveLength(4);
    expect(
      screen.getByRole("heading", { name: issue.finance.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(issue.finance.text)).toBeInTheDocument();
  });
});

describe("le pied de la fiche", () => {
  it("invite le patient à écrire à l'équipe (TS1014-J01)", async () => {
    const { sheet } = await afficher(seed.answers);
    render(sheet?.footer);
    expect(
      screen.getByText(/^Cette fiche explicative est toute neuve/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "contact@transportsanitaire.beta.gouv.fr",
      }),
    ).toHaveAttribute("href", "mailto:contact@transportsanitaire.beta.gouv.fr");
  });

  it("laisse une espace entre le texte de l'avis et le courriel", async () => {
    const { sheet } = await afficher(seed.answers);
    render(sheet?.footer);

    const courriel = screen.getByRole("link", {
      name: "contact@transportsanitaire.beta.gouv.fr",
    });

    expect(courriel.previousSibling?.textContent).toMatch(/ $/);
  });
});

describe("une ALD établie", () => {
  it("garde la raison propre à l'ALD", async () => {
    const { sheet } = await afficher(AVEC_ALD);
    expect(sheet?.intro).toMatch(/les critères de déficience ou d’incapacité/);
  });
});
