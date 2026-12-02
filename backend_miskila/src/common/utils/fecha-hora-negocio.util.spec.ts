import { describe, expect, it } from 'vitest';
import {
  fechaEnZonaHoraria,
  fechaHoraEnZonaHoraria,
} from './fecha-hora-negocio.util.js';

describe('fecha-hora-negocio.util', () => {
  it('interprets a delivery date and time in the business timezone', () => {
    expect(
      fechaHoraEnZonaHoraria('2026-12-03', '10:00', 'America/La_Paz')?.toISOString(),
    ).toBe('2026-12-03T14:00:00.000Z');
  });

  it('rejects invalid calendar dates and times', () => {
    expect(fechaHoraEnZonaHoraria('2026-02-30', '10:00', 'America/La_Paz')).toBeNull();
    expect(fechaHoraEnZonaHoraria('2026-12-03', '25:00', 'America/La_Paz')).toBeNull();
  });

  it('gets the current calendar date in the business timezone', () => {
    expect(fechaEnZonaHoraria(new Date('2026-12-03T02:00:00.000Z'), 'America/La_Paz')).toBe(
      '2026-12-02',
    );
  });
});
