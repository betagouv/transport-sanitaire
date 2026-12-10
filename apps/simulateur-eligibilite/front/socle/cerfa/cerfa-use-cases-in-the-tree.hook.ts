import { createContext, useContext } from "react";
import type { CerfaUseCases } from "./container";

type NotGiven = null;

const CerfaUseCasesContext = createContext<CerfaUseCases | NotGiven>(null);

export const CerfaUseCasesProvider = CerfaUseCasesContext.Provider;

export function useCerfaUseCases(): CerfaUseCases | NotGiven {
  return useContext(CerfaUseCasesContext);
}
