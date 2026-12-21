import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { model } from "../../../../core/models/eligibilite";
import type { Answers } from "../../../../core/socle/questionnaire-engine";
import { afficher } from "../../../socle/questionnaire/afficher";
import { declencheurDe } from "../../../socle/questionnaire/panneaux";
import { ciblesValant } from "../r2/traces-du-prescripteur";

const LIEU_DE_DEPART = { name: "Quel est le lieu de départ ?" };
const LIEU_D_ARRIVEE = { name: "Quel est le lieu d’arrivée ?" };
const NOM_DE_LA_STRUCTURE = { name: /^Nom de la structure/ };
const SERVICE = { name: /^Service concerné/ };
const NATURE = { name: /^Nature du lieu/ };
const NOM_DU_LIEU = { name: /^Nom du lieu/ };

describe("le nombre de trajets", () => {
  it("s'insère sous le sens choisi", async () => {
    const { user } = afficherP3();

    await user.click(screen.getByLabelText("Aller simple"));

    expect(declencheurDe(screen.getByRole("spinbutton"))).toBe(
      screen.getByLabelText("Aller simple"),
    );
  });
});

describe("les champs du lieu de départ", () => {
  it("d'une structure de soins, son nom et son service sous la catégorie", async () => {
    const user = await jusquAuDepart();

    await user.selectOptions(liste(), "2_STRUCTURE_DE_SOINS");

    expect(
      declencheurDe(screen.getByRole("textbox", NOM_DE_LA_STRUCTURE)),
    ).toBe(liste());
    expect(declencheurDe(screen.getByRole("textbox", SERVICE))).toBe(liste());
  });

  it("d'un autre lieu, sa nature et son nom sous la catégorie, sans service", async () => {
    const user = await jusquAuDepart();

    await user.selectOptions(liste(), "2_STRUCTURE_DE_SOINS");
    await user.selectOptions(liste(), "3_AUTRE_LIEU");

    expect(declencheurDe(screen.getByRole("textbox", NATURE))).toBe(liste());
    expect(screen.queryByRole("textbox", NOM_DU_LIEU)).toBeNull();
    expect(screen.queryByRole("textbox", SERVICE)).toBeNull();

    await user.type(screen.getByRole("textbox", NATURE), "F");

    expect(
      declencheurDe(
        screen.getByRole("textbox", { name: "Nom du lieu (facultatif)" }),
      ),
    ).toBe(liste());
  });

  it("garde l'adresse hors du panneau", async () => {
    const user = await jusquAuDepart();

    await user.selectOptions(liste(), "2_STRUCTURE_DE_SOINS");

    expect(
      declencheurDe(screen.getByRole("textbox", { name: "Commune" })),
    ).toBe(undefined);
  });

  it("fixé par P2, se pose à son rang, sans choix coché", async () => {
    await jusquAuDepart({
      "Q2.5": "1_TRANSFERT",
      "Q2.6": ["8_RADIOTHERAPIE"],
    });

    const nom = await screen.findByRole("textbox", NOM_DE_LA_STRUCTURE);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(declencheurDe(nom)).toBeUndefined();
    expect(document.querySelectorAll("input:checked")).toHaveLength(0);
  });
});

describe("le côté de l'USLD ou de l'EHPAD", () => {
  it("d'une USLD, reste hors du panneau d'arrivée tant que son côté reste inconnu", async () => {
    const user = await jusquALArrivee(["6_USLD"], async (user) => {
      await user.selectOptions(liste(), "2_STRUCTURE_DE_SOINS");
      await user.type(
        screen.getByRole("textbox", NOM_DE_LA_STRUCTURE),
        "Les Cèdres",
      );
    });

    expect(cotes()).toEqual([3, ...COTES]);
    expect(declencheurDe(auDepart())).toBeUndefined();

    await user.selectOptions(arrivee(), "2_STRUCTURE_DE_SOINS");

    expect(cotes()).toEqual([3, ...COTES]);
    expect(declencheurDe(auDepart())).toBeUndefined();

    await user.selectOptions(arrivee(), "3_AUTRE_LIEU");

    expect(screen.queryByRole("radio", { name: "Au départ" })).toBeNull();

    await user.selectOptions(arrivee(), "2_STRUCTURE_DE_SOINS");

    expect(cotes()).toEqual([3, ...COTES]);
    expect(declencheurDe(auDepart())).toBeUndefined();
  });

  it("d'un EHPAD, reste hors du panneau d'un autre lieu, et disparaît vers une structure de soins", async () => {
    const user = await jusquALArrivee(["7_EHPAD"], async (user) => {
      await user.selectOptions(liste(), "3_AUTRE_LIEU");
      await user.type(screen.getByRole("textbox", NATURE), "Foyer");
    });

    expect(cotes()).toEqual([3, ...COTES]);
    expect(declencheurDe(auDepart())).toBeUndefined();

    await user.selectOptions(arrivee(), "3_AUTRE_LIEU");

    expect(cotes()).toEqual([3, ...COTES]);
    expect(declencheurDe(auDepart())).toBeUndefined();

    await user.selectOptions(arrivee(), "2_STRUCTURE_DE_SOINS");

    expect(screen.queryByRole("radio", { name: "Au départ" })).toBeNull();
  });
});

const liste = () => screen.getByRole("combobox", LIEU_DE_DEPART);

const COTES = ["Au départ", "À l’arrivée", "Au départ et à l’arrivée"];

function arrivee() {
  return screen.getByRole("combobox", LIEU_D_ARRIVEE);
}

function auDepart() {
  return screen.getByRole("radio", { name: "Au départ" });
}

function cotes() {
  return [
    screen.getAllByRole("radio").length,
    ...COTES.filter((name) => screen.queryByRole("radio", { name })),
  ];
}

async function jusquALArrivee(
  structures: readonly string[],
  remplirLeDepart: (user: Utilisateur) => Promise<void>,
) {
  const user = await jusquAuDepart({
    "Q2.5": "1_TRANSFERT",
    "Q2.6": structures,
  });
  await remplirLeDepart(user);
  await user.type(
    screen.getByRole("textbox", { name: /^Numéro et voie/ }),
    "1 rue de la Paix",
  );
  await user.type(
    screen.getByRole("textbox", { name: /^Code postal/ }),
    "75002",
  );
  await user.type(screen.getByRole("textbox", { name: /^Commune/ }), "Paris");
  await user.click(screen.getByRole("button", { name: "Suivant" }));
  await screen.findByRole("combobox", LIEU_D_ARRIVEE);
  return user;
}

function afficherP3(p2: Answers = {}) {
  return afficher(model.complement.pages, {
    lockedAnswers: p2,
    cibles: ciblesValant({ cible_support_id: "S3138g" }),
  });
}

type Utilisateur = Awaited<ReturnType<typeof jusquAuDepart>>;

async function jusquAuDepart(p2?: Answers) {
  const { user } = afficherP3(p2);
  await user.click(screen.getByLabelText("Aller simple"));
  await user.type(screen.getByRole("spinbutton"), "1");
  await user.click(screen.getByRole("button", { name: "Suivant" }));
  await screen.findByRole("group", { name: /^Adresse du lieu de départ/ });
  return user;
}
