import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { afterLock, page, QuestionFactory } from "../../../core/socle";
import { CerfaFactory } from "../../../front/socle";
import type { Model } from "../../../front/socle/model.types";
import { casDUsageDuCerfaFactice } from "../cerfa/pdf-factice";
import { modeleDeTest } from "../modele-de-test";
import {
  allerAuResultat,
  bouton,
  detailsDuStepper,
  ouvrirLeSimulateur,
  QUANTITE,
  radio,
} from "./questionnaire";

const CHAMP = { name: "Votre commande" };
const TROP_LONG = "Trop long pour le bon. Raccourcissez.";
const TIENT = "Ce texte ira sur le bon.";
const VIDE = "Vous pouvez laisser ce champ vide.";
const IMPRIMER = "Imprimer le bon de commande";
const NON_MESURE =
  "La longueur de ce texte n’a pas pu être vérifiée. Réessayez pour continuer.";

describe("le texte à relire, sous la dernière page du complément", () => {
  it("s'affiche prérempli, avec la phrase d'un texte qui tient et son compteur", async () => {
    await jusquALaRelecture();

    const champ = await screen.findByRole("textbox", CHAMP);

    expect(champ).toHaveValue("thé, lait");
    await waitFor(() =>
      expect(champ).toHaveAccessibleDescription(`${TIENT} 9 / 12 caractères`),
    );
    expect(bouton("Suivant")).toBeEnabled();
  });

  it("trop long, garde toute la saisie, le dit par une erreur, et retient « Suivant »", async () => {
    const user = await jusquALaRelecture();
    const champ = await screen.findByRole("textbox", CHAMP);

    await user.type(champ, " et un nuage");

    expect(champ).toHaveValue("thé, lait et un nuage");
    expect(champ).toBeInvalid();
    expect(champ).toHaveAccessibleDescription(
      `${TROP_LONG} 21 / 12 caractères`,
    );
    expect(bouton("Suivant")).toBeDisabled();
  });

  it("ne change sa phrase qu'en changeant de verdict, pas à chaque frappe", async () => {
    const user = await jusquALaRelecture();
    const champ = await screen.findByRole("textbox", CHAMP);
    const phrase = () =>
      within(champ.closest(".fr-input-group") as HTMLElement).getByRole(
        "status",
      ).textContent;
    await waitFor(() => expect(phrase()).toBe(TIENT));

    await user.type(champ, " et un nuage");
    const deborde = phrase();
    expect(deborde).toBe(TROP_LONG);
    await user.type(champ, " encore");
    expect(phrase()).toBe(deborde);

    await user.clear(champ);
    await user.type(champ, "thé");
    expect(phrase()).toBe(TIENT);
  });

  it("raccourci, laisse passer, et le document se dit prêt", async () => {
    const user = await jusquALaRelecture();
    const champ = await screen.findByRole("textbox", CHAMP);
    await user.type(champ, " et un nuage");

    await user.clear(champ);
    await user.type(champ, "thé nature");
    await user.click(bouton("Suivant"));

    await screen.findByRole("button", { name: IMPRIMER });
    await waitFor(() =>
      expect(detailsDuStepper()).toBe("Préparation terminée."),
    );
  });

  it("modifié, se retrouve tel quel au retour du document", async () => {
    const user = await jusquALaRelecture();
    const champ = await screen.findByRole("textbox", CHAMP);
    await user.clear(champ);
    await user.type(champ, "thé nature");
    await user.click(bouton("Suivant"));
    await screen.findByRole("button", { name: IMPRIMER });

    await user.click(bouton("Précédent"));

    expect(await screen.findByRole("textbox", CHAMP)).toHaveValue("thé nature");
  });

  it("vidé, se dit libre de le rester, passe, et revient vide", async () => {
    const user = await jusquALaRelecture();
    const champ = await screen.findByRole("textbox", CHAMP);

    await user.clear(champ);

    expect(champ).toHaveAccessibleDescription(`${VIDE} 0 / 12 caractères`);
    await user.click(bouton("Suivant"));
    await screen.findByRole("button", { name: IMPRIMER });
    await user.click(bouton("Précédent"));
    expect(await screen.findByRole("textbox", CHAMP)).toHaveValue("");
  });
});

