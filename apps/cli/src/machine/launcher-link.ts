import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function linkPath(): string {
  return path.join(os.homedir(), ".local/bin/tsp");
}

export function isLinked(): boolean {
  return fs.existsSync(linkPath());
}

export function isOnPath(): boolean {
  const dirs = (process.env.PATH ?? "").split(path.delimiter);
  return dirs.includes(path.dirname(linkPath()));
}

export function linkLauncher(root: string): string | EmplacementOccupe {
  const link = linkPath();
  const existing = fs.lstatSync(link, { throwIfNoEntry: false });
  if (existing && !existing.isSymbolicLink()) return undefined;
  if (existing && isLinked()) return fs.realpathSync(link);
  if (existing) fs.unlinkSync(link);
  fs.mkdirSync(path.dirname(link), { recursive: true });
  const launcher = path.join(root, LAUNCHER);
  fs.symlinkSync(launcher, link);
  return launcher;
}

const LAUNCHER = "apps/cli/bin/tsp";

type EmplacementOccupe = undefined;
