import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { R2 } from "../../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../../core/models/eligibilite/seeds-catalogue";
import { pageDeR2 } from "../../../../../front/models/eligibilite/r2/r2";
import { SheetViewer } from "../../../../../front/socle/simulateur";
import { lectureDe, type Reponses } from "../../p2/reponses-de-la-permission";

await R2.catalogue();

const AVEC_FICHE = [
  "issue-pmt",
  "issue-dap-sans-urgence",
  "issue-dap-urgence-attestee",
  "issue-s3141",
  "issue-non-eligible",
];
const SANS_DOCUMENT = [
  "issue-caisse",
  "issue-etablissement",
  "issue-permission-patient",
  "issue-convocation",
];

const TECHNIQUE =
  /ISSUE_|cible_|fait_|\bQ\d+\.\d|undefined|\bnull\b|NaN|[[\]{}]/;

describe("les cinq fiches patient (N4-09)", () => {
  it.each(AVEC_FICHE)(
    "%s : ni identifiant technique, ni bouton, ni avis",
    async (id) => {
      const { sheet } = await resultatDe(id);
      if (!sheet) throw new Error(`Pas de fiche : ${id}`);
      render(<SheetViewer sheet={sheet} />);
      const fiche = screen.getByRole("article", {
        name: "Fiche explicative patient",
      });

      expect(fiche.textContent).not.toMatch(TECHNIQUE);
      expect(within(fiche).queryAllByRole("button")).toEqual([]);
      expect(within(fiche).queryByText(/Donner mon avis/)).toBeNull();
    },
  );
});

describe("la fiche imprimée depuis R2, sans passer par P3 (cas 24)", () => {
  it("porte le badge du niveau bariatrique retenu", async () => {
    const seed = SEEDS.find((candidate) => candidate.id === "issue-pmt");
    if (!seed) throw new Error("Seed inconnue : issue-pmt");
    const reponses: Reponses = {
      ...(seed.answers as Reponses),
      "Q1.2": ["8_BRANCARDAGE"],
      "Q1.3": ["1_FORTE_CORPULENCE", "5_DIALYSE"],
      "Q1.3.a": "1_OUI",
      "Q1.3.bariatrique": "1_NIVEAU_1",
    };
    const { sheet } = await pageDeR2(lectureDe(reponses));
    if (!sheet) throw new Error("Pas de fiche.");
    render(<SheetViewer sheet={sheet} />);
    const fiche = screen.getByRole("article", {
      name: "Fiche explicative patient",
    });
    const liste = within(fiche).getByRole("list", {
      name: "Besoins particuliers à signaler lors de la réservation",
    });
    expect(
      within(liste)
        .getAllByRole("listitem")
        .map((badge) => badge.textContent),
    ).toContain("Transport bariatrique de niveau 1");
  });
});

describe("les issues sans document (N4-11)", () => {
  it.each(SANS_DOCUMENT)("%s : pas de fiche patient", async (id) => {
    expect(await resultatDe(id)).not.toHaveProperty("sheet");
  });
});

async function resultatDe(id: string) {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  return pageDeR2(lectureDe(seed.answers as Reponses));
}
