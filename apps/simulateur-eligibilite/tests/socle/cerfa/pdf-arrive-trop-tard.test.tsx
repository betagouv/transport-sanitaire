import { act, render, screen } from "@testing-library/react";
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
import type { CerfaPdf } from "../../../front/socle/cerfa/cerfa-pdf.port";
import { ecouterLesTelechargements } from "../simulateur/telechargements";
import { casDUsageDuCerfa } from "./generer-le-cerfa";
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
    await act(() => generation.lache());

    expect(pret).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Imprimer la fiche" }),
    ).toBeNull();
    expect(ecoute.telechargements).toEqual([]);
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
  const [cas] = useState(() => ({
    ...casDUsageDuCerfa(),
    generateTheCerfa: generation,
  }));
  return (
    <CerfaUseCasesProvider value={cas}>
      <button type="button" onClick={() => setOuvert(false)}>
        Quitter
      </button>
      {ouvert && (
        <CerfaDocument
          cerfa={FICHE}
          dto={{ fields: { motif: "Dialyse." }, drawings: {} }}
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
  readonly #retenue: Promise<void>;
  readonly #lancees: Promise<GeneratedCerfa>[] = [];
  #lache: () => void = () => {};

  constructor(pdf: CerfaPdf) {
    super(pdf);
    this.#retenue = new Promise((resolve) => {
      this.#lache = resolve;
    });
  }

  override execute<Dto extends CerfaDto>(
    cerfa: Cerfa<Dto>,
    dto: Dto,
    options?: { preview?: boolean },
  ): Promise<GeneratedCerfa> {
    const lancee = this.#retenue.then(() => super.execute(cerfa, dto, options));
    this.#lancees.push(lancee);
    return lancee;
  }

  async lache(): Promise<void> {
    this.#lache();
    await Promise.all(this.#lancees);
  }
}
