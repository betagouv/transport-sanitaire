import { screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";
import { SEEDS } from "../../../../core/models/eligibilite/seeds-catalogue";
import type { AnalyticsUseCases } from "../../../../front/socle/analytics";
import type { Model } from "../../../../front/socle/model.types";
import type { casDUsageDuCerfa } from "../../../socle/cerfa/generer-le-cerfa";
import { ouvrirLeSimulateur } from "../../../socle/simulateur/questionnaire";
import type { ecouterLesTelechargements } from "../../../socle/simulateur/telechargements";
import { completerP3 } from "../completer-p3";
import { MODELE_AUX_GABARITS_DU_DISQUE } from "../modele-aux-gabarits-du-disque";

export const PATIENT = "Identité du patient transporté";
export const ENFANT = "Identité de l’enfant transporté";
export const AIDE = "Le nom de naissance et le prénom sont obligatoires.";
export const NAISSANCE = "Nom de naissance de la personne transportée";
export const PRENOM = "Prénom de la personne transportée";
export const USAGE = "Nom d’usage de la personne transportée (facultatif)";
export const MEDICAL = "Éléments d’ordre médical";
export const SUIVANT = { name: "Suivant" };
export const PRECEDENT = { name: "Précédent" };
const TELECHARGER = { name: "Télécharger" };
export const ERREUR_NAISSANCE =
  "Renseignez le nom de naissance de la personne transportée.";
export const ERREUR_PRENOM = "Renseignez le prénom de la personne transportée.";

export const PMT = ["issue-pmt", "Compléter la prescription"] as const;
export const DAP = [
  "issue-dap-sans-urgence",
  "Compléter la demande d’accord préalable",
] as const;
export const S3141 = ["issue-s3141", "Compléter la prescription"] as const;

export type User = Awaited<ReturnType<typeof ouvrirLeSimulateur>>;
export type Ecoute = ReturnType<typeof ecouterLesTelechargements>;

export type OuvrirOptions = {
  seeds?: readonly (typeof SEEDS)[number][];
  model?: Model;
  cerfa?: ReturnType<typeof casDUsageDuCerfa>;
  analytics?: AnalyticsUseCases;
  arrive?: () => boolean;
};

export async function ouvrirSurLIdentite(
  id: string,
  completer: string,
  options: OuvrirOptions = {},
) {
  const seed = (options.seeds ?? SEEDS).find(
    (candidate) => candidate.id === id,
  );
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  const user = await ouvrirLeSimulateur({
    modele: options.model ?? MODELE_AUX_GABARITS_DU_DISQUE,
    seeds: options.seeds ?? [seed],
    cerfa: options.cerfa,
    analytics: options.analytics,
  });
  await ouvrirEncoreLIdentite(user, seed.id, completer, {
    seeds: options.seeds,
    arrive: options.arrive,
  });
  return user;
}

export async function ouvrirEncoreLIdentite(
  user: User,
  id: string,
  completer: string,
  {
    seeds = SEEDS,
    arrive = () => screen.queryByRole("group", { name: /^Identité/ }) !== null,
  }: {
    seeds?: readonly (typeof SEEDS)[number][];
    arrive?: () => boolean;
  } = {},
) {
  const seed = seeds.find((candidate) => candidate.id === id);
  if (!seed) throw new Error(`Seed inconnue : ${id}`);
  await user.click(await screen.findByRole("button", { name: /^Seeds$/ }));
  await user.click(
    await screen.findByRole("button", { name: `Ouvrir : ${seed.label}` }),
  );
  const bouton = await screen.findByRole("button", { name: completer });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await user.click(bouton);
  await completerP3(user, arrive);
}

export function blocIdentite(nom: string): HTMLElement {
  return screen.getByRole("group", { name: nom });
}

export function champ(nom: string): HTMLElement {
  return screen.getByRole("textbox", { name: nom });
}

export function erreurAffichee(message: string): HTMLElement {
  return screen.getByText(message, { selector: ".fr-error-text" });
}

export function queryErreur(message: string): HTMLElement | null {
  return screen.queryByText(message, { selector: ".fr-error-text" });
}

export async function remplirIdentite(
  user: User,
  {
    naissance = "Le Goff",
    prenom = "Anne-Claire",
    usage,
  }: { naissance?: string; prenom?: string; usage?: string } = {},
) {
  await user.type(champ(NAISSANCE), naissance);
  await user.type(champ(PRENOM), prenom);
  if (usage !== undefined) await user.type(champ(USAGE), usage);
}

export async function telecharger(user: User, rang: number, ecoute: Ecoute) {
  const bouton = await screen.findByRole("button", TELECHARGER);
  await waitFor(() => expect(bouton).toBeEnabled());
  await user.click(bouton);
  await waitFor(() => expect(ecoute.telechargements).toHaveLength(rang));
  const dernier = ecoute.telechargements[rang - 1];
  if (!dernier) throw new Error("Aucun téléchargement.");
  return { nom: dernier.nom, pdf: await dernier.contenu() };
}

export function dansLOrdre(elements: readonly Element[]): boolean {
  return elements.every((element, index) => {
    const avant = elements[index - 1];
    if (!avant) return true;
    const position = avant.compareDocumentPosition(element);
    return (position & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
}
