import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RattachementForm } from "../../../front/socle/rattachement/RattachementForm";
import { StructuresService } from "../../../front/socle/rattachement/structures.service";
import type { Referentiel, Service } from "../../../shared/referentiel.port";

const FOURRE_TOUT_DE_GRIST: Referentiel = {
  async listerEtablissements() {
    return [
      { id: "11", libelle: "Libéral / CNAM / CPAM / Autre" },
      { id: "20", libelle: "CHU Grenoble Alpes" },
    ];
  },
  async listerServices(etabId) {
    if (etabId !== "11") return [];
    return [
      { id: "3", libelle: "CNAM" },
      { id: "5", libelle: "Recette avis" },
      { id: "1", libelle: "Autre" },
      { id: "6", libelle: "Transport Sanitaire" },
      { id: "12", libelle: " assurance  maladie " },
      { id: "4", libelle: "CPAM" },
      { id: "2", libelle: "Libéral" },
    ];
  },
};

const premiereListe = () =>
  screen.getByRole("combobox", { name: "Établissement" });

async function optionsSousLeTrait() {
  const select = premiereListe();
  await within(select).findByRole("option", { name: "Libéral" });
  const libelles = within(select)
    .getAllByRole("option")
    .map((o) => o.textContent);
  return libelles.slice(libelles.indexOf("──────────") + 1);
}

describe("l'établissement fourre-tout", () => {
  it("se reconnaît à son Id2, ou à son libellé si l'Id2 change", () => {
    const connu = StructuresService.estEtablissementFourreTout;
    expect(connu({ id: "11", libelle: "Peu importe" })).toBe(true);
    expect(
      connu({
        id: "un-autre-id",
        libelle: " libéral / CNAM / CPAM / autre ",
      }),
    ).toBe(true);
    expect(connu({ id: "un-autre-id", libelle: "CHU Grenoble Alpes" })).toBe(
      false,
    );
  });
});

describe("les structures sous le trait", () => {
  it("sont toujours « Libéral », « Assurance Maladie », « Autre », dans cet ordre", async () => {
    render(
      <RattachementForm
        referentiel={FOURRE_TOUT_DE_GRIST}
        onValide={vi.fn()}
      />,
    );

    expect(await optionsSousLeTrait()).toEqual([
      "Autre établissement",
      "Libéral",
      "Assurance Maladie",
      "Autre",
    ]);
  });

  it("gardent l'id Grist de leur service", async () => {
    const onValide = vi.fn();
    render(
      <RattachementForm
        referentiel={FOURRE_TOUT_DE_GRIST}
        onValide={onValide}
      />,
    );

    await optionsSousLeTrait();
    await userEvent.selectOptions(premiereListe(), "Assurance Maladie");

    expect(onValide).toHaveBeenCalledWith(
      {
        etabId: "11",
        serviceId: "12",
      },
      "Assurance Maladie",
    );
  });

  it("vident les services de l'établissement précédent pendant l'appel", async () => {
    let liberer: (services: Service[]) => void = () => {};
    const referentiel: Referentiel = {
      async listerEtablissements() {
        return [
          { id: "20", libelle: "CHU Grenoble Alpes" },
          { id: "21", libelle: "Clinique Belledonne" },
        ];
      },
      async listerServices(etabId) {
        if (etabId === "21")
          return new Promise((tenir) => {
            liberer = tenir;
          });
        return [{ id: "1", libelle: "CNAM" }];
      },
    };
    const user = userEvent.setup();
    render(<RattachementForm referentiel={referentiel} onValide={vi.fn()} />);

    await screen.findByRole("option", { name: "CHU Grenoble Alpes" });
    await user.selectOptions(premiereListe(), "e:20");
    const services = screen.getByRole("combobox", {
      name: "Nom du service et du site",
    });
    await within(services).findByRole("option", { name: "CNAM" });

    await user.selectOptions(premiereListe(), "e:21");

    expect(within(services).queryByRole("option", { name: "CNAM" })).toBeNull();
    liberer([{ id: "1", libelle: "Cardiologie" }]);
    expect(
      await within(services).findByRole("option", { name: "Cardiologie" }),
    ).toBeInTheDocument();
  });

  it("ne montrent pas une structure absente du référentiel", async () => {
    const referentiel: Referentiel = {
      ...FOURRE_TOUT_DE_GRIST,
      async listerServices() {
        return [
          { id: "3", libelle: "CNAM" },
          { id: "1", libelle: "Autre" },
          { id: "2", libelle: "Libéral" },
        ];
      },
    };
    render(<RattachementForm referentiel={referentiel} onValide={vi.fn()} />);

    expect(await optionsSousLeTrait()).toEqual([
      "Autre établissement",
      "Libéral",
      "Autre",
    ]);
  });
});
