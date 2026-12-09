import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sheetUseCases } from "../../../front/socle/simulateur";
import type { SheetPdf } from "../../../front/socle/simulateur/sheet/sheet-pdf.port";
import {
  bouton,
  ouvrirLeSimulateur,
  qui,
  repondreJusquAuResultat,
} from "./questionnaire";
import { ecouterLesTelechargements } from "./telechargements";

describe("le téléchargement de la feuille", () => {
  it("suit « Imprimer », hors de ce qui s'imprime", async () => {
    await avecUneFeuille();

    const telecharger = bouton("Télécharger");
    expect(avant(bouton("Imprimer"), telecharger)).toBe(true);
    expect(telecharger.closest(".fr-no-print")).not.toBeNull();
  });

  it("attend et dit « Préparation du PDF » pendant que le PDF se prépare", async () => {
    await avecUneFeuille();

    fireEvent.click(bouton("Télécharger"));

    expect(bouton("Préparation du PDF")).toBeDisabled();
  });

  it("ne sort pas quand on a quitté la feuille avant que le PDF soit prêt", async () => {
    const ecoute = ecouterLesTelechargements();
    let liberer: (pdf: Blob) => void = () => {};
    const pdf: SheetPdf = {
      async photograph() {
        return document.createElement("canvas");
      },
      assemble() {
        return new Promise((tenir) => {
          liberer = tenir;
        });
      },
    };
    const user = await ouvrirLeSimulateur({
      modele: qui(async () => ({
        title: "Le résultat",
        sheet: { title: "Votre commande", body: "Un contenu" },
      })),
      sheet: sheetUseCases(pdf),
    });
    await repondreJusquAuResultat(user);
    await screen.findByRole("heading", { level: 1, name: "Le résultat" });
    fireEvent.click(bouton("Télécharger"));

    await user.click(bouton("Précédent"));
    liberer(new Blob(["%PDF"], { type: "application/pdf" }));
    await new Promise((tenir) => setTimeout(tenir, 0));

    expect(ecoute.telechargements).toHaveLength(0);
    ecoute.arreter();
  });

  it("qui échoue le dit, garde la feuille affichée et permet de réessayer", async () => {
    await avecUneFeuille();

    fireEvent.click(bouton("Télécharger"));

    expect(
      await within(laVisionneuse()).findByText(
        "Le téléchargement a échoué. Réessayez ou utilisez « Imprimer ».",
      ),
    ).toHaveAttribute("role", "status");
    expect(within(laFeuille()).getByText("Un contenu")).toBeVisible();
    expect(bouton("Télécharger")).toBeEnabled();
  });
});

async function avecUneFeuille() {
  const user = await ouvrirLeSimulateur({
    modele: qui(async () => ({
      title: "Le résultat",
      sheet: { title: "Votre commande", body: "Un contenu" },
    })),
  });
  await repondreJusquAuResultat(user);
  await screen.findByRole("heading", { level: 1, name: "Le résultat" });
  return user;
}

function laVisionneuse() {
  return screen.getByRole("region", { name: "Aperçu de la fiche patient" });
}

function laFeuille() {
  return screen.getByRole("article", { name: "Fiche explicative patient" });
}

function avant(premier: HTMLElement, second: HTMLElement) {
  return (
    (premier.compareDocumentPosition(second) &
      Node.DOCUMENT_POSITION_FOLLOWING) !==
    0
  );
}
