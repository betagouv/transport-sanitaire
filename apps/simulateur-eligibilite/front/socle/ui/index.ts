import { Module } from "../../../shared/module.vo";

export class UiModule extends Module {
  readonly title = "Composants communs";
  readonly description =
    "Les composants que tout écran compose : les champs d'une question, le " +
    "cadre d'un écran, les encadrés et les cartes des résultats. Aucun ne " +
    "connaît le parcours.";
  readonly components = [
    {
      package: "@codegouvfr/react-dsfr",
      role: "fournit les composants du DSFR",
    },
    { package: "react", role: "affiche les composants" },
  ];
  readonly uses = [];
}

export { AddressField } from "./AddressField";
export { CheckboxField } from "./CheckboxField";
export { ConditionalPanel } from "./ConditionalPanel";
export { Container } from "./Container";
export { DateField } from "./DateField";
export { Disclosure } from "./Disclosure";
export { type IllustratedCard, IllustratedCards } from "./IllustratedCards";
export { LoneCheckbox } from "./LoneCheckbox";
export { NumberedCards } from "./NumberedCards";
export { NumberedSteps } from "./NumberedSteps";
export { NumberField } from "./NumberField";
export { Panel } from "./Panel";
export { RadioField } from "./RadioField";
export { Reminder } from "./Reminder";
export { SecondaryButton } from "./SecondaryButton";
export { SelectField } from "./SelectField";
export { SheetFollowUp } from "./SheetFollowUp";
export { TextAreaField } from "./TextAreaField";
export { TextField } from "./TextField";
