import { TranslateService } from '@ngx-translate/core';
import { AlarmConfig, MelodyItem } from '../../../../core/models/device-config.model';

/** Giorni nell'ordine mostrato (lunedi' -> domenica) come bit della sveglia (0 = domenica) */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const EVERY_DAY = 0x7F;
const WEEKDAYS = 0b0111110;  // lun-ven
const WEEKEND = 0b1000001;   // sab-dom

export function alarmTime(a: Pick<AlarmConfig, 'h' | 'm'>): string {
  return `${String(a.h).padStart(2, '0')}:${String(a.m).padStart(2, '0')}`;
}

export function alarmDaysLabel(days: number, translate: TranslateService): string {
  if (days === 0) return translate.instant('ALARMS.ONCE');
  if (days === EVERY_DAY) return translate.instant('ALARMS.EVERY_DAY');
  if (days === WEEKDAYS) return translate.instant('ALARMS.WEEKDAYS');
  if (days === WEEKEND) return translate.instant('ALARMS.WEEKEND');
  return WEEK_ORDER.filter(d => days & (1 << d))
    .map(d => translate.instant(`ALARMS.DAY_SHORT_${d}`))
    .join(', ');
}

export function melodyName(id: number, melodies: MelodyItem[]): string {
  return melodies.find(m => m.i === id)?.n ?? `#${id}`;
}
