export class QuestionnaireDeclarationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuestionnaireDeclarationError";
  }
}
