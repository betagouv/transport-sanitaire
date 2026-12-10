import { startReactDsfr } from "@codegouvfr/react-dsfr/spa";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createContainer } from "./container";
import "./socle/app/dsfr-overrides.css";
import { App, ApplyThemeService, HostThemeService, type Models } from "./socle";

startReactDsfr({ defaultColorScheme: "light" });
HostThemeService.follow((theme) => ApplyThemeService.apply(theme));

const container = createContainer();

const models: Models = [
  {
    label: "Modèle de l’éditeur",
    load: () => import("./models/eligibilite").then((module) => module.model),
  },
  {
    label: "Modèle de démonstration",
    load: () => import("./models/fake").then((module) => module.model),
  },
];

const racine = document.getElementById("root");
if (!racine) throw new Error("Élément #root absent de index.html.");

createRoot(racine).render(
  <StrictMode>
    <App
      models={models}
      referentiel={container.referentiel}
      analytics={container.analytics}
      cerfa={container.cerfa}
      sheet={container.sheet}
    />
  </StrictMode>,
);
