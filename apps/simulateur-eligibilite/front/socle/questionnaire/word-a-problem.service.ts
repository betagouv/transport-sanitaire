import type {
  Answer,
  AnswerProblem,
  AskedQuestion,
  Unanswered,
} from "../../../core/socle/questionnaire-engine";

export class WordAProblemService {
  static errorsOf(
    question: AskedQuestion,
    answer: Answer | Unanswered,
    withInconsistencies = true,
  ): readonly string[] {
    const problems = withInconsistencies
      ? question.problemsWith(answer)
      : question.formatProblemsWith(answer);
    return problems.map(WordAProblemService.messageOf);
  }

  static messageOf(problem: AnswerProblem): string {
    switch (problem.kind) {
      case "missing":
        return "Cette réponse est attendue.";
      case "nothing checked":
        return "Cochez au moins une réponse.";
      case "not a number":
        return "Indiquez un nombre.";
      case "not an integer":
        return "Indiquez un nombre entier, sans décimale.";
      case "number below":
        return `Indiquez un nombre d’au moins ${problem.min}.`;
      case "number above":
        return `Indiquez un nombre d’au plus ${problem.max}.`;
      case "invalid date":
        return "Indiquez une date complète, qui existe au calendrier.";
      case "date before":
        return `Indiquez une date à partir du ${WordAProblemService.#displayedDate(problem.min)}.`;
      case "date after":
        return `Indiquez une date au plus tard le ${WordAProblemService.#displayedDate(problem.max)}.`;
      case "invalid postal code":
        return "Indiquez un code postal de 5 chiffres.";
      case "stated":
        return problem.text;
    }
  }

  static #displayedDate(iso: string): string {
    const [date = "", time] = iso.split("T");
    const [year, month, day] = date.split("-");
    const displayed = `${day}/${month}/${year}`;
    return time ? `${displayed} à ${time.slice(0, 5)}` : displayed;
  }
}
