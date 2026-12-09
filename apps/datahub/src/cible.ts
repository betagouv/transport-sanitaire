export interface Arguments {
  cible: string;
  reste: string[];
}

export function lireArguments(argv: string[]): Arguments {
  const position = argv.indexOf("--cible");
  if (position === -1) return { cible: "", reste: argv };
  const cible = argv[position + 1]?.trim() ?? "";
  if (!cible || cible.startsWith("--"))
    throw new Error("--cible attend un nom, par exemple --cible partenaire-a.");
  return { cible, reste: argv.toSpliced(position, 2) };
}

export function variableDocUrl(cible: string): string {
  if (!cible) return "GRIST_DOC_URL";
  return `GRIST_DOC_URL_${cible.toUpperCase().replace(/[^A-Z0-9]/g, "_")}`;
}

export function lienDocument(docUrl: string): string {
  const [base, id] = docUrl.replace(/\/+$/, "").split("/api/docs/");
  return id ? `${base}/${id.slice(0, 12)}` : docUrl;
}
