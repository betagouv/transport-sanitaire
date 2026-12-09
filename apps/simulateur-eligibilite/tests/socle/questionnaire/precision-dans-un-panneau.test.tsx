import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { page, QuestionFactory, ReadingFactory } from "../../../core/socle";
import { afficher } from "./afficher";

// Une précision qui dépend d'un champ déjà dans un panneau le suit dans ce même
// panneau : pas de second fond ni de retrait de plus. L'ordre du DOM, donc
// celui de la touche Tab, suit le champ qui l'ouvre. Des réponses
// indépendantes ouvrent chacune leur panneau. Les pages sont écrites ici.

type Questions = {
  lieu: "domicile" | "structure";
  nom: string;
  statut: "public" | "prive";
  siret: string;
  situations: readonly ("ald" | "accident")[];
  affection: string;
  accident: string;
};

const question = new QuestionFactory<Questions>();
const given = new ReadingFactory<Questions>();

const lieu = given.question("lieu").answer();
const statut = given.question("statut").answer();
const situations = given.question("situations").answer();

const UN_LIEU = page(
  "lieu",
  question
    .singleChoice("lieu", "Quel lieu ?")
    .possibleAnswers({ domicile: "Domicile", structure: "Structure de soins" }),
  question
    .text("nom", "Nom de la structure")
    .appliesWhen(lieu.is("structure"))
    .shownUnder("lieu", "structure"),
  question
    .singleChoice("statut", "Quel statut ?")
    .possibleAnswers({ public: "Public", prive: "Privé" })
    .appliesWhen(lieu.is("structure"))
    .shownUnder("lieu", "structure"),
  question
    .text("siret", "SIRET de la structure")
    .appliesWhen(lieu.is("structure").and(statut.is("prive")))
    .shownUnder("statut", "prive"),
);

const DES_SITUATIONS = page(
  "situations",
  question
    .multipleChoice("situations", "Quelles situations ?")
    .possibleAnswers({
      ald: "Une affection de longue durée",
      accident: "Un accident",
    }),
  question
    .text("affection", "Quelle affection ?")
    .appliesWhen(situations.checked("ald"))
    .shownUnder("situations", "ald"),
  question
    .text("accident", "Quel accident ?")
    .appliesWhen(situations.checked("accident"))
    .shownUnder("situations", "accident"),
);

const PANNEAU = ".socle-conditional-panel";
const champ = (name: RegExp) => screen.getByRole("textbox", { name });
const choix = (name: string) => screen.getByRole("radio", { name });
const statutDuLieu = () => screen.getByRole("group", { name: "Quel statut ?" });
const siret = () => champ(/^siret/i);
const panneaux = () => document.querySelectorAll(PANNEAU);
const suit = (avant: Element, apres: Element) =>
  avant.compareDocumentPosition(apres) & Node.DOCUMENT_POSITION_FOLLOWING;

async function jusquAuSiret() {
  const { user } = afficher([UN_LIEU]);
  await user.click(choix("Structure de soins"));
  await user.click(choix("Privé"));
  return user;
}

describe("une précision sous un champ déjà dans un panneau", () => {
  it("s'affiche dans ce panneau, après le champ qui l'ouvre", async () => {
    await jusquAuSiret();

    expect(panneaux()).toHaveLength(1);
    expect(document.querySelector(`${PANNEAU} ${PANNEAU}`)).toBeNull();
    expect(siret().closest(PANNEAU)).toBe(statutDuLieu().closest(PANNEAU));
    expect(suit(statutDuLieu(), siret())).toBeTruthy();
  });

  it("partage le panneau avec les autres questions du même parent", async () => {
    await jusquAuSiret();

    const nom = champ(/^nom de la structure/i);
    expect(nom.closest(PANNEAU)).toBe(statutDuLieu().closest(PANNEAU));
    expect(suit(nom, statutDuLieu())).toBeTruthy();
  });

  it("se rejoint à la touche Tab depuis le champ qui l'ouvre", async () => {
    const user = await jusquAuSiret();

    await user.tab();

    expect(siret()).toHaveFocus();
  });

  it("disparaît avec la réponse qui l'ouvre, et le panneau reste", async () => {
    const user = await jusquAuSiret();

    await user.click(choix("Public"));

    expect(screen.queryByRole("textbox", { name: /^siret/i })).toBeNull();
    expect(panneaux()).toHaveLength(1);
  });

  it("disparaît avec tout le panneau quand on ferme celui-ci", async () => {
    const user = await jusquAuSiret();

    await user.click(choix("Domicile"));

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(panneaux()).toHaveLength(0);
  });

  it("retirée, rend le focus à la réponse qui ouvre le panneau", async () => {
    await jusquAuSiret();

    siret().focus();
    fireEvent.click(choix("Public"));

    expect(choix("Structure de soins")).toHaveFocus();
  });
});

describe("des réponses indépendantes", () => {
  it("ouvrent chacune leur panneau", async () => {
    const { user } = afficher([DES_SITUATIONS]);

    await user.click(screen.getByRole("checkbox", { name: /^une affection/i }));
    await user.click(screen.getByRole("checkbox", { name: /^un accident/i }));

    expect(panneaux()).toHaveLength(2);
    expect(champ(/^quelle affection/i).closest(PANNEAU)).not.toBe(
      champ(/^quel accident/i).closest(PANNEAU),
    );
  });
});
