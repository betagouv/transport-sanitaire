import type { ReactNode } from "react";
import type { Answers } from "../../../core/socle/questionnaire-engine";
import type { Simulation } from "../../../core/socle/simulation";

export type Closing = {
  readonly below: ReactNode;
  readonly blocked: boolean;
  readonly frozen?: boolean;
  readonly after?: ReactNode;
  readonly commit: (validated: Simulation) => Simulation;
};

export type NoClosing = undefined;

export type ClosingOf = (draft: Answers) => Closing | NoClosing;
