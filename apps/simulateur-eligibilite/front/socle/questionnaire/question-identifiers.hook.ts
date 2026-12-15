import { createContext, useContext } from "react";

const QuestionIdentifiersContext = createContext(false);

export const QuestionIdentifiersProvider = QuestionIdentifiersContext.Provider;

export function useQuestionIdentifiers(): boolean {
  return useContext(QuestionIdentifiersContext);
}
