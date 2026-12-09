import { findCommand, helpText, replacementOf } from "./commands.ts";
import { readInvocation } from "./core/invocation.ts";
import { print, printError } from "./core/output.ts";

process.exitCode = await main(process.argv.slice(2));

async function main(argv: string[]): Promise<number> {
  try {
    const { name, invocation } = readInvocation(argv);
    if (name === undefined || name === "help" || invocation.options.help) {
      print(helpText());
      return 0;
    }
    const command = findCommand(name);
    if (!command) {
      printError(unknown(name));
      return 1;
    }
    return await command(invocation);
  } catch (error) {
    printError(translateRefusedOptionToFrench(error as NodeJS.ErrnoException));
    return 1;
  }
}

function translateRefusedOptionToFrench(error: NodeJS.ErrnoException): string {
  if (!error.code?.startsWith("ERR_PARSE_ARGS")) return error.message;
  const option = /'([^']+)'/.exec(error.message)?.[1] ?? error.message;
  return `Option refusée : ${option}. Lance tsp help.`;
}

function unknown(name: string): string {
  const instead = replacementOf(name);
  return instead === undefined
    ? `Commande inconnue : « ${name} ». Lance tsp help.`
    : `« ${name} » n'existe plus : ${instead}. Lance tsp help.`;
}
