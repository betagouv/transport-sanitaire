import { dirname } from "node:path";
import { sources } from "./inspection-des-sources";

export type ModuleDAdaptateur = {
  readonly dossier: string;
  readonly adaptateur: string;
  readonly paquets: readonly string[];
};
export const MODULES_D_ADAPTATEUR: readonly ModuleDAdaptateur[] = [
  {
    dossier: "front/socle/cerfa/pdf-lib",
    adaptateur: "pdf-lib-cerfa.adapter.ts",
    paquets: ["pdf-lib"],
  },
  {
    dossier: "front/socle/simulateur/sheet/paper-pdf",
    adaptateur: "paper-pdf.adapter.ts",
    paquets: ["modern-screenshot", "pdf-lib"],
  },
];

export const contratDe = (module: ModuleDAdaptateur) =>
  sources(dirname(module.dossier)).filter(
    (f) =>
      dirname(f) === dirname(module.dossier) &&
      /\.(port|types|constants)\.ts$/.test(f),
  );
export const estDansLeModule = (module: ModuleDAdaptateur, fichier: string) =>
  fichier.startsWith(`${module.dossier}/`);
export const pointDEntree = (module: ModuleDAdaptateur) =>
  `${module.dossier}/${module.adaptateur}`;
const moduleDe = (fichier: string) =>
  MODULES_D_ADAPTATEUR.find((module) => estDansLeModule(module, fichier));
export const estUnImportDuPaquetDeSonModule = (
  fichier: string,
  paquet: string | undefined,
) => paquet !== undefined && moduleDe(fichier)?.paquets.includes(paquet);
