import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Cible } from "../../../core/socle";
import { DebugTrace } from "../../../front/socle/developer-tools/DebugTrace";
import {
  allerAuResultat,
  BOISSON,
  ouvrirLeSimulateur,
  question,
} from "../simulateur/questionnaire";

const TRACE_PARCOURS = /^Debug — chemin parcouru/;
const TRACE_RESULTAT = /^Debug — résultat/;

function traceExportee() {
  const lien = screen.getByRole("link", { name: "Exporter la trace" });
  const [, contenu = ""] = (lien.getAttribute("href") ?? "").split(",");
  return { lien, trace: JSON.parse(decodeURIComponent(contenu)) };
}

describe("traces de debug", () => {
  it("restent fermées sur un build de production", async () => {
    const user = await ouvrirLeSimulateur({ developerTools: false });
    await question(BOISSON);
    expect(screen.queryByText(TRACE_PARCOURS)).toBeNull();

    await allerAuResultat(user);
    expect(screen.queryByText(TRACE_RESULTAT)).toBeNull();
  });

  it("s'ouvrent sur un build de production pour « Assurance Maladie », sans les autres outils", async () => {
    const user = await ouvrirLeSimulateur({
      developerTools: false,
      structure: "Assurance Maladie",
    });
    await question(BOISSON);
    expect(screen.getByText(TRACE_PARCOURS)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Seeds" })).toBeNull();

    await allerAuResultat(user);
    expect(screen.getByText(TRACE_RESULTAT)).toBeInTheDocument();
  });

  it("restent fermées sur un build de production pour une autre structure", async () => {
    await ouvrirLeSimulateur({ developerTools: false, structure: "Libéral" });
    await question(BOISSON);
    expect(screen.queryByText(TRACE_PARCOURS)).toBeNull();
  });

  it("s'ouvrent en local, sous le questionnaire puis sous le résultat", async () => {
    const user = await ouvrirLeSimulateur();
    await question(BOISSON);
    expect(screen.getByText(TRACE_PARCOURS)).toBeInTheDocument();

    await allerAuResultat(user);

    expect(screen.getByText(TRACE_RESULTAT)).toBeInTheDocument();
    expect(screen.getByText('"thé, lait"')).toBeInTheDocument();
    expect(screen.getByText("Faits :")).toBeInTheDocument();
    expect(screen.getByText('"thé"')).toBeInTheDocument();
  });

  it("nomment la page affichée et ses questions, même sans réponse", async () => {
    await ouvrirLeSimulateur();
    await question(BOISSON);

    expect(screen.getByText("Page affichée :")).toBeInTheDocument();
    expect(
      screen.getByText(/^Quelle boisson souhaitez-vous/),
    ).toBeInTheDocument();
    expect(screen.getByText("sans réponse")).toBeInTheDocument();
    expect(traceExportee().trace).toMatchObject({
      currentPage: "boisson",
      questions: [{ id: "boisson" }],
    });
  });

  it("nomment l'écran affiché sous un résultat", async () => {
    const user = await ouvrirLeSimulateur();
    await allerAuResultat(user);

    expect(
      screen.getByText("Page affichée :").nextElementSibling,
    ).toHaveTextContent("résultat");
  });

  it("montrent les questions validées, avec ce qui s'y proposait", async () => {
    const user = await ouvrirLeSimulateur();
    await allerAuResultat(user);

    expect(screen.getByText("Questions validées :")).toBeInTheDocument();
    expect(screen.getByText("the, cafe, rien")).toBeInTheDocument();
    expect(screen.getByText("lait, sucre, aucun")).toBeInTheDocument();
  });

  it("s'exportent en un fichier fabriqué dans le lien, sans quitter le navigateur", async () => {
    const user = await ouvrirLeSimulateur();
    await allerAuResultat(user);

    const { lien, trace } = traceExportee();

    expect(lien).toHaveAttribute("download", "trace-de-debug.json");
    expect(trace).toMatchObject({
      title: "résultat",
      pages: ["boisson", "accompagnements"],
      answers: { boisson: "the", accompagnements: ["lait"] },
      validated: {
        boisson: { offered: ["the", "cafe", "rien"], answer: "the" },
      },
      faits: { boisson: "thé" },
      cibles: { commande: "thé, lait" },
    });
    expect(trace.app).toEqual({
      version: expect.any(String),
      commit: expect.any(String),
    });
  });
});

describe("trace d'une préconisation incomplète", () => {
  const PRECONISATION = {
    title: "résultat",
    pages: [],
    answers: {},
    validated: { allergies: { offered: ["gluten"] } },
    faits: {
      fait_gluten: { value: false, provenance: "Proposé, pas coché." },
      fait_arachide: { provenance: "L'option ne s'est pas proposée." },
    },
    cibles: {
      cible_menu: Cible.of(undefined),
      cible_table: Cible.of("GRANDE"),
    },
  };

  it("dit d'une question validée qu'elle est restée sans réponse", () => {
    render(<DebugTrace {...PRECONISATION} />);
    expect(screen.getByText("sans réponse")).toBeInTheDocument();
  });

  it("donne la provenance d'un fait, établi ou absent", () => {
    render(<DebugTrace {...PRECONISATION} />);
    expect(screen.getByText(/Proposé, pas coché\./)).toBeInTheDocument();
    expect(
      screen.getByText(/L'option ne s'est pas proposée\./),
    ).toBeInTheDocument();
  });

  it("dit d'une cible qu'elle est indéfinie, à l'écran et dans l'export", () => {
    render(<DebugTrace {...PRECONISATION} />);

    expect(screen.getByText("indéfinie")).toBeInTheDocument();
    expect(traceExportee().trace.cibles).toEqual({
      cible_menu: "indéfinie",
      cible_table: "GRANDE",
    });
  });
});

describe("trace d'une adresse", () => {
  const ADRESSE = {
    street: "3 rue des Lilas",
    postalCode: "75012",
    city: "Paris",
  };
  const PARCOURS = {
    title: "chemin parcouru",
    pages: [],
    answers: { depart: ADRESSE },
    validated: { depart: { answer: ADRESSE } },
  };

  it("l'écrit champ par champ, à l'écran et dans l'export", () => {
    render(<DebugTrace {...PARCOURS} />);

    expect(screen.getAllByText(JSON.stringify(ADRESSE))).toHaveLength(2);
    expect(traceExportee().trace).toMatchObject({
      answers: { depart: ADRESSE },
      validated: { depart: { answer: ADRESSE } },
    });
  });
});
