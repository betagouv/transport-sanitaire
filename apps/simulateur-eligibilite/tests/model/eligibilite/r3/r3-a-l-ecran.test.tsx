import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import {
  detailsDuStepper,
  ouvrirLeSimulateur,
} from "../../../socle/simulateur/questionnaire";
import { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import { completerP3 } from "../completer-p3";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";

await R2.catalogue();
await model.core.seeds();

const PRESCRIPTION = "Prescription préremplie prête à imprimer";
const ACCORD_PREALABLE =
  "Demande d’accord préalable préremplie prête à imprimer";

type User = Awaited<ReturnType<typeof ouvrirLeSimulateur>>;

let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  RattachementSessionService.ranger(null);
  ecoute = ecouterLesTelechargements();
});

afterEach(() => ecoute.arreter());

describe("R3 du modèle de l'éditeur", () => {
  it.each([
    ["issue-pmt", "Compléter la prescription", PRESCRIPTION],
    ["issue-s3141", "Compléter la prescription", PRESCRIPTION],
    [
      "issue-dap-sans-urgence",
      "Compléter la demande d’accord préalable",
      ACCORD_PREALABLE,
    ],
    [
      "issue-dap-urgence-attestee",
      "Compléter la demande d’accord préalable",
      ACCORD_PREALABLE,
    ],
    [
      "issue-dap-etranger-a-examiner",
      "Compléter la demande d’examen",
      "Demande d’examen préremplie prête à imprimer",
    ],
  ])(
    "%s : suit C03, le stepper titré du document et la préparation terminée",
    async (id, completer, titre) => {
      await allerEnR3(id, completer);

      expect(titreDeLEcran()).toBe(`${titre} Étape 4 sur 4`);
      expect(detailsDuStepper()).toBe("Préparation terminée.");
      expect(dansLOrdre(hautDeLaPage())).toBe(true);
    },
  );
});

describe("une nouvelle simulation depuis R3", () => {
  it("ne montre que le document de la nouvelle seed", async () => {
    const user = await allerEnR3("issue-pmt", "Compléter la prescription");
    await user.click(
      screen.getByRole("button", { name: "Faire une nouvelle simulation" }),
    );

    await ouvrirEnR3(
      user,
      "issue-dap-sans-urgence",
      "Compléter la demande d’accord préalable",
    );

    expect(titreDeLEcran()).toBe(`${ACCORD_PREALABLE} Étape 4 sur 4`);
    expect(screen.getAllByText(/^Le document est prêt/)).toHaveLength(1);
    await user.click(
      await screen.findByRole("button", { name: "Télécharger" }),
    );
    await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));
    expect(ecoute.telechargements[0]?.nom).toMatch(
      /^demande-d-accord-prealable/,
    );
  });
});

const OUVERTES = SEEDS.filter(({ id }) =>
  [
    "issue-pmt",
    "issue-s3141",
    "issue-dap-sans-urgence",
    "issue-dap-urgence-attestee",
    "issue-dap-etranger-a-examiner",
  ].includes(id),
);

async function allerEnR3(id: string, completer: string) {
  const user = await ouvrirLeSimulateur({
    modele: MODELE_AUX_GABARITS_DU_DISQUE,
    seeds: OUVERTES,
  });
  await ouvrirEnR3(user, id, completer);
  return user;
}

async function ouvrirEnR3(user: User, id: string, completer: string) {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
  );
  await user.click(await screen.findByRole("button", { name: completer }));
  await completerP3(user);
  await screen.findByText(/^Le document est prêt à être imprimé\./);
}

function titreDeLEcran() {
  return screen.getByRole("heading", { level: 1 }).textContent;
}

function hautDeLaPage(): HTMLElement[] {
  const bouton = (name: string | RegExp) =>
    screen.getByRole("button", { name });
  return [
    screen.getByRole("heading", { level: 1 }),
    screen.getByText(/^Le document est prêt à être imprimé\./),
    bouton("Précédent"),
    bouton("Faire une nouvelle simulation"),
    bouton("Imprimer"),
    bouton(/^(Télécharger|Préparation du PDF)$/),
  ];
}

function dansLOrdre(elements: readonly Element[]): boolean {
  return elements.every((element, index) => {
    const avant = elements[index - 1];
    if (!avant) return true;
    const position = avant.compareDocumentPosition(element);
    return (position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
}
