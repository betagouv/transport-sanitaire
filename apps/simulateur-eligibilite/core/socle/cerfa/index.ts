import { Module } from "../../../shared/module.vo.ts";

export class CerfaModule extends Module {
  readonly title = "Cerfa du métier";
  readonly description =
    "Calcule les valeurs d'un cerfa. Un mapping dit comment obtenir chaque " +
    "valeur. Il lit les réponses validées, les faits et les cibles, tels que " +
    "le verrou les a figés.";
  readonly components = [];
}

export type { CerfaDto, CerfaMapping } from "./cerfa.types.ts";
export { CerfaDtoService } from "./cerfa-dto.service.ts";
