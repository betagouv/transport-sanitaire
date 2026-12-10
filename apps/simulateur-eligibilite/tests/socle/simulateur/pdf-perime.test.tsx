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
import type { CerfaPdf } from "../../../front/socle/cerfa/cerfa-pdf.port";
import { casDUsageDuCerfa } from "../cerfa/generer-le-cerfa";
import { drawnOn } from "../cerfa/pdf-aplati";
import { testForm } from "../cerfa/test-form";
import {
  allerAuCerfa,
  bouton,
  ouvrirLeSimulateur,
  QUANTITE,
} from "./questionnaire";
import { ecouterLesTelechargements } from "./telechargements";

type User = Awaited<ReturnType<typeof ouvrirLeSimulateur>>;

const TELECHARGER = "Télécharger le bon de commande";
let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  ecoute = ecouterLesTelechargements();
});

afterEach(() => {
  ecoute.arreter();
});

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

describe("une saisie du complément changée après le second résultat", () => {
  it("donne un PDF qui porte la nouvelle saisie, jamais l'ancienne", async () => {
    const user = await ouvrirLeSimulateur({ cerfa: casDUsageDuCerfa() });
    await allerAuCerfa(user);

    await user.click(bouton("Précédent"));
    const saisie = screen.getByRole("spinbutton", QUANTITE);
    await user.clear(saisie);
    await user.type(saisie, "3");
    await user.click(bouton("Terminer"));

    const textes = (await drawnOn(await telecharger(user))).texts;
    expect(textes).toContain("3");
    expect(textes).not.toContain("2");
  });
});

type Fiche = { fields: { motif?: string }; drawings: Record<never, never> };

const FICHE: Cerfa<Fiche> = {
  template: testForm,
  fileName: "fiche",
  fields: { motif: CerfaFactory.strictText("motif", "Motif du transport") },
  drawings: {},
};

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

async function telecharger(user: User): Promise<Uint8Array> {
  const action = await screen.findByRole("button", { name: TELECHARGER });
  await waitFor(() => expect(action).toBeEnabled());
  await user.click(action);
  await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));
  const [pdf] = ecoute.telechargements;
  if (!pdf) throw new Error("Aucun téléchargement.");
  return pdf.contenu();
}
