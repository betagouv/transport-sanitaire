import { type ReactNode, useEffect, useRef } from "react";

export type PdfSignals = {
  readonly onPrint?: () => void;
  readonly onDownload?: () => void;
  readonly onPrintLaunched?: () => void;
  readonly onDownloadLaunched?: () => void;
  readonly onDownloaded?: () => void;
};

type Props = {
  className: string;
  icon?: ReactNode;
  waiting: boolean;
  saysPreparing?: boolean;
  onClick: () => void;
  children: string;
};

export function PdfActionButton({
  className,
  icon,
  waiting,
  saysPreparing = false,
  onClick,
  children,
}: Props) {
  return (
    <button
      type="button"
      className={className}
      onClick={onClick}
      disabled={waiting}
    >
      {icon}
      {waiting && saysPreparing ? PREPARING : children}
    </button>
  );
}

const PREPARING = "Préparation du PDF";

export function useShown() {
  const shown = useRef(false);
  useEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
    };
  }, []);
  return shown;
}
