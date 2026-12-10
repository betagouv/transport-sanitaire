export type ProblemeDeConfiguration = { variable: string; raison: string };

export class ErreurDeConfiguration extends Error {
  readonly variables: string[];

  constructor(problemes: ProblemeDeConfiguration[]) {
    const lignes = problemes.map(
      ({ variable, raison }) => `  - ${variable} : ${raison}`,
    );
    super(
      `Démarrage impossible — configuration invalide :\n${lignes.join("\n")}`,
    );
    this.name = "ErreurDeConfiguration";
    this.variables = problemes.map(({ variable }) => variable);
  }
}
