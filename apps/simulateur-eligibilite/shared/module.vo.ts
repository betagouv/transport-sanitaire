// Ce qu'un module dit de lui-même dans son `index.ts` : son titre, ce qu'il
// fait, et ce dont il se compose. Son `README.md` en est généré (ADR-0043).

/** Un sous-module, par sa classe, et ce qu'il fait pour le module. */
type SubModule = { module: new () => Module; role: string };

/** Un paquet npm que le module importe, et ce qu'il y fait. */
type ThirdParty = { package: string; role: string };

export type Component = SubModule | ThirdParty;

/**
 * La description d'un module. Elle dit à quoi il sert et comment ses
 * composants s'articulent, jamais qui s'en sert : un module ne connaît pas ses
 * clients.
 */
export abstract class Module {
  abstract readonly title: string;
  abstract readonly description: string;
  abstract readonly components: readonly Component[];
}
