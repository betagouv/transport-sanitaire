import { resolveObjectURL } from "node:buffer";
import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Model } from "../../../front/socle/model.types";
import { casDUsageDuCerfa } from "../cerfa/generer-le-cerfa";
import { drawnOn } from "../cerfa/pdf-aplati";
import { auGabarit, gabaritRetenu } from "./gabarit-retenu";
import {
  allerAuCerfa,
  bouton,
  ouvrirLeSimulateur,
  QUANTITE,
  sansBouton,
  validerLeComplement,
} from "./questionnaire";
import { ecouterLesTelechargements } from "./telechargements";

// Le cerfa s'imprime et se télécharge sous le second résultat, rempli dans le
// navigateur pendant que le complément attend : le résultat s'ouvre sur son
// PDF prêt, et les deux actions portent le même PDF. Il porte la date du jour
// où le complément a été validé. Une génération ratée laisse le complément et
// sa saisie, et se retente.

type User = Awaited<ReturnType<typeof ouvrirLeSimulateur>>;

// Ce fichier porte sur le PDF que l'écran produit : il prend le vrai.
const ouvrirLeSimulateurAuVraiPdf = (
  options: Parameters<typeof ouvrirLeSimulateur>[0] = {},
) => ouvrirLeSimulateur({ cerfa: casDUsageDuCerfa(), ...options });

const TELECHARGER = "Télécharger le bon de commande";
const IMPRIMER = "Imprimer le bon de commande";
let ecoute: ReturnType<typeof ecouterLesTelechargements>;

beforeEach(() => {
  ecoute = ecouterLesTelechargements();
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  ecoute.arreter();
  vi.useRealTimers();
});

describe("le second résultat", () => {
  it("porte le titre que le modèle donne à la préconisation", async () => {
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /^Commande complétée : thé, lait Étape/,
      }),
    ).toBeVisible();
  });
});

describe("le cerfa", () => {
  it("se télécharge rempli et aplati, sous un nom daté", async () => {
    vi.setSystemTime(new Date("2026-10-14T10:00:00Z"));
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);

    const pdf = await telecharger(user);

    expect(pdf.nom).toBe("bon-de-commande-2026-10-14.pdf");
    expect(await drawnOn(await pdf.contenu())).toEqual({
      fields: 0,
      texts: ["thé, lait", "2", "2026-10-14"],
    });
  });

  it("propose « Imprimer » avant « Télécharger », dans l'ordre où ils s'empilent", async () => {
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);

    const imprimer = await genere(IMPRIMER);
    const telecharger = await genere(TELECHARGER);
    expect(
      imprimer.compareDocumentPosition(telecharger) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("s'imprime tel qu'il se télécharge", async () => {
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);

    const imprime = await imprimer(user);
    const telecharge = await telecharger(user);

    expect(imprime).toEqual(await telecharge.contenu());
  });

  it("garde la date du jour où le complément a été validé", async () => {
    vi.setSystemTime(new Date("2026-10-14T10:00:00Z"));
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);
    vi.setSystemTime(new Date("2026-10-15T10:00:00Z"));

    const pdf = await telecharger(user);

    expect(pdf.nom).toBe("bon-de-commande-2026-10-14.pdf");
    expect((await drawnOn(await pdf.contenu())).texts).toContain("2026-10-14");
  });

  it("prend la date du jour quand le complément est validé à nouveau", async () => {
    vi.setSystemTime(new Date("2026-10-14T10:00:00Z"));
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);
    vi.setSystemTime(new Date("2026-10-15T10:00:00Z"));
    await user.click(bouton("Précédent"));
    await user.click(bouton("Terminer"));

    const pdf = await telecharger(user);

    expect((await drawnOn(await pdf.contenu())).texts).toContain("2026-10-15");
  });

  it("s'ouvre sur son PDF prêt : le texte, les deux actions, sans attente", async () => {
    const user = await ouvrirLeSimulateurAuVraiPdf();
    await allerAuCerfa(user);

    expect(screen.getByText("Commande : thé, lait, 2 tasses")).toBeVisible();
    expect(bouton(IMPRIMER)).toBeEnabled();
    expect(bouton(TELECHARGER)).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });
});

