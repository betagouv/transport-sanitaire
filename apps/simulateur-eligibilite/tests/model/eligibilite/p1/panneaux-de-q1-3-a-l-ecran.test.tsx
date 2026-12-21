import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Questions } from "../../../../core/models/eligibilite/questions/reponses.types";
import type { Answers } from "../../../../core/socle/questionnaire-engine";
import { Simulation } from "../../../../core/socle/simulation";
import { model } from "../../../../front/models/eligibilite";
import {
  afficherLaSimulation,
  afficherLeQuestionnaire,
  avecUnProfessionnel,
  choisir,
  cocher,
  page,
  suivant,
} from "../formulaire-du-modele";

describe("les panneaux de Q1.3", () => {
  it.each([
    [ALD, Q13B],
    [DIALYSE, Q13A],
    [TIERS, DATE],
  ])("%s ouvre son panneau juste sous elle", async (cas, precision) => {
    const user = await surQ13();
    await cocher(user, cas);
    await precisionDe(precision);

    expect(panneauSous(cas)).not.toBeNull();
    expect(panneauSous(cas)?.textContent).toMatch(precision);
    expect(panneaux()).toHaveLength(1);
  });

  it("les trois cochées : un panneau chacune, et la liste reprend après", async () => {
    const user = await surQ13();
    for (const cas of [ALD, DIALYSE, TIERS]) await cocher(user, cas);
    await precisionDe(DATE);

    expect(panneaux()).toHaveLength(3);
    for (const cas of [ALD, DIALYSE, TIERS])
      expect(panneauSous(cas)).not.toBeNull();
    expect(
      panneauSous(ALD)?.nextElementSibling?.classList.contains(
        "fr-checkbox-group",
      ),
    ).toBe(true);
  });

  it("répondre dans le panneau ne décoche pas la case", async () => {
    const user = await surQ13();
    await cocher(user, ALD);
    await page(Q13B);

    await choisir(user, LIEN_DIRECT);

    expect(screen.getByRole("checkbox", { name: ALD })).toBeChecked();
    expect(panneauSous(ALD)).not.toBeNull();
  });

  it("la case décochée ferme le panneau : ni fond, ni champ", async () => {
    const user = await surQ13();
    await cocher(user, ALD);
    await page(Q13B);

    await cocher(user, ALD);

    expect(panneaux()).toHaveLength(0);
    expect(screen.queryByRole("group", { name: Q13B })).toBeNull();
  });

  it.each([
    [ALD, Q13B, LIEN_DIRECT],
    [DIALYSE, Q13A, HEMODIALYSE],
  ])(
    "%s décochée puis recochée : sa précision revient vide (SQ-02, SQ-03)",
    async (cas, precision, reponse) => {
      const user = await surQ13();
      await cocher(user, cas);
      await page(precision);
      await choisir(user, reponse);

      await cocher(user, cas);
      await cocher(user, cas);

      expect(screen.getByRole("radio", { name: reponse })).not.toBeChecked();
      expect(screen.getByRole("button", { name: "Suivant" })).toBeDisabled();
    },
  );
});

const Q13 = /^Avant d’établir le mode de transport/;
const CORPULENCE = /^Le patient pèse au moins 110 kg et présente un IMC ≥ 30\./;
const PRECISION_BARIATRIQUE = /^Précisez la situation clinique du patient/;
const TRANCHE_1 =
  /^Poids d’au moins 110 kg et strictement inférieur à 240 kg\.$/;
