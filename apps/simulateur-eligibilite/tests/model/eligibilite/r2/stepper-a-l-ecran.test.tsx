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

  // Le transfert devenu un autre déplacement mène à la prescription : la
  // page rouverte garde trois étapes, le résultat d'après en annonce quatre.
  it("issue-caisse : retrouve quatre étapes jusqu'à la prescription", async () => {
    await ouvrirLaSeed("issue-caisse");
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

    await jusquALaPrescription(user);
    expect(etapeDuStepper()).toBe("Étape 3 sur 4");
  });

  // Le parcours de la recette : un séjour en établissement sans permission,
  // un transfert définitif, aucune exception. Sans hospitalisation en cours,
  // le même trajet mène à la prescription.
  it("séjour, transfert définitif : retrouve quatre étapes jusqu'à la prescription", async () => {
    await ouvrirSur(SEJOUR_TRANSFERT_DEFINITIF);
    expect(etapeDuStepper()).toBe("Étape 3 sur 3");
    const user = userEvent.setup();
    const situations = /^Non, aucune de ces situations/;
    while (!screen.queryByRole("checkbox", { name: situations })) {
      await user.click(screen.getByRole("button", { name: "Précédent" }));
      await screen.findByRole("heading", { level: 1 });
    }
    expect(etapeDuStepper()).toBe("Étape 3 sur 3");

    await user.click(screen.getByRole("checkbox", { name: situations }));
    await user.click(screen.getByRole("button", { name: "Suivant" }));
    // Les soins dépendaient des situations : leur réponse est à redonner.
    await user.click(
      await screen.findByRole("checkbox", { name: /^Non, aucun\.$/ }),
    );
    await user.click(screen.getByRole("button", { name: "Suivant" }));

    await jusquALaPrescription(user);
    expect(etapeDuStepper()).toBe("Étape 3 sur 4");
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

// Le patient de la recette du 19 novembre : avec un professionnel et de
// l'oxygène, en séjour dans un établissement sans permission, à 50 km ou
// moins sans ligne régulière, transféré définitivement, sans exception.
const SEJOUR_TRANSFERT_DEFINITIF: Seed["answers"] = {
  "Q0.1": "1_VERIFIER",
  "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
  "Q1.2": ["10_OXYGENE"],
  "Q1.3": ["7_AUCUNE"],
  "Q2.2.1": ["1_HOSPITALISATION"],
  "Q2.2.1.b": ["0_AUCUN"],
  "Q2.2.1.cadre": "1_ETABLISSEMENT",
  "Q2.2.1.a": "2_NON",
  "Q2.3.1": "1_CINQUANTE_KM_OU_MOINS",
  "Q2.3.2": false,
  "Q2.5": "1_TRANSFERT",
  "Q2.6.a": "1_DEFINITIF",
  "Q2.6": ["11_AUCUNE"],
};

// Valide les pages qui restent, jusqu'au résultat qui offre la prescription.
async function jusquALaPrescription(user: ReturnType<typeof userEvent.setup>) {
  const prescription = { name: "Compléter la prescription" };
  const avancer = /^(Suivant|Voir le résultat)$/;
  for (let page = 0; page < 10; page += 1) {
    await waitFor(() =>
      expect(
        screen.queryByRole("button", prescription) ??
          screen.queryByRole("button", { name: avancer }),
      ).toBeEnabled(),
    );
    const bouton = screen.queryByRole("button", { name: avancer });
    if (!bouton) break;
    await user.click(bouton);
  }
  await screen.findByRole("button", prescription);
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
