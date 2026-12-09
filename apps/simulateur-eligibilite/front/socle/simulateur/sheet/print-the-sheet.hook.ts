import { type RefObject, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MeasureOnPaperService } from "./measure-on-paper.service";
import type { NotPrinting, PrintLayout } from "./print-layout.types";

type PaperPrint = {
  layout: PrintLayout | NotPrinting;
  print: () => Promise<void>;
};

export function usePaperPrint(
  sheet: RefObject<HTMLElement | null>,
): PaperPrint {
  const [layout, setLayout] = useState<PrintLayout | NotPrinting>(null);
  const preparing = useRef(false);
  useEffect(() => {
    const before = () => {
      if (preparing.current || !sheet.current) return;
      const measured = new MeasureOnPaperService(sheet.current).now();
      flushSync(() => setLayout(measured));
    };
    const after = () => {
      preparing.current = false;
      setLayout(null);
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [sheet]);
  const print = async () => {
    if (preparing.current || !sheet.current) return;
    preparing.current = true;
    const paper = await new MeasureOnPaperService(sheet.current).whenStable();
    if (!sheet.current?.isConnected) return;
    flushSync(() => setLayout(paper));
    window.print();
  };
  return { layout, print };
}
