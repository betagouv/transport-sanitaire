import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  type PDFObject,
  type PDFPage,
  PDFRawStream,
} from "pdf-lib";

export async function drawnOn(
  pdf: Uint8Array,
): Promise<{ fields: number; texts: string[] }> {
  const document = await parsed(pdf);
  const texts = document.context
    .enumerateIndirectObjects()
    .flatMap(([, object]) =>
      object instanceof PDFRawStream ? textsOf(object) : [],
    );
  return { fields: document.getForm().getFields().length, texts };
}

export async function textsOn(
  pdf: Uint8Array,
  number: number,
): Promise<string[]> {
  const page = (await parsed(pdf)).getPage(number - 1);
  const objects = page.node
    .Resources()
    ?.lookupMaybe(PDFName.of("XObject"), PDFDict);
  const drawn = (objects?.values() ?? []).map((ref) =>
    page.doc.context.lookup(ref),
  );
  return [...contentsOf(page), ...drawn].flatMap((stream) =>
    stream instanceof PDFRawStream ? textsOf(stream) : [],
  );
}

export async function markedStates(
  template: Uint8Array,
  pdf: Uint8Array,
  field: string,
  page?: number,
): Promise<string[]> {
  const boxes = (await parsed(template))
    .getForm()
    .getField(field)
    .acroField.getWidgets()
    .flatMap((widget) => {
      const normal = widget.getAppearances()?.normal;
      if (!(normal instanceof PDFDict)) return [];
      const { x, y } = widget.getRectangle();
      return normal
        .keys()
        .filter((state) => state !== PDFName.of("Off"))
        .map((state) => ({
          state: state.asString().slice(1),
          drawn: `${normal.get(state)} à ${x},${y}`,
        }));
    });
  const drawn = (await parsed(pdf))
    .getPages()
    .filter((_, rank) => page === undefined || rank === page - 1)
    .flatMap(drawnObjects)
    .map(({ object, at }) => `${object} à ${at}`);
  const states = boxes.filter((box) => drawn.includes(box.drawn));
  return [...new Set(states.map(({ state }) => state))];
}

export async function textsIn(
  template: Uint8Array,
  pdf: Uint8Array,
  field: string,
): Promise<string[]> {
  const places = (await parsed(template))
    .getForm()
    .getField(field)
    .acroField.getWidgets()
    .map((widget) => {
      const { x, y } = widget.getRectangle();
      return `${x},${y}`;
    });
  const document = await parsed(pdf);
  return document
    .getPages()
    .flatMap(drawnObjects)
    .filter(({ at }) => places.includes(at))
    .flatMap(({ object }) => {
      const stream = object && document.context.lookup(object);
      return stream instanceof PDFRawStream ? textsOf(stream) : [];
    });
}

const PARSED = new WeakMap<Uint8Array, Promise<PDFDocument>>();

function parsed(pdf: Uint8Array): Promise<PDFDocument> {
  const known = PARSED.get(pdf) ?? PDFDocument.load(pdf);
  PARSED.set(pdf, known);
  return known;
}

function textsOf(stream: PDFRawStream): string[] {
  const content = new TextDecoder("latin1").decode(
    decodePDFRawStream(stream).decode(),
  );
  return [...content.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map(([, hex = ""]) =>
    new TextDecoder("latin1").decode(
      Uint8Array.from(hex.match(/../g) ?? [], (byte) => parseInt(byte, 16)),
    ),
  );
}

function drawnObjects(page: PDFPage): { object?: PDFObject; at: string }[] {
  const objects = page.node
    .Resources()
    ?.lookupMaybe(PDFName.of("XObject"), PDFDict);
  return contentsOf(page).flatMap((stream) => {
    const content = new TextDecoder("latin1").decode(
      decodePDFRawStream(stream).decode(),
    );
    return [
      ...content.matchAll(/1 0 0 1 ([\d.-]+) ([\d.-]+) cm[^/Q]*\/(\S+) Do/g),
    ].map(([, x, y, name = ""]) => ({
      object: objects?.get(PDFName.of(name)),
      at: `${Number(x)},${Number(y)}`,
    }));
  });
}

function contentsOf(page: PDFPage): PDFRawStream[] {
  const contents = page.node.Contents();
  const refs = contents instanceof PDFArray ? contents.asArray() : [contents];
  return refs.flatMap((ref) => {
    const stream = ref && page.doc.context.lookup(ref);
    return stream instanceof PDFRawStream ? [stream] : [];
  });
}