describe("le cerfa qui se prépare, sur le complément", () => {
  it("dit qu'il se génère, fige la page, puis ouvre le résultat sous son titre", async () => {
    const gabarit = gabaritRetenu();
    const user = await ouvrirLeSimulateurAuVraiPdf({
      modele: auTitreDAttente(auGabarit(gabarit.charge)),
    });
    await validerLeComplement(user);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Génération du document en cours…",
    );
    expect(screen.getByRole("spinbutton", QUANTITE)).toHaveValue(2);
    expect(bouton("Terminer")).toBeDisabled();
    expect(sansBouton(IMPRIMER)).toBe(true);
    gabarit.lache();

    await screen.findByRole("button", { name: IMPRIMER });
    expect(titre()).toHaveTextContent(/^Commande complétée : thé, lait/);
    expect(screen.getByText("Commande : thé, lait, 2 tasses")).toBeVisible();
  });

  it("qui ne se génère pas le dit, garde la saisie, et propose « Réessayer »", async () => {
    const user = await ouvrirLeSimulateurAuVraiPdf({ modele: sansGabarit() });
    await validerLeComplement(user);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La génération du document a échoué. Réessayez.",
    );
    expect(screen.getByRole("spinbutton", QUANTITE)).toHaveValue(2);
    expect(bouton("Réessayer")).toBeEnabled();
    expect(sansBouton(IMPRIMER)).toBe(true);
    expect(ecoute.telechargements).toEqual([]);
  });

  it("qui a échoué se génère à « Réessayer », sans ressaisie, puis ouvre le résultat", async () => {
    const gabarit = gabaritRetenu({ echoueDAbord: true });
    const user = await ouvrirLeSimulateurAuVraiPdf({
      modele: auGabarit(gabarit.charge),
    });
    await validerLeComplement(user);
    await screen.findByRole("alert");

    await user.click(bouton("Réessayer"));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Génération du document en cours…",
    );
    expect(screen.queryByRole("alert")).toBeNull();
    gabarit.lache();

    const pdf = await telecharger(user);
    expect((await drawnOn(await pdf.contenu())).texts).toContain("2");
    expect(screen.getByText("Commande : thé, lait, 2 tasses")).toBeVisible();
  });

  it("dont l'échec ne se dit plus dès que la saisie change, et « Terminer » le régénère", async () => {
    const gabarit = gabaritRetenu({ echoueDAbord: true });
    const user = await ouvrirLeSimulateurAuVraiPdf({
      modele: auGabarit(gabarit.charge),
    });
    await validerLeComplement(user);
    await screen.findByRole("alert");
    gabarit.lache();

    const saisie = screen.getByRole("spinbutton", QUANTITE);
    await user.clear(saisie);
    await user.type(saisie, "3");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.click(bouton("Terminer"));

    expect(
      await screen.findByText("Commande : thé, lait, 3 tasses"),
    ).toBeVisible();
  });
});

// ---- implémentation ----

async function telecharger(user: User) {
  await user.click(await genere(TELECHARGER));
  await waitFor(() => expect(ecoute.telechargements).toHaveLength(1));
  const [pdf] = ecoute.telechargements;
  if (!pdf) throw new Error("Aucun téléchargement.");
  return pdf;
}

// Le bouton `name`, actif une fois le PDF généré.
async function genere(name: string) {
  const action = await screen.findByRole("button", { name });
  await waitFor(() => expect(action).toBeEnabled());
  return action;
}

// Le PDF que le cadre d'impression charge. Le navigateur de test ne l'imprime
// pas : on relit le blob derrière son URL, par Node, qui l'a créée.
async function imprimer(user: User) {
  await user.click(await genere(IMPRIMER));
  const cadre = document.querySelector("iframe");
  const blob = cadre && resolveObjectURL(cadre.src);
  if (!blob) throw new Error("Aucun PDF à imprimer.");
  return new Uint8Array(await blob.arrayBuffer());
}

const titre = () => screen.getByRole("heading", { level: 1 });

// `modele`, qui titre autrement le document pas encore prêt.
function auTitreDAttente(modele: Model): Model {
  const { cerfa } = modele.core;
  const pendingTitle = cerfa.title.compute(() => "Commande en attente");
  return {
    ...modele,
    core: { ...modele.core, cerfa: { ...cerfa, pendingTitle } },
  } as Model;
}

// Le modèle de test, dont le gabarit ne se charge pas.
function sansGabarit(): Model {
  return auGabarit(() => Promise.reject(new Error("Gabarit introuvable.")));
}
