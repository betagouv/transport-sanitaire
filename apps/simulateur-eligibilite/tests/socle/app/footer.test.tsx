import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../../../front/socle/app/App";
import { Footer } from "../../../front/socle/app/Footer";
import { snapshotReferentiel } from "../../../shared/snapshot-referentiel.adapter";
import { modeleDeTest, seulModele } from "../modele-de-test";
import { seRattacher } from "../se-rattacher";

const racine = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const versionDeLApp = JSON.parse(
  readFileSync(join(racine, "package.json"), "utf8"),
).version;

describe("pied de page", () => {
  it("affiche la version telle que `package.json` la déclare", () => {
    render(<Footer />);
    expect(screen.getByRole("link")).toHaveTextContent(versionDeLApp);
  });

  it("renvoie à la release GitHub de cette version, dans une autre fenêtre", () => {
    render(<Footer />);
    const lien = screen.getByRole("link");
    expect(lien).toHaveAttribute(
      "href",
      "https://github.com/betagouv/transport-sanitaire/releases/tag/" +
        `simulateur-eligibilite%40${versionDeLApp}`,
    );
    expect(lien).toHaveAttribute("target", "_blank");
    expect(lien).toHaveAccessibleDescription(/nouvelle fenêtre/);
  });

  it("affiche un sha de commit, jamais une valeur vide", () => {
    render(<Footer />);
    expect(screen.getByRole("contentinfo")).toHaveTextContent(
      /commit (?:[0-9a-f]{7}|inconnu)$/,
    );
  });

  it("accompagne le simulateur, pas l'écran de rattachement", async () => {
    const user = userEvent.setup();
    render(
      <App
        models={seulModele(modeleDeTest)}
        referentiel={snapshotReferentiel}
      />,
    );

    expect(screen.queryByRole("contentinfo")).toBeNull();

    await seRattacher(user);
    expect(screen.getByRole("contentinfo")).toHaveTextContent(/^Version /);
  });
});
