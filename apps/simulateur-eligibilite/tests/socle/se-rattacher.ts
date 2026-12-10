import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";

type User = ReturnType<typeof userEvent.setup>;

async function choisir(user: User, label: RegExp, option: string) {
  const select = screen.getByRole("combobox", { name: label });
  await within(select).findByRole("option", { name: option });
  await user.selectOptions(select, option);
}

export async function seRattacher(user: User, structure?: string) {
  if (structure) return choisir(user, /Établissement/, structure);
  await choisir(user, /Établissement/, "CHU Grenoble Alpes");
  await choisir(user, /Nom du service/, "Cardiologie");
}
