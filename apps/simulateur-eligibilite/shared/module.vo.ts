// Ce qu'un module dit de lui-même dans son `index.ts` : son titre, ce qu'il
// fait, ce dont il se compose et ce dont il dépend. Son `README.md` en est
// généré (ADR-0043).

type ModuleClass = new () => Module;

/** Un sous-module, par sa classe, et ce qu'il fait pour le module. */
type SubModule = { module: ModuleClass; role: string };

/** Un paquet npm que le module importe, et ce qu'il y fait. */
type ThirdParty = { package: string; role: string };

export type Component = SubModule | ThirdParty;

/**
 * Un module dont celui-ci dépend, et pourquoi (`to`). Sans `from`, c'est le
 * module entier qui dépend d'un module voisin. Avec `from`, c'est une notion
 * propre du module, nommée par sa classe, qui dépend d'un de ses sous-modules.
 */
export type Use = {
  module: ModuleClass;
  to: string;
  from?: abstract new (...args: never[]) => unknown;
};

/**
 * La description d'un module. Elle dit à quoi il sert, comment ses composants
 * s'articulent et ce dont il dépend, jamais qui s'en sert : un module ne
 * connaît pas ses clients.
 */
export abstract class Module {
  abstract readonly title: string;
  abstract readonly description: string;
  abstract readonly components: readonly Component[];
  abstract readonly uses: readonly Use[];
}
