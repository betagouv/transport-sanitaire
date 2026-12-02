import { Module } from "../../../shared/module.vo.ts";

export class CerfaModule extends Module {
  readonly title = "Le cerfa du métier";
  readonly description =
    "Calcule le DTO d'un cerfa : ce que vaut chacune de ses entrées. Un mapping " +
    "dit comment calculer chaque valeur, en lisant les réponses validées, les " +
    "faits et les cibles figés au verrou.";
  readonly components = [];
}

export type { CerfaDto, CerfaMapping } from "./cerfa.types.ts";
export { CerfaDtoService } from "./cerfa-dto.service.ts";
