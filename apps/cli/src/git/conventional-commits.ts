export const COMMIT_TYPES = [
  "feat",
  "fix",
  "docs",
  "refactor",
  "test",
  "chore",
  "build",
  "style",
  "ci",
  "perf",
  "revert",
];

export function isConventionalSubject(subject: string): boolean {
  const types = COMMIT_TYPES.join("|");
  return new RegExp(`^(${types})(\\([a-z0-9-]+\\))?!?: [^ ]`).test(subject);
}
