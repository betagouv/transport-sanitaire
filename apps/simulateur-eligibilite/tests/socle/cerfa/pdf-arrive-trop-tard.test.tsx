import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CerfaDto } from "../../../core/socle/cerfa";
import {
  type Cerfa,
  CerfaUseCasesProvider,
  type GeneratedCerfa,
  GenerateTheCerfa,
  PdfLibCerfaAdapter,
} from "../../../front/socle/cerfa";
import { CerfaDocument } from "../../../front/socle/cerfa/CerfaDocument";
import { CerfaFactory } from "../../../front/socle/cerfa/cerfa.factory";
import { ecouterLesTelechargements } from "../simulateur/telechargements";
import { casDUsageDuCerfa } from "./generer-le-cerfa";
import { drawnOn } from "./pdf-aplati";
import { testForm } from "./test-form";

type Fiche = { fields: { motif?: string }; drawings: Record<never, never> };

const FICHE: Cerfa<Fiche> = {
  template: testForm,
  fileName: "fiche",
  fields: { motif: CerfaFactory.strictText("motif", "Motif du transport") },
  drawings: {},
};

let ecoute: ReturnType<typeof ecouterLesTelechargements>;
beforeEach(() => {
  ecoute = ecouterLesTelechargements();
});
afterEach(() => ecoute.arreter());

describe("un PDF qui arrive après qu'on a quitté son document", () => {
  it("ne s'affiche pas et ne se donne pas pour prêt", async () => {
    const generation = new GenerationRetenue(new PdfLibCerfaAdapter());
    const pret = vi.fn();
    const user = userEvent.setup();
    render(<Document generation={generation} onReady={pret} />);
    await screen.findByText("Génération du document en cours…");

    await user.click(screen.getByRole("button", { name: "Quitter" }));
    await act(() => generation.lache(0));

    expect(pret).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Imprimer la fiche" }),
    ).toBeNull();
    expect(ecoute.telechargements).toEqual([]);
  });
});

describe("un PDF qui arrive après un changement du document", () => {
  it("ne remplace pas le document courant, ni à l'écran ni à l'export", async () => {
    const generation = new GenerationRetenue(new PdfLibCerfaAdapter());
    const user = userEvent.setup();
    render(<Document generation={generation} onReady={() => {}} />);
    await screen.findByText("Génération du document en cours…");

    await user.click(screen.getByRole("button", { name: "Changer le motif" }));
    await act(() => generation.lache(1));
    await act(() => generation.lache(0));
    await user.click(await exportPret());

    const { texts } = await drawnOn(await telecharge());
    expect(texts).toContain("Radiothérapie.");
    expect(texts).not.toContain("Dialyse.");
  });
});

function Document({
  generation,
  onReady,
}: {
  generation: GenerateTheCerfa;
  onReady: () => void;
}) {
  const [ouvert, setOuvert] = useState(true);
  const [motif, setMotif] = useState("Dialyse.");
  const [cas] = useState(() => ({
    ...casDUsageDuCerfa(),
    generateTheCerfa: generation,
  }));
  return (
    <CerfaUseCasesProvider value={cas}>
      <button type="button" onClick={() => setOuvert(false)}>
        Quitter
      </button>
      <button type="button" onClick={() => setMotif("Radiothérapie.")}>
        Changer le motif
      </button>
      {ouvert && (
        <CerfaDocument
          key={motif}
          cerfa={FICHE}
          dto={{ fields: { motif }, drawings: {} }}
          date={new Date("2026-10-14T10:00:00Z")}
          printLabel="Imprimer la fiche"
          downloadLabel="Télécharger la fiche"
          onReady={onReady}
        />
      )}
    </CerfaUseCasesProvider>
  );
}

class GenerationRetenue extends GenerateTheCerfa {
  readonly #retenues: { lache: () => void; lancee: Promise<GeneratedCerfa> }[] =
    [];

  override execute<Dto extends CerfaDto>(
    cerfa: Cerfa<Dto>,
    dto: Dto,
    options?: { preview?: boolean },
  ): Promise<GeneratedCerfa> {
    let lache: () => void = () => {};
    const retenue = new Promise<void>((resolve) => {
      lache = resolve;
    });
    const lancee = retenue.then(() => super.execute(cerfa, dto, options));
    this.#retenues.push({ lache, lancee });
    return lancee;
  }

  async lache(rang: number): Promise<void> {
    const retenue = this.#retenues[rang];
    if (!retenue) throw new Error(`Aucune génération lancée au rang ${rang}.`);
    retenue.lache();
    await retenue.lancee;
  }
}

async function exportPret() {
  const bouton = await screen.findByRole("button", {
    name: "Télécharger la fiche",
  });
  await waitFor(() => expect(bouton).toBeEnabled());
  return bouton;
}

async function telecharge(): Promise<Uint8Array> {
  await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));
  const [pdf] = ecoute.telechargements;
  if (!pdf) throw new Error("Aucun téléchargement.");
  return pdf.contenu();
}
