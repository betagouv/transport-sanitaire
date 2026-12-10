import type { ReactNode } from "react";
import "./conditional-panel.css";

export function ConditionalPanel({ children }: { children: ReactNode }) {
  return <div className="socle-conditional-panel">{children}</div>;
}
