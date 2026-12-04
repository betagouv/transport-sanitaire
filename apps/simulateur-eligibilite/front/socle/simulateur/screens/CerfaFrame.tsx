// Le cadre du second résultat : le stepper, ce que la page range dessous, puis
// la trace de debug. Le stepper titre la page du titre du document : c'est son
// `h1`. Le second résultat est la dernière partie, que rien ne suit. Il ne dit
// « Préparation terminée. » qu'avec un document prêt.

import type { ComponentType, ReactNode, Ref } from "react";
import { type DebugTraceProps, Stepper } from "../../questionnaire";

export function CerfaFrame({
  title,
  part,
  trace,
  DebugTrace,
  titleRef,
  prepared,
  children,
}: {
  titleRef: Ref<HTMLHeadingElement>;
  prepared: boolean;
  title: string;
  part: number;
  trace: DebugTraceProps;
  DebugTrace?: ComponentType<DebugTraceProps>;
  children: ReactNode;
}) {
  return (
    <>
      <div className="fr-no-print">
        <Stepper
          title={title}
          level={1}
          part={part}
          total={part}
          titleRef={titleRef}
          details={
            prepared && (
              <span className="fr-text--bold">Préparation terminée.</span>
            )
          }
        />
      </div>
      {children}
      {DebugTrace && (
        <div className="fr-no-print">
          <DebugTrace {...trace} />
        </div>
      )}
    </>
  );
}
