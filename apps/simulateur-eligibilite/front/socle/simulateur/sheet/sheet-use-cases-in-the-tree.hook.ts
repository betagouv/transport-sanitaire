// Les cas d'usage de la feuille, posés dans l'arbre React. `App` les reçoit du
// conteneur ; les hooks (`*.hook.ts`) les lisent. Sans cas d'usage donnés, la
// feuille ne se télécharge pas : son PDF échoue.

import { createContext, useContext } from "react";
import type { SheetUseCases } from "./container";

/** Absents : la feuille ne se télécharge pas. */
type NotGiven = null;

const SheetUseCasesContext = createContext<SheetUseCases | NotGiven>(null);

export const SheetUseCasesProvider = SheetUseCasesContext.Provider;

export function useSheetUseCases(): SheetUseCases | NotGiven {
  return useContext(SheetUseCasesContext);
}
