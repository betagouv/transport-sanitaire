export type PossibleAnswerHelp = {
  readonly label: string;
  readonly items: readonly string[];
};

export type NotOffered = undefined;

export type OfferedPossibleAnswer = {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
  readonly blocks?: string;
  readonly offersRestart?: true;
  readonly help?: PossibleAnswerHelp;
  readonly revealedBy?: string;
};
