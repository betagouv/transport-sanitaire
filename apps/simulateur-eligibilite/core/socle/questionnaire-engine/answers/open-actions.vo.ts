import type { Answers, Page } from "../question/question.types.ts";

type NotAnActionKey = undefined;

const MARK = "?action:";

export class OpenActions {
  static key(question: string, action: string): string {
    return `${MARK}${JSON.stringify([question, action])}`;
  }

  static isKey(id: string): boolean {
    return id.startsWith(MARK);
  }

  static questionOf(id: string): string | NotAnActionKey {
    if (!OpenActions.isKey(id)) return undefined;
    const parsed: unknown = JSON.parse(id.slice(MARK.length));
    return Array.isArray(parsed) && typeof parsed[0] === "string"
      ? parsed[0]
      : undefined;
  }

  static isOpen(answers: Answers, question: string, action: string): boolean {
    return answers[OpenActions.key(question, action)] === true;
  }

  static set(
    answers: Answers,
    question: string,
    action: string,
    open: boolean,
  ): Answers {
    const key = OpenActions.key(question, action);
    const { [key]: _closed, ...others } = answers;
    return open ? { ...others, [key]: true } : others;
  }

  static belongsToPage(id: string, page: Page): boolean {
    const question = OpenActions.questionOf(id);
    return (
      question !== undefined &&
      page.questions.some((candidate) => candidate.id === question)
    );
  }

  static forPage(answers: Answers, page: Page): Answers {
    return Object.fromEntries(
      Object.entries(answers).filter(([id]) =>
        OpenActions.belongsToPage(id, page),
      ),
    );
  }

  static only(answers: Answers): Answers {
    return Object.fromEntries(
      Object.entries(answers).filter(([id]) => OpenActions.isKey(id)),
    );
  }

  static without(answers: Answers): Answers {
    return Object.fromEntries(
      Object.entries(answers).filter(([id]) => !OpenActions.isKey(id)),
    );
  }
}
