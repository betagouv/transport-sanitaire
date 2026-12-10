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
