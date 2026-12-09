export class FieldDateService {
  static format(iso: string, boxCount: number): string {
    const [year, month, day] = iso.split("-");
    if (!year || !month || !day) return iso;
    return boxCount === 10
      ? `${day}/${month}/${year}`
      : `${day}${month}${year}`;
  }
}
