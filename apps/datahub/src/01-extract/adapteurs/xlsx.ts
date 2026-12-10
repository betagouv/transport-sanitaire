import * as fs from "node:fs";
import XLSX from "xlsx";

XLSX.set_fs(fs);

export class Xlsx {
  static sheet(path: string): XLSX.WorkSheet {
    const wb = XLSX.readFile(path);
    return wb.Sheets[wb.SheetNames[0]!]!;
  }

  static range(ws: XLSX.WorkSheet): XLSX.Range {
    return XLSX.utils.decode_range(ws["!ref"]!);
  }

  static col(letter: string): number {
    return XLSX.utils.decode_col(letter);
  }

  static str(ws: XLSX.WorkSheet, r: number, c: number): string {
    const cell = ws[XLSX.utils.encode_cell({ r, c })];
    return cell == null ? "" : String(cell.v).trim();
  }

  static num(ws: XLSX.WorkSheet, r: number, c: number): number {
    const cell = ws[XLSX.utils.encode_cell({ r, c })];
    if (cell == null || cell.v === "") return 0;
    return Xlsx.#toNumber(cell.v);
  }

  static #toNumber(v: unknown): number {
    const n = typeof v === "number" ? v : Number(String(v).replace(/\s/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
}