describe("le document qui se prépare, sous le texte relu", () => {
  it("fige le texte et retient « Suivant », puis ouvre le document", async () => {
    const gabarit = retenuApresLaMesure();
    const user = await jusquALaRelecture(undefined, gabarit.charge);
    const champ = await screen.findByRole("textbox", CHAMP);
    await waitFor(() => expect(bouton("Suivant")).toBeEnabled());

    await user.click(bouton("Suivant"));

    expect(
      await screen.findByText("Génération du document en cours…"),
    ).toBeVisible();
    expect(champ.closest("[inert]")).not.toBeNull();
    expect(bouton("Suivant")).toBeDisabled();
    gabarit.lache();
    await screen.findByRole("button", { name: IMPRIMER });
  });
});

describe("la mesure du texte à relire", () => {
  it("tant qu'elle se charge, retient « Suivant »", async () => {
    await jusquALaRelecture(() => new Promise(() => {}));

    expect(await screen.findByRole("textbox", CHAMP)).toHaveValue("thé, lait");
    expect(bouton("Suivant")).toBeDisabled();
  });

  it("ratée, garde le texte et le dit, puis « Réessayer » la refait", async () => {
    let joignable = false;
    const user = await jusquALaRelecture(async () => {
      if (!joignable) throw new Error("gabarit injoignable");
      return (_entree, texte) => ({ fits: texte.length <= 12, maximum: 12 });
    });
    const champ = await screen.findByRole("textbox", CHAMP);
    await waitFor(() => expect(champ).toHaveAccessibleDescription(NON_MESURE));
    expect(champ).toHaveValue("thé, lait");
    expect(champ).toBeValid();
    expect(bouton("Suivant")).toBeDisabled();

    joignable = true;
    await user.click(bouton("Réessayer"));

    await waitFor(() =>
      expect(champ).toHaveAccessibleDescription(`${TIENT} 9 / 12 caractères`),
    );
    expect(bouton("Suivant")).toBeEnabled();
  });
});

describe("une dernière page à choix unique", () => {
  it("reste après le choix, montre le texte à relire, et attend « Suivant »", async () => {
    const user = await ouvrirLeSimulateur({
      modele: aRelire(SERVICE),
      cerfa: casDUsageDuCerfaFactice(12),
    });
    await allerAuResultat(user);
    await user.click(bouton("Compléter la commande"));

    await user.click(radio("En salle"));

    expect(await screen.findByRole("textbox", CHAMP)).toHaveValue("thé, lait");
    await user.click(bouton("Suivant"));
    await screen.findByRole("button", { name: IMPRIMER });
  });
});

const { strictText } = CerfaFactory;

function retenuApresLaMesure() {
  let lache: () => void = () => {};
  const retenu = new Promise<void>((resolve) => {
    lache = resolve;
  });
  let chargements = 0;
  const charge = async (reel: Gabarit) => {
    chargements += 1;
    if (chargements > 1) await retenu;
    return reel();
  };
  return { charge, lache: () => lache() };
}

type Gabarit = NonNullable<
  (typeof modeleDeTest.cerfa.places)["bon-de-commande"]
>["template"];

function aRelire(
  complement = modeleDeTest.core.complement,
  charge: (reel: Gabarit) => ReturnType<Gabarit> = (reel) => reel(),
): Model {
  const lu = modeleDeTest.cerfa.places["bon-de-commande"];
  const bon = lu && { ...lu, template: () => charge(lu.template) };
  const commande = strictText("commande", "Commande", {
    review: {
      label: "Votre commande",
      overflowing: TROP_LONG,
      fitting: TIENT,
      empty: VIDE,
    },
  });
  return {
    ...modeleDeTest,
    core: { ...modeleDeTest.core, complement },
    cerfa: {
      ...modeleDeTest.cerfa,
      places: {
        "bon-de-commande": { ...bon, fields: { ...bon?.fields, commande } },
      },
    },
  } as Model;
}

const question = new QuestionFactory<
  { service: "salle" | "terrasse" },
  Record<never, never>,
  Record<never, never>
>({ faits: { reads: {} }, cibles: {} } as never);

const SERVICE = afterLock({
  id: "P3",
  title: "Compléter la commande",
  pages: [
    page(
      "service",
      question
        .singleChoice("service", "Où la servir ?")
        .possibleAnswers({ salle: "En salle", terrasse: "En terrasse" }),
    ),
  ],
}) as never;

async function jusquALaRelecture(
  mesurer?: Parameters<typeof casDUsageDuCerfaFactice>[1],
  charge?: Parameters<typeof aRelire>[1],
) {
  const user = await ouvrirLeSimulateur({
    modele: aRelire(undefined, charge),
    cerfa: casDUsageDuCerfaFactice(12, mesurer),
  });
  await allerAuResultat(user);
  await user.click(bouton("Compléter la commande"));
  await user.type(screen.getByRole("spinbutton", QUANTITE), "2");
  return user;
}
