type Unreadable = undefined;

export class LocalDateTime {
  private readonly epoch: number | Unreadable;

  private constructor(epoch: number | Unreadable) {
    this.epoch = epoch;
    Object.freeze(this);
  }

  static parse(saisie: string | undefined): LocalDateTime {
    return new LocalDateTime(epochOf(saisie));
  }

  static dayInParis(instant: Date): LocalDateTime {
    return LocalDateTime.parse(
      instant.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }),
    );
  }

  isBefore(autre: LocalDateTime): boolean {
    return this.compare(autre, (ecart) => ecart < 0);
  }

  isAfter(autre: LocalDateTime): boolean {
    return this.compare(autre, (ecart) => ecart > 0);
  }

  isAtOrBefore(autre: LocalDateTime): boolean {
    return this.compare(autre, (ecart) => ecart <= 0);
  }

  plusDays(jours: number): LocalDateTime {
    return this.plusHours(jours * HEURES_PAR_JOUR);
  }

  plusHours(heures: number): LocalDateTime {
    return new LocalDateTime(
      this.epoch === undefined ? undefined : this.epoch + heures * MS_PAR_HEURE,
    );
  }

  startOfDay(): LocalDateTime {
    return new LocalDateTime(
      this.epoch === undefined
        ? undefined
        : this.epoch - (this.epoch % (HEURES_PAR_JOUR * MS_PAR_HEURE)),
    );
  }

  day(): string | Unreadable {
    return this.epoch === undefined
      ? undefined
      : new Date(this.epoch).toISOString().slice(0, 10);
  }

  equals(autre: LocalDateTime): boolean {
    return this.compare(autre, (ecart) => ecart === 0);
  }

  private compare(
    autre: LocalDateTime,
    retenu: (ecart: number) => boolean,
  ): boolean {
    return (
      this.epoch !== undefined &&
      autre.epoch !== undefined &&
      retenu(this.epoch - autre.epoch)
    );
  }
}

const MS_PAR_HEURE = 3_600_000;
const HEURES_PAR_JOUR = 24;
const FORMAT = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/;

function epochOf(saisie: string | undefined): number | Unreadable {
  const lue = saisie === undefined ? null : FORMAT.exec(saisie);
  if (!lue) return undefined;
  const [annee, mois, jour, heure = 0, minute = 0] = lue
    .slice(1)
    .map((partie) => Number(partie ?? 0));
  const instant = Date.UTC(
    annee ?? 0,
    (mois ?? 1) - 1,
    jour ?? 1,
    heure,
    minute,
  );
  return Number.isNaN(instant) ? undefined : instant;
}
