import path from "node:path";
import { parseArgs } from "node:util";

type Options = {
  json: boolean;
  yes: boolean;
  help: boolean;
  title?: string;
  bodyFile?: string;
};

export type Invocation = {
  root: string;
  callerDirectory: string;
  args: string[];
  options: Options;
};

export type Command = (invocation: Invocation) => number | Promise<number>;

export function readInvocation(argv: string[]): {
  name: string | undefined;
  invocation: Invocation;
} {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: FLAGS,
  });
  const [name, ...args] = positionals;
  return {
    name,
    invocation: {
      root: path.resolve(import.meta.dirname, "../../../.."),
      callerDirectory: process.env.TSP_CWD ?? process.cwd(),
      args,
      options: {
        json: values.json,
        yes: values.yes,
        help: values.help,
        title: values.title,
        bodyFile: values["body-file"],
      },
    },
  };
}

const FLAGS = {
  json: { type: "boolean", default: false },
  yes: { type: "boolean", short: "y", default: false },
  help: { type: "boolean", short: "h", default: false },
  title: { type: "string" },
  "body-file": { type: "string" },
} as const;
