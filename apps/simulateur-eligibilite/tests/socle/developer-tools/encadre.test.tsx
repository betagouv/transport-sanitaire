import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../../front/socle/app";
import {
  DeveloperTools,
  ToolButton,
} from "../../../front/socle/developer-tools/DeveloperTools";
import { UnlockService } from "../../../front/socle/developer-tools/unlock.service";
import { Simulateur } from "../../../front/socle/simulateur";
import { snapshotReferentiel } from "../../../shared/snapshot-referentiel.adapter";
import { modeleDeTest, seulModele } from "../modele-de-test";
import { seRattacher } from "../se-rattacher";

const ENCADRE = { name: "Developer tools" } as const;
const ECRAN_SEEDS = { name: "Seeds" } as const;

describe("encadré des developer tools, début du parcours", () => {
  it("y range l'accès à l'écran des seeds, hors du parcours", () => {
    render(
      <Simulateur
        model={modeleDeTest}
        onNewSimulation={() => {}}
        developerToolsPanel={
          <DeveloperTools>
            <ToolButton onClick={() => {}}>Seeds</ToolButton>
          </DeveloperTools>
        }
      />,
    );

    const encadre = screen.getByRole("region", ENCADRE);
    expect(
      within(encadre).getByRole("button", ECRAN_SEEDS),
    ).toBeInTheDocument();
    expect(encadre).not.toContainElement(
      screen.getByRole("heading", { name: /étape \d+ sur \d+$/i }),
    );
  });

  it("se distingue du parcours par une bordure tiretée", () => {
    render(
      <DeveloperTools>
        <ToolButton onClick={() => {}}>Seeds</ToolButton>
      </DeveloperTools>,
    );

    expect(screen.getByRole("region", ENCADRE)).toHaveStyle({
      borderStyle: "dashed",
    });
  });

  it("n'apparaît pas quand l'accès n'est pas fourni", () => {
    render(<Simulateur model={modeleDeTest} onNewSimulation={() => {}} />);
    expect(screen.queryByRole("region", ENCADRE)).toBeNull();
  });
});

describe("App câble les developer tools", () => {
  it("les propose au début du parcours en local, quel que soit le service", async () => {
    const user = userEvent.setup();
    render(
      <App
        models={seulModele(modeleDeTest)}
        referentiel={snapshotReferentiel}
      />,
    );

    await seRattacher(user);

    const encadre = await screen.findByRole("region", ENCADRE);
    expect(
      within(encadre).getByRole("button", ECRAN_SEEDS),
    ).toBeInTheDocument();
    expect(
      within(encadre).getByRole("button", { name: "Rejouer un cas" }),
    ).toBeInTheDocument();
  });

  it("ne les propose jamais sur un build de production", async () => {
    const user = userEvent.setup();
    render(
      <App
        models={seulModele(modeleDeTest)}
        referentiel={snapshotReferentiel}
        developerTools={UnlockService.developerToolsUnlocked({ DEV: false })}
      />,
    );

    await seRattacher(user);

    expect(
      await screen.findByRole("group", {
        name: /^quelle boisson souhaitez-vous/i,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("region", ENCADRE)).toBeNull();
  });
});
