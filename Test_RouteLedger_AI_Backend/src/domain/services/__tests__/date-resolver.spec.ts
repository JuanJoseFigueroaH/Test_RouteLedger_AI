import { DateResolver } from '../date-resolver';

describe('DateResolver', () => {
  const now = new Date('2024-06-12T15:00:00Z');
  const tz = 'America/Bogota';

  describe('hoy (today)', () => {
    it('should return today in Bogota timezone', () => {
      const result = DateResolver.resolve('hoy', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-06-12T05:00:00.000Z');
      expect(result!.to.toISOString()).toBe('2024-06-13T04:59:59.999Z');
      expect(result!.from.getTime()).toBeLessThan(result!.to.getTime());
    });
  });

  describe('ayer (yesterday)', () => {
    it('should return yesterday in Bogota timezone', () => {
      const result = DateResolver.resolve('ayer', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-06-11T05:00:00.000Z');
      expect(result!.to.toISOString()).toBe('2024-06-12T04:59:59.999Z');
      expect(result!.from.getTime()).toBeLessThan(result!.to.getTime());
    });
  });

  describe('semana pasada (last week)', () => {
    it('should return Monday-Sunday of previous week', () => {
      const result = DateResolver.resolve('semana pasada', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-06-03T05:00:00.000Z');
      expect(result!.to.toISOString()).toBe('2024-06-10T04:59:59.999Z');
    });

    it('should handle "la semana pasada" with article', () => {
      const result = DateResolver.resolve('la semana pasada', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-06-03T05:00:00.000Z');
    });
  });

  describe('mes pasado (last month)', () => {
    it('should return first to last day of previous month', () => {
      const result = DateResolver.resolve('mes pasado', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-05-01T05:00:00.000Z');
      expect(result!.to.toISOString()).toBe('2024-06-01T04:59:59.999Z');
    });

    it('should handle "el mes pasado" with article', () => {
      const result = DateResolver.resolve('el mes pasado', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-05-01T05:00:00.000Z');
    });

    it('should handle January → December year boundary', () => {
      const janNow = new Date('2024-01-15T15:00:00Z');
      const result = DateResolver.resolve('mes pasado', tz, janNow);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2023-12-01T05:00:00.000Z');
      expect(result!.to.toISOString()).toBe('2024-01-01T04:59:59.999Z');
    });
  });

  describe('este mes (this month)', () => {
    it('should return first day of current month to now', () => {
      const result = DateResolver.resolve('este mes', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-06-01T05:00:00.000Z');
      expect(result!.to.getTime()).toBe(now.getTime());
    });
  });

  describe('esta semana (this week)', () => {
    it('should return Monday of current week to now', () => {
      const result = DateResolver.resolve('esta semana', tz, now);
      expect(result).not.toBeNull();
      expect(result!.from.toISOString()).toBe('2024-06-10T05:00:00.000Z');
      expect(result!.to.getTime()).toBe(now.getTime());
    });
  });

  describe('unrecognized expressions', () => {
    it('should return null for unknown expressions', () => {
      expect(DateResolver.resolve('hace dos años', tz, now)).toBeNull();
      expect(DateResolver.resolve('mañana', tz, now)).toBeNull();
      expect(DateResolver.resolve('random text', tz, now)).toBeNull();
    });
  });

  describe('case insensitivity', () => {
    it('should handle uppercase input', () => {
      const result = DateResolver.resolve('AYER', tz, now);
      expect(result).not.toBeNull();
    });

    it('should handle mixed case', () => {
      const result = DateResolver.resolve('Semana Pasada', tz, now);
      expect(result).not.toBeNull();
    });
  });

  describe('different timezones', () => {
    it('should produce different UTC times for different timezones', () => {
      const bogota = DateResolver.resolve('hoy', 'America/Bogota', now);
      const tokyo = DateResolver.resolve('hoy', 'Asia/Tokyo', now);
      expect(bogota).not.toBeNull();
      expect(tokyo).not.toBeNull();
      expect(bogota!.from.getTime()).not.toBe(tokyo!.from.getTime());
    });
  });

  describe('from is always before to', () => {
    const expressions = ['hoy', 'ayer', 'semana pasada', 'mes pasado'];
    expressions.forEach((expr) => {
      it(`"${expr}" should have from < to`, () => {
        const result = DateResolver.resolve(expr, tz, now);
        expect(result).not.toBeNull();
        expect(result!.from.getTime()).toBeLessThan(result!.to.getTime());
      });
    });
  });
});
