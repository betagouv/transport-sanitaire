import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export class Csv {
  static readUtf16Tsv(path: string): string[][] {
    const text = Csv.#stripBom(readFileSync(path).toString("utf16le"));
    const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
    return lines.slice(1).map((l) => l.split("\t").map((c) => c.trim()));
  }

  static write(path: string, rows: Record<string, string | number>[]): void {
    mkdirSync(dirname(path), { recursive: true });
    if (rows.length === 0) {
      writeFileSync(path, "");
      return;
    }
    writeFileSync(path, Csv.#serialize(Object.keys(rows[0]!), rows));
  }

  static read(path: string): Record<string, string>[] {
    const text = readFileSync(path, "utf8").replace(/\n$/, "");
    if (text.length === 0) return [];
    const [header, ...body] = new CsvParser(text).execute();
    return header ? body.map((fields) => Csv.#toObject(header, fields)) : [];
  }

  static #serialize(
    columns: string[],
    rows: Record<string, string | number>[],
  ): string {
    const header = columns.map(Csv.#encode).join(",");
    const body = rows.map((row) =>
      columns.map((c) => Csv.#encode(String(row[c] ?? ""))).join(","),
    );
    return `${[header, ...body].join("\n")}\n`;
  }

  static #toObject(header: string[], fields: string[]): Record<string, string> {
    const obj: Record<string, string> = {};
    header.forEach((col, i) => {
      obj[col] = fields[i] ?? "";
    });
    return obj;
  }

  static #encode(value: string): string {
    return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }

  static #stripBom(text: string): string {
    return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  }
}

class CsvParser {
  readonly #text: string;
  readonly #records: string[][] = [];
  #record: string[] = [];
  #field = "";
  #inQuotes = false;
  #i = 0;

  constructor(text: string) {
    this.#text = text;
  }

  execute(): string[][] {
    while (this.#i < this.#text.length) this.#step();
    this.#endField();
    this.#records.push(this.#record);
    return this.#records;
  }

  #step(): void {
    const ch = this.#text[this.#i++]!;
    if (this.#inQuotes) this.#stepInQuotes(ch);
    else this.#stepOutQuotes(ch);
  }

  #stepInQuotes(ch: string): void {
    if (ch !== '"') this.#field += ch;
    else if (this.#text[this.#i] === '"') {
      this.#i++;
      this.#field += '"';
    } else this.#inQuotes = false;
  }

  #stepOutQuotes(ch: string): void {
    if (ch === '"') this.#inQuotes = true;
    else if (ch === ",") this.#endField();
    else if (ch === "\n" || ch === "\r") this.#endLine(ch);
    else this.#field += ch;
  }

  #endLine(ch: string): void {
    if (ch === "\r" && this.#text[this.#i] === "\n") this.#i++;
    this.#endField();
    this.#records.push(this.#record);
    this.#record = [];
  }

  #endField(): void {
    this.#record.push(this.#field);
    this.#field = "";
  }
}
