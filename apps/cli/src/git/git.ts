import { captureProgram } from "../core/run-program.ts";

export function git(root: string, args: string[]): string {
  const result = captureProgram("git", args, root);
  if (result.code !== 0) {
    throw new Error(`git ${args.join(" ")} : ${result.stderr}`);
  }
  return result.stdout;
}

export function mainRef(root: string): string {
  const remote = "origin/main";
  const args = ["rev-parse", "--verify", "--quiet", remote];
  return captureProgram("git", args, root).code === 0 ? remote : "main";
}
