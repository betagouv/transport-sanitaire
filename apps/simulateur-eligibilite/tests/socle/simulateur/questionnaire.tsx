import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import type { Seed } from "../../../core/socle/simulation";
import type { AnalyticsUseCases } from "../../../front/socle/analytics";
import { App } from "../../../front/socle/app";
import type { CerfaUseCases } from "../../../front/socle/cerfa";
import type { FirstResult, Model } from "../../../front/socle/model.types";
import type { SheetUseCases } from "../../../front/socle/simulateur";
import { snapshotReferentiel } from "../../../shared/snapshot-referentiel.adapter";
import { casDUsageDuCerfaFactice } from "../cerfa/pdf-factice";
import { modeleDeTest, seulModele } from "../modele-de-test";
import { seRattacher } from "../se-rattacher";
import { casDUsageDeLaFeuilleFactice } from "./pdf-factice-de-la-feuille";

type User = ReturnType<typeof userEvent.setup>;

export async function ouvrirLeSimulateur(
  options: {
    developerTools?: boolean;
    structure?: string;
    seeds?: readonly Seed[];
    modele?: Model;
    analytics?: AnalyticsUseCases;
    strictMode?: boolean;
    cerfa?: CerfaUseCases;
    sheet?: SheetUseCases;
  } = {},
): Promise<User> {
  const user = userEvent.setup();
  const app = (
    <App
      models={seulModele(modeleAvec(options.seeds, options.modele))}
      referentiel={snapshotReferentiel}
      developerTools={options.developerTools}
      analytics={options.analytics}
      cerfa={options.cerfa ?? casDUsageDuCerfaFactice()}
      sheet={options.sheet ?? casDUsageDeLaFeuilleFactice()}
    />
  );
  render(options.strictMode ? <StrictMode>{app}</StrictMode> : app);
  await seRattacher(user, options.structure);
  return user;
}

function modeleAvec(seeds?: readonly Seed[], modele: Model = modeleDeTest) {
  return seeds
    ? { ...modele, core: { ...modele.core, seeds: async () => seeds } }
    : modele;
}

export const BOISSON = { name: /^quelle boisson souhaitez-vous/i };
export const ACCOMPAGNEMENTS = { name: /^avec quoi/i };
export const QUANTITE = { name: /^combien de tasses/i };

export const question = (nom: { name: RegExp }) =>
  screen.findByRole("group", nom);

export const radio = (libelle: string) =>
  screen.getByRole("radio", { name: libelle });

export const caseACocher = (libelle: string) =>
  screen.getByRole("checkbox", { name: libelle });

export const bouton = (libelle: string) =>
  screen.getByRole("button", { name: libelle });

export const sansBouton = (libelle: string) =>
  screen.queryByRole("button", { name: libelle }) === null;

export async function allerAuResultat(user: User) {
  await repondreJusquAuResultat(user);
  await screen.findByRole("heading", { level: 1, name: "Votre commande" });
}

export async function validerLeComplement(user: User) {
  await allerAuResultat(user);
  await user.click(bouton("Compléter la commande"));
  await user.type(screen.getByRole("spinbutton", QUANTITE), "2");
  await user.click(bouton("Terminer"));
}

export async function allerAuCerfa(user: User) {
  await validerLeComplement(user);
  await screen.findByRole("button", { name: "Imprimer le bon de commande" });
}

export async function repondreJusquAuResultat(user: User) {
  await question(BOISSON);
  await user.click(radio("Un thé"));
  await question(ACCOMPAGNEMENTS);
  await user.click(caseACocher("Du lait"));
  await user.click(bouton("Voir le résultat"));
}

export function qui(result: () => Promise<FirstResult>): Model {
  return {
    ...modeleDeTest,
    result: { ...modeleDeTest.result, content: result },
  };
}

export function detailsDuStepper() {
  return document.querySelector(".fr-stepper__details")?.textContent;
}
