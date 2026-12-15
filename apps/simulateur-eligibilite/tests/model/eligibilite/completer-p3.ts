import { screen, waitFor } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";

type User = ReturnType<typeof userEvent.setup>;

export async function completerP3(
  user: User,
  arrive = () => screen.queryByText(TEXTE_DE_R3) !== null,
) {
  for (let geste = 0; geste < 60; geste++) {
    if (arrive()) return;
    const manque = premierChampVide();
    if (manque) await manque(user);
    else await valider(user);
  }
  throw new Error("P3 ne mène pas à R3.");
}

const TEXTE_DE_R3 = /^Le document est prêt à être imprimé\./;

type Geste = (user: User) => Promise<void>;

type PageRemplie = undefined;

function premierChampVide(): Geste | PageRemplie {
  return (
    nombreVide() ?? listeVide() ?? texteVide() ?? choixVide() ?? casesVides()
  );
}

function nombreVide(): Geste | PageRemplie {
  const champ = screen
    .queryAllByRole("spinbutton")
    .find((element) => (element as HTMLInputElement).value === "");
  return champ && ((user) => user.type(champ, "1"));
}

function listeVide(): Geste | PageRemplie {
  const liste = screen
    .queryAllByRole("combobox")
    .find((element) => (element as HTMLSelectElement).value === "");
  if (!liste) return undefined;
  const options = [...(liste as HTMLSelectElement).options];
  const choisie =
    options.find((option) => option.text.startsWith("Domicile")) ??
    options.find((option) => option.value !== "");
  return choisie && ((user) => user.selectOptions(liste, choisie));
}

function texteVide(): Geste | PageRemplie {
  const champ = screen
    .queryAllByRole("textbox")
    .find(
      (element) =>
        (element as HTMLInputElement).value === "" &&
        !nomDe(element).includes("facultatif") &&
        !nomDe(element).startsWith("Éléments d’ordre médical"),
    );
  return champ && ((user) => user.type(champ, saisiePour(nomDe(champ))));
}

function saisiePour(nom: string): string {
  if (nom.startsWith("Numéro et voie")) return voie();
  if (nom.startsWith("Code postal")) return "75001";
  if (nom.startsWith("Commune")) return "Paris";
  return "Précision";
}

function choixVide(): Geste | PageRemplie {
  const groupe = groupesDe("radio").find((radios) =>
    radios.every((radio) => !radio.checked),
  );
  const choisi =
    groupe?.find((radio) => nomDe(radio) === "Non") ??
    groupe?.find((radio) => !radio.disabled);
  return choisi && ((user) => user.click(choisi));
}

function casesVides(): Geste | PageRemplie {
  const aucune = groupesDe("checkbox")
    .filter((cases) => cases.every((boite) => !boite.checked))
    .flatMap((cases) =>
      cases.filter((boite) => /^(Non, a|A)ucun/.test(nomDe(boite))),
    )
    .at(0);
  return aucune && ((user) => user.click(aucune));
}

async function valider(user: User) {
  if (!boutonDeSuite()) return await waitFor(pageSuivante);
  const suite = await waitFor(suiteActive);
  if (suite) await user.click(suite);
}

type PageQuittee = undefined;

function suiteActive(): HTMLButtonElement | PageQuittee {
  const suite = boutonDeSuite();
  if (suite?.disabled) {
    throw new Error(`La page de P3 ne se valide pas. ${texteDeLaPage()}`);
  }
  return suite;
}

type PageQuiAvanceSeule = undefined;

function boutonDeSuite(): HTMLButtonElement | PageQuiAvanceSeule {
  const bouton =
    screen.queryByRole("button", { name: "Terminer" }) ??
    screen.queryByRole("button", { name: "Suivant" });
  return (bouton as HTMLButtonElement | null) ?? undefined;
}

function pageSuivante() {
  if (!boutonDeSuite() && !screen.queryByText(TEXTE_DE_R3)) {
    throw new Error(`La page de P3 n'avance pas. ${texteDeLaPage()}`);
  }
}

function texteDeLaPage(): string {
  return document.querySelector("main")?.textContent?.slice(0, 600) ?? "";
}

function voie(): string {
  const arrivee = screen.queryByText("Q3.3.adresse Adresse du lieu d’arrivée");
  return arrivee ? "2 rue B" : "1 rue A";
}

function groupesDe(role: "radio" | "checkbox"): HTMLInputElement[][] {
  const groupes = new Map<string, HTMLInputElement[]>();
  for (const element of screen.queryAllByRole(role)) {
    const input = element as HTMLInputElement;
    groupes.set(input.name, [...(groupes.get(input.name) ?? []), input]);
  }
  return [...groupes.values()];
}

function nomDe(element: HTMLElement): string {
  const id = element.id;
  const label = id ? document.querySelector(`label[for="${id}"]`) : null;
  return (
    label?.textContent ??
    element.getAttribute("aria-label") ??
    ""
  ).trim();
}
