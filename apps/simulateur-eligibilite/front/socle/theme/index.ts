import { Module } from "../../../shared/module.vo";

export class ThemeModule extends Module {
  readonly title = "Thème";
  readonly description =
    "Suit le thème de la page qui embarque l'app, et le pose sur le DSFR.";
  readonly components = [];
  readonly uses = [];
}

export { ApplyThemeService } from "./apply-theme.service";
export { HostThemeService } from "./host-theme.service";
