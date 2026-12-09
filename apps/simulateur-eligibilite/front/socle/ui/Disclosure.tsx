import type { ReactNode } from "react";
import "./disclosure.css";

type Props = {
  summary: string;
  children: ReactNode;
};

export function Disclosure({ summary, children }: Props) {
  return (
    <details className="socle-disclosure" open>
      <summary>{summary}</summary>
      <div className="socle-disclosure__body">{children}</div>
    </details>
  );
}