const TRANCHE_2 = /^Poids supérieur ou égal à 240 kg\.$/;
describe("le panneau des tranches bariatriques", () => {
  it("cas 01 : sans critère d'ambulance, ni case ni panneau", async () => {
    const user = afficherLeQuestionnaire();
    await avecUnProfessionnel(user, [/^Ne peut pas se déplacer/]);

    expect(screen.queryByRole("checkbox", { name: CORPULENCE })).toBeNull();
  });

  it("cas 04 et 06 : la case ouvre le panneau, deux tranches sans présélection ni mesure", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);

    const panneau = await page(PRECISION_BARIATRIQUE);
    const radios = within(panneau).getAllByRole<HTMLInputElement>("radio");
    expect(radios.map((radio) => radio.labels?.[0]?.textContent)).toEqual([
      "Poids d’au moins 110 kg et strictement inférieur à 240 kg.",
      "Poids supérieur ou égal à 240 kg.",
    ]);
    for (const radio of radios) expect(radio).not.toBeChecked();
    expect(screen.queryByRole("spinbutton")).toBeNull();

    await choisir(user, TRANCHE_1);
    expect(screen.getByRole("radio", { name: TRANCHE_1 })).toBeChecked();
    expect(screen.getByRole("group", { name: Q13 })).toBeInTheDocument();

    await choisir(user, TRANCHE_2);
    expect(screen.getByRole("radio", { name: TRANCHE_2 })).toBeChecked();
    expect(screen.getByRole("radio", { name: TRANCHE_1 })).not.toBeChecked();
  });

  it("cas 09 : « Suivant » sans tranche décoche la case et efface le niveau", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);
    await page(PRECISION_BARIATRIQUE);

    await suivant(user);

    expect(
      screen.getByRole("checkbox", { name: CORPULENCE }),
    ).not.toBeChecked();
    expect(
      screen.getByText("Cochez au moins une réponse."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: PRECISION_BARIATRIQUE }),
    ).toBeNull();
    expect(screen.getByRole("group", { name: Q13 })).toBeInTheDocument();
  });

  it("cas 09 : une tranche choisie peut être retirée", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);
    await page(PRECISION_BARIATRIQUE);
    await choisir(user, TRANCHE_1);

    await user.click(screen.getByRole("button", { name: "Effacer le choix" }));

    expect(screen.getByRole("radio", { name: TRANCHE_1 })).not.toBeChecked();
    expect(
      screen.queryByRole("button", { name: "Effacer le choix" }),
    ).toBeNull();
    await suivant(user);
    expect(
      screen.getByRole("checkbox", { name: CORPULENCE }),
    ).not.toBeChecked();
  });

  it("cas 10 : changer de tranche ne ferme ni n'efface le panneau ALD", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);
    await cocher(user, ALD);
    await page(PRECISION_BARIATRIQUE);
    await page(Q13B);

    await choisir(user, TRANCHE_1);
    expect(screen.getByRole("group", { name: Q13B })).toBeInTheDocument();
    await choisir(user, TRANCHE_2);
    expect(screen.getByRole("group", { name: Q13B })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suivant" })).toBeDisabled();

    await choisir(user, LIEN_DIRECT);
    expect(screen.getByRole("button", { name: "Suivant" })).toBeEnabled();
  });

  it("cas 11 : « Précédent » retrouve la tranche choisie", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);
    await page(PRECISION_BARIATRIQUE);
    await choisir(user, TRANCHE_1);
    await suivant(user);
    await waitFor(() =>
      expect(screen.queryByRole("group", { name: Q13 })).toBeNull(),
    );

    await user.click(screen.getByRole("button", { name: "Précédent" }));

    expect(await page(Q13)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: CORPULENCE })).toBeChecked();
    expect(screen.getByRole("radio", { name: TRANCHE_1 })).toBeChecked();
  });

  it("cas 12 : décocher la case efface la tranche, la recocher rouvre sans choix", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);
    await page(PRECISION_BARIATRIQUE);
    await choisir(user, TRANCHE_1);

    await cocher(user, CORPULENCE);
    expect(
      screen.queryByRole("group", { name: PRECISION_BARIATRIQUE }),
    ).toBeNull();

    await cocher(user, CORPULENCE);
    expect(await page(PRECISION_BARIATRIQUE)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: TRANCHE_1 })).not.toBeChecked();
  });

  it("cas 19 : une ancienne case cochée sans tranche s'affiche décochée, sans niveau", async () => {
    const anciennes: Answers<Questions> = {
      "Q0.1": "1_VERIFIER",
      "Q1.1": "3_AVEC_UN_PROFESSIONNEL",
      "Q1.2": ["8_BRANCARDAGE"],
      "Q1.3": ["1_FORTE_CORPULENCE"],
    };
    const reprise = Simulation.resume(model.core, anciennes);
    afficherLaSimulation(reprise.back());

    expect(await page(Q13)).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: CORPULENCE }),
    ).not.toBeChecked();
    expect(
      screen.queryByRole("group", { name: PRECISION_BARIATRIQUE }),
    ).toBeNull();
  });

  it("cas 02 : le dernier critère d'ambulance retiré efface la case et le niveau", async () => {
    const user = await surQ13();
    await cocher(user, CORPULENCE);
    await page(PRECISION_BARIATRIQUE);
    await choisir(user, TRANCHE_1);
    await user.click(screen.getByRole("button", { name: "Précédent" }));
    await page(/^Quelles aides ou conditions particulières/);

    await cocher(user, /^Nécessite un brancardage/);
    await cocher(user, /^Ne peut pas se déplacer/);
    await suivant(user);
    await page(Q13);
    expect(screen.queryByRole("checkbox", { name: CORPULENCE })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Précédent" }));
    await page(/^Quelles aides ou conditions particulières/);
    await cocher(user, /^Ne peut pas se déplacer/);
    await cocher(user, /^Nécessite un brancardage/);
    await suivant(user);
    await page(Q13);
    expect(
      screen.getByRole("checkbox", { name: CORPULENCE }),
    ).not.toBeChecked();
    expect(
      screen.queryByRole("group", { name: PRECISION_BARIATRIQUE }),
    ).toBeNull();
  });
});

const ALD = /^Le patient est en Affection Longue Durée/;
const DIALYSE = /^Ce déplacement concerne une séance de dialyse/;
const TIERS =
  /^Ce déplacement est en rapport avec un accident causé par un tiers/;
const Q13A = /^La séance prévue est-elle une séance d’hémodialyse/;
const Q13B = /^Précisez le lien entre le transport et l'Affection/;
const DATE = /^À quelle date cet accident a-t-il eu lieu/;
const LIEN_DIRECT = /^Soin ou examen directement lié/;
const HEMODIALYSE = /^Oui\./;

const precisionDe = (precision: RegExp) =>
  precision === DATE ? screen.findByLabelText(DATE) : page(precision);

const surQ13 = async () => {
  const user = afficherLeQuestionnaire();
  await avecUnProfessionnel(user, [/^Nécessite un brancardage/]);
  return user;
};

const carteDe = (cas: RegExp) =>
  screen.getByRole("checkbox", { name: cas }).closest(".fr-checkbox-group");

const panneauSous = (cas: RegExp) => {
  const suivant = carteDe(cas)?.nextElementSibling;
  return suivant?.classList.contains("socle-conditional-panel")
    ? suivant
    : null;
};

const panneaux = () =>
  Array.from(document.querySelectorAll(".socle-conditional-panel"));
