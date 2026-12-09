import fs from "node:fs";
import path from "node:path";
import { listApps } from "../apps/apps.ts";

export type LocalFile = { file: string; template: string };

export const TOOLS_FILE = "apps/cli/tools.json";

export function missingLocalFiles(root: string): LocalFile[] {
  const envFiles = listApps(root).map((app) => {
    const file = path.join(app.dir, ".env");
    return { file, template: `${file}.example` };
  });
  const tools = { file: TOOLS_FILE, template: "apps/cli/tools.example.json" };
  return [...envFiles, tools]
    .filter((each) => fs.existsSync(path.join(root, each.template)))
    .filter((each) => !fs.existsSync(path.join(root, each.file)));
}
