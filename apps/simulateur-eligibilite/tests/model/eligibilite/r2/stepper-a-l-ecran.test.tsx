// Le stepper et le titre du résultat du modèle de l'éditeur, comme à l'écran :
// le vrai simulateur, ouvert sur une seed. Chaque partie titre son stepper ; P0
// et P1 annoncent la suivante, P2 et P3 rien. Le titre de R2 est vert pour les
// issues avec fiche et complétion, noir ailleurs.

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import type { Seed } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import {
  detailsDuStepper,
  ouvrirLeSimulateur,
} from "../../../socle/simulateur/questionnaire";
import { PATIENT_SEUL } from "../p2/reponses-de-la-permission";

// Le catalogue des textes est chargé une fois : la première fiche n'attend
// pas ses 900 ko.
await R2.catalogue();

beforeEach(() => RattachementSessionService.ranger(null));

describe("le stepper des parties du modèle de l'éditeur", () => {
  it("titre P0 « Mon besoin », et annonce P1", async () => {
    await ouvrirSur({});

    expect(titreDeLEcran()).toBe("Mon besoin Étape 1 sur 4");
    expect(detailsDuStepper()).toBe(
      "Étape suivante : Autonomie et état de santé",
    );
  });

  it("pose P0 : la question en titre de page, les libellés en gras, les durées sans point", async () => {
    await ouvrirSur({});

    expect(
      screen.getByRole("group", { name: /^Quel est votre besoin \?/ }),
    ).toBeInTheDocument();
    for (const libelle of [
      "Vérifier une éligibilité",
      "Vérifier une éligibilité et prescrire si la situation le permet",
    ]) {
      expect(screen.getByText(libelle)).toHaveClass("fr-text--bold");
    }
    expect(screen.getByText("1 minute 30 chrono !")).toHaveClass(
      "fr-hint-text",
    );
    expect(screen.getByText("4 minutes")).toHaveClass("fr-hint-text");
  });

  it("titre P1, et annonce P2", async () => {
    await ouvrirSur({ "Q0.1": "1_VERIFIER" });

    expect(titreDeLEcran()).toBe("Autonomie et état de santé Étape 2 sur 4");
    expect(detailsDuStepper()).toBe("Étape suivante : Éligibilité");
  });

  it("titre P2, sans ligne : la complétion n'y est pas encore connue", async () => {
    await ouvrirSur(sansP2(PATIENT_SEUL));

    expect(titreDeLEcran()).toBe("Éligibilité Étape 3 sur 4");
    expect(detailsDuStepper()).toBeUndefined();
  });

  it("titre P3, sans ligne", async () => {
    await ouvrirLaSeed("issue-pmt");
    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Compléter la prescription" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Informations permettant de compléter la prescription Étape 4 sur 4",
      }),
    ).toBeInTheDocument();
    expect(detailsDuStepper()).toBeUndefined();
  });
});

// Rouvert depuis un résultat sans suite, le questionnaire garde le nombre
// d'étapes que ce résultat a annoncé, tant que les réponses validées y mènent
// encore (recette du 19 novembre 2026, constat 5).
describe("le stepper au retour du résultat", () => {
  it.each(["issue-etablissement", "issue-caisse"])(
    "%s : trois étapes, comme le résultat",
    async (id) => {
      await ouvrirLaSeed(id);
      expect(etapeDuStepper()).toBe("Étape 3 sur 3");

      await userEvent
        .setup()
        .click(screen.getByRole("button", { name: "Précédent" }));

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Éligibilité Étape 3 sur 3",
        }),
      ).toBeInTheDocument();
    },
  );

  it("issue-pmt : quatre étapes, la prescription reste à compléter", async () => {
    await ouvrirLaSeed("issue-pmt");

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Précédent" }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Étape \d sur 4$/,
      }),
    ).toBeInTheDocument();
  });

  // Le transfert devenu un autre déplacement mène à la prescription. Tant
  // qu'il n'est pas changé, les pages d'avant gardent trois étapes.
  it("retrouve quatre étapes quand une réponse changée ouvre une prescription", async () => {
    await ouvrirLaSeed("issue-etablissement");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Précédent" }));
    await screen.findByRole("group", {
      name: /^Le transfert est-il définitif/,
    });
    await user.click(screen.getByRole("button", { name: "Précédent" }));
    const deplacement = await screen.findByRole("radio", {
      name: "Autre déplacement",
    });
    expect(etapeDuStepper()).toBe("Étape 3 sur 3");

    await user.click(deplacement);

    await waitFor(() => expect(etapeDuStepper()).toBe("Étape 3 sur 4"));
  });
});

describe("la couleur du titre de R2", () => {
  it.each([
    ["issue-pmt", true],
    ["issue-s3141", true],
    ["issue-dap-sans-urgence", true],
    ["issue-dap-urgence-attestee", true],
    ["issue-dap-etranger-a-examiner", false],
    ["issue-non-eligible", false],
    ["issue-caisse", false],
    ["orientation-penitentiaire", false],
  ])("%s : vert, %s", async (id, vert) => {
    await ouvrirLaSeed(id);

    expect(
      screen
        .getByRole("heading", { level: 1 })
        .classList.contains("socle-result-title--success"),
    ).toBe(vert);
  });
});

// ---- implémentation ----

// Ouvre le simulateur sur ces réponses, par une seed écrite pour le test.
async function ouvrirSur(answers: Seed["answers"]) {
  const seed = { id: "test", label: "Seed du test", description: "", answers };
  await ouvrir(seed, [seed]);
  await screen.findByRole("heading", { level: 1 });
}

// Ouvre une seed du catalogue, et attend son résultat.
async function ouvrirLaSeed(id: string) {
  const seed = SEEDS.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  await ouvrir(seed, [seed]);
  // Le `h1` vient avec le résultat, une fois ses textes chargés.
  await screen.findByRole("heading", { level: 1 });
}

async function ouvrir(
  seed: Pick<Seed, "label">,
  seeds: readonly Omit<Seed, "expected">[],
) {
  const user = await ouvrirLeSimulateur({
    modele: model,
    seeds: seeds.map((s) => ({ expected: {}, ...s })),
  });
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
  );
}

function titreDeLEcran() {
  return screen.getByRole("heading", { level: 1 }).textContent;
}

function etapeDuStepper() {
  return document.querySelector(".fr-stepper__state")?.textContent;
}

// Les réponses de P0 et P1 seules : la seed s'ouvre sur la première page de P2.
function sansP2(reponses: Seed["answers"]): Seed["answers"] {
  return Object.fromEntries(
    Object.entries(reponses).filter(([id]) => !id.startsWith("Q2.")),
  );
}
