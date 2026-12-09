export class Jour {
  static dansNJours(days: number): string {
    const day = new Date();
    day.setDate(day.getDate() + days);
    const month = String(day.getMonth() + 1).padStart(2, "0");
    const date = String(day.getDate()).padStart(2, "0");
    return `${day.getFullYear()}-${month}-${date}`;
  }
}
