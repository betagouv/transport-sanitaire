type ModuleClass = new () => Module;

type SubModule = { module: ModuleClass; role: string };

type ThirdParty = { package: string; role: string };

export type Component = SubModule | ThirdParty;

export type Use = {
  module: ModuleClass;
  to: string;
  from?: abstract new (...args: never[]) => unknown;
};

export abstract class Module {
  abstract readonly title: string;
  abstract readonly description: string;
  abstract readonly components: readonly Component[];
  abstract readonly uses: readonly Use[];
}
