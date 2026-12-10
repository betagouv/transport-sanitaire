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
