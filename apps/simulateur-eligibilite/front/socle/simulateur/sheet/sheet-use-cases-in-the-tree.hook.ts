import { createContext, useContext } from "react";
import type { SheetUseCases } from "./container";

type NotGiven = null;

const SheetUseCasesContext = createContext<SheetUseCases | NotGiven>(null);

export const SheetUseCasesProvider = SheetUseCasesContext.Provider;

export function useSheetUseCases(): SheetUseCases | NotGiven {
  return useContext(SheetUseCasesContext);
}
