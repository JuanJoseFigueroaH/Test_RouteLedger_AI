export interface DateRange {
  from: Date;
  to: Date;
}

export class DateResolver {
  static resolve(
    expression: string,
    timezone: string = 'America/Bogota',
    now: Date = new Date(),
  ): DateRange | null {
    const normalized = expression
      .trim()
      .toLowerCase()
      .replace(/^(la |el )/, '');

    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const year = parseInt(parts.find((p) => p.type === 'year')!.value, 10);
    const month = parseInt(parts.find((p) => p.type === 'month')!.value, 10);
    const day = parseInt(parts.find((p) => p.type === 'day')!.value, 10);

    switch (normalized) {
      case 'hoy':
        return this.dayRange(year, month, day, timezone);

      case 'ayer':
        return this.dayRange(year, month, day - 1, timezone);

      case 'semana pasada': {
        const localDate = new Date(year, month - 1, day);
        const dayOfWeek = localDate.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const thisMondayDay = day + mondayOffset;
        const lastMondayDay = thisMondayDay - 7;
        const lastSundayDay = lastMondayDay + 6;
        return {
          from: this.toUtcStart(year, month, lastMondayDay, timezone),
          to: this.toUtcEnd(year, month, lastSundayDay, timezone),
        };
      }

      case 'mes pasado': {
        const prevMonth = month === 1 ? 12 : month - 1;
        const prevYear = month === 1 ? year - 1 : year;
        const lastDay = new Date(prevYear, prevMonth, 0).getDate();
        return {
          from: this.toUtcStart(prevYear, prevMonth, 1, timezone),
          to: this.toUtcEnd(prevYear, prevMonth, lastDay, timezone),
        };
      }

      case 'este mes':
        return {
          from: this.toUtcStart(year, month, 1, timezone),
          to: now,
        };

      case 'esta semana': {
        const localDate2 = new Date(year, month - 1, day);
        const dow = localDate2.getDay();
        const mondayOff = dow === 0 ? -6 : 1 - dow;
        return {
          from: this.toUtcStart(year, month, day + mondayOff, timezone),
          to: now,
        };
      }

      default:
        return null;
    }
  }

  private static dayRange(year: number, month: number, day: number, timezone: string): DateRange {
    return {
      from: this.toUtcStart(year, month, day, timezone),
      to: this.toUtcEnd(year, month, day, timezone),
    };
  }

  private static getOffsetMs(timezone: string, refUtc: Date): number {
    const utcStr = refUtc.toLocaleString('en-US', { timeZone: 'UTC' });
    const tzStr = refUtc.toLocaleString('en-US', { timeZone: timezone });
    return new Date(utcStr).getTime() - new Date(tzStr).getTime();
  }

  private static localToUtc(
    year: number,
    month: number,
    day: number,
    hours: number,
    minutes: number,
    seconds: number,
    ms: number,
    timezone: string,
  ): Date {
    const normalized = new Date(Date.UTC(year, month - 1, day, hours, minutes, seconds, ms));
    const refForOffset = new Date(
      Date.UTC(
        normalized.getUTCFullYear(),
        normalized.getUTCMonth(),
        normalized.getUTCDate(),
        normalized.getUTCHours(),
        normalized.getUTCMinutes(),
        normalized.getUTCSeconds(),
        0,
      ),
    );
    const offset = this.getOffsetMs(timezone, refForOffset);
    return new Date(normalized.getTime() + offset);
  }

  private static toUtcStart(year: number, month: number, day: number, timezone: string): Date {
    return this.localToUtc(year, month, day, 0, 0, 0, 0, timezone);
  }

  private static toUtcEnd(year: number, month: number, day: number, timezone: string): Date {
    return this.localToUtc(year, month, day, 23, 59, 59, 999, timezone);
  }
}
