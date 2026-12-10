export class PrintAPdfService {
  static print(pdf: Blob): () => void {
    const url = URL.createObjectURL(pdf);
    const frame = document.createElement("iframe");
    frame.title = "Document à imprimer";
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText =
      "visibility: hidden; position: absolute; width: 0; height: 0; border: 0";
    frame.addEventListener("load", () => frame.contentWindow?.print(), {
      once: true,
    });
    frame.src = url;
    document.body.append(frame);
    return () => {
      frame.remove();
      URL.revokeObjectURL(url);
    };
  }
}
