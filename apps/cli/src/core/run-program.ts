import { spawnSync } from "node:child_process";
import { printError } from "./output.ts";

export type Captured = { code: number; stdout: string; stderr: string };

export function runProgram(
  program: string,
  args: string[],
  cwd: string,
): number {
  const result = spawnSync(program, args, { cwd, stdio: "inherit" });
  if (result.error) {
    printError(`${program} : ${result.error.message}`);
    return 1;
  }
  return result.status ?? INTERRUPTED_BY_CTRL_C_EXIT_CODE;
}

export function captureProgram(
  program: string,
  args: string[],
  cwd: string,
): Captured {
  const result = spawnSync(program, args, { cwd, encoding: "utf8" });
  if (result.error) {
    return { code: 1, stdout: "", stderr: result.error.message };
  }
  return {
    code: result.status ?? INTERRUPTED_BY_CTRL_C_EXIT_CODE,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

const INTERRUPTED_BY_CTRL_C_EXIT_CODE = 130;
