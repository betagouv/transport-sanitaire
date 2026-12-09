// L'urgence, Q2.3.4, garde sa place au retour du résultat : « Précédent »
// rouvre la page du trajet avec l'urgence sous le même déclencheur, une seule
// fois, sa réponse gardée (recette du 19 novembre 2026, constat 4 ; arbitrage
// du 23 novembre, point 10). Le vrai simulateur : le résultat remplace le
// questionnaire à l'écran, puis le rouvre.

import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { R2 } from "../../../../core/models/eligibilite/r2/r2.service";
import type { Seed } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import { RattachementSessionService } from "../../../../front/socle/rattachement";
import { declencheurDe } from "../../../socle/questionnaire/panneaux";
import { ouvrirLeSimulateur } from "../../../socle/simulateur/questionnaire";
import { choisir, choisirDans } from "../formulaire-du-modele";
import { SANS_SITUATION } from "./reponses-de-la-permission";

// Le catalogue des textes est chargé une fois : le résultat n'attend pas.
await R2.catalogue();

beforeEach(() => RattachementSessionService.ranger(null));

const URGENCE = /^Ce transport est-il urgent/;
const SERIE = /^Pour le même traitement/;
const TERRESTRE = /^Pour ce déplacement, un transport terrestre/;

// Une consultation ordinaire, ouverte sur la page du trajet.
const { "Q2.3.1": _, "Q2.3.2": __, ...AVANT_LE_TRAJET } = SANS_SITUATION;
const CONSULTATION: Seed["answers"] = {
  ...AVANT_LE_TRAJET,
  "Q2.1": "1_CONSULTATION",
};

const ligne = () => screen.getByRole("checkbox", { name: /^Une partie/ });
const plusDe150 = () => screen.getByRole("radio", { name: "Plus de 150 km." });
const urgences = () => screen.queryAllByRole("group", { name: URGENCE });
const declencheurDeLUrgence = () =>
  declencheurDe(screen.getByRole("group", { name: URGENCE }));
const ouiDeLUrgence = () =>
  within(screen.getByRole("group", { name: URGENCE })).getByRole("radio", {
    name: /^Oui\.$/,
  });

describe("l'urgence au retour du résultat, sur la page du trajet", () => {
  it("reste sous la ligne cochée à 50 km, puis la distance allongée", async () => {
    const user = await ouvrirLeTrajet();
    await choisir(user, /^50 km ou moins/);
    await user.click(ligne());
    await choisirDans(user, TERRESTRE, /^Non$/);
    await choisirDans(user, URGENCE, /^Oui\.$/);
    await user.click(plusDe150());
    await choisirDans(user, SERIE, /^Non\.$/);
    expect(declencheurDeLUrgence()).toBe(ligne());

    await allerEtRevenir(user);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
    expect(ouiDeLUrgence()).toBeChecked();
  });

  // La ligne seule n'ouvre pas l'urgence : la distance les rend effectives
  // ensemble, et la ligne, cochée la première, l'emporte (point 10).
  it("reste sous la ligne cochée avant la distance, ouvertes ensemble", async () => {
    const user = await ouvrirLeTrajet();
    await user.click(ligne());
    expect(urgences()).toHaveLength(0);
    await user.click(plusDe150());
    await choisirDans(user, SERIE, /^Non\.$/);
    await choisirDans(user, TERRESTRE, /^Non$/);
    await choisirDans(user, URGENCE, /^Oui\.$/);
    expect(declencheurDeLUrgence()).toBe(ligne());

    await allerEtRevenir(user);
    await allerEtRevenir(user);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
    expect(ouiDeLUrgence()).toBeChecked();
  });

  it("reste sous la distance choisie avant la ligne", async () => {
    const user = await ouvrirLeTrajet();
    await user.click(plusDe150());
    await choisirDans(user, SERIE, /^Non\.$/);
    await user.click(ligne());
    await choisirDans(user, TERRESTRE, /^Non$/);
    await choisirDans(user, URGENCE, /^Oui\.$/);

    await allerEtRevenir(user);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(plusDe150());
    expect(ouiDeLUrgence()).toBeChecked();
  });

  it("ne bouge pas après plusieurs allers-retours", async () => {
    const user = await ouvrirLeTrajet();
    await choisir(user, /^50 km ou moins/);
    await user.click(ligne());
    await choisirDans(user, TERRESTRE, /^Non$/);
    await choisirDans(user, URGENCE, /^Oui\.$/);
    await user.click(plusDe150());
    await choisirDans(user, SERIE, /^Non\.$/);

    await allerEtRevenir(user);
    await allerEtRevenir(user);

    expect(urgences()).toHaveLength(1);
    expect(declencheurDeLUrgence()).toBe(ligne());
    expect(ouiDeLUrgence()).toBeChecked();
  });
});

// ---- implémentation ----

type User = Awaited<ReturnType<typeof ouvrirLeSimulateur>>;

// Le simulateur, ouvert par une seed écrite pour le test sur la page du trajet.
async function ouvrirLeTrajet(): Promise<User> {
  const seed = {
    id: "trajet",
    label: "Seed du test",
    description: "",
    answers: CONSULTATION,
    expected: {},
  };
  const user = await ouvrirLeSimulateur({ modele: model, seeds: [seed] });
  await user.click(await screen.findByRole("button", { name: "Seeds" }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
  );
  await screen.findByRole("group", { name: /^Quelle distance sépare/ });
  return user;
}

// La page validée jusqu'au résultat, puis rouverte par « Précédent ».
async function allerEtRevenir(user: User) {
  await user.click(screen.getByRole("button", { name: "Voir le résultat" }));
  await screen.findByRole("button", { name: "Faire une nouvelle simulation" });
  await user.click(screen.getByRole("button", { name: "Précédent" }));
  await screen.findByRole("group", { name: URGENCE });
}
