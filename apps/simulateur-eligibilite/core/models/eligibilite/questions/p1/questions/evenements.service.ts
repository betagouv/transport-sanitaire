import { LocalDateTime } from "../../../../../socle/index.ts";

export class Evenements {
  static jusquAujourdhui(): { max?: string } {
    return { max: LocalDateTime.dayInParis(new Date()).day() };
  }
}
