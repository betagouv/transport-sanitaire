import type { ReactNode, Ref } from "react";

type Props = {
  part: number;
  total: number;
  title?: string;
  level?: 1 | 2;
  details?: ReactNode;
  titleRef?: Ref<HTMLHeadingElement>;
};

export function Stepper({
  part,
  total,
  title,
  level = 2,
  details,
  titleRef,
}: Props) {
  const Title = level === 1 ? "h1" : "h2";
  const focusable = titleRef ? { ref: titleRef, tabIndex: -1 } : {};
  return (
    <div className="fr-stepper" style={{ marginBottom: "2rem" }}>
      <Title className="fr-stepper__title" {...focusable}>
        {title && `${title} `}
        <span className="fr-stepper__state">
          Étape {part} sur {total}
        </span>
      </Title>
      <div
        className="fr-stepper__steps"
        data-fr-current-step={part}
        data-fr-steps={total}
      />
      {details && <p className="fr-stepper__details">{details}</p>}
      <p className="fr-sr-only" aria-live="polite">
        Étape {part} sur {total}
      </p>
    </div>
  );
}

export function NextStep({ label }: { label: string }) {
  return (
    <>
      <span className="fr-text--bold">Étape suivante :</span> {label}
    </>
  );
}
