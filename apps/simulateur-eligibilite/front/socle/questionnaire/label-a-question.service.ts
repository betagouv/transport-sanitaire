export class LabelAQuestionService {
  static displayedLabel(label: string, optional?: boolean): string {
    return optional ? `${label} (facultatif)` : label;
  }
}
