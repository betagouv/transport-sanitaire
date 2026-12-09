import { type ReactNode, useId } from "react";
import "./panel.css";

type Props = {
  variant: "grey" | "green" | "blue" | "white" | "framed" | "outlined";
  divided?: boolean;
  children: ReactNode;
} & (
  | {
      title: string;
      titleLevel?: 2 | 3;
    }
  | { label: string }
);

export function Panel({ variant, divided, children, ...named }: Props) {
  const id = useId();
  const classes = ["socle-panel", `socle-panel--${variant}`];
  if (divided) classes.push("socle-panel--divided");
  const body = <div className="socle-panel__body">{children}</div>;
  if ("label" in named) {
    return (
      <aside aria-label={named.label} className={classes.join(" ")}>
        {body}
      </aside>
    );
  }
  const Title = named.titleLevel === 3 ? "h3" : "h2";
  return (
    <section aria-labelledby={id} className={classes.join(" ")}>
      <Title className="socle-panel__title" id={id}>
        {named.title}
      </Title>
      {body}
    </section>
  );
}
