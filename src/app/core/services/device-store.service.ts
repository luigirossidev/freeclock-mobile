import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { BleService } from './ble.service';
import {
  GeneralConfig, TimeWeatherConfig, NewsConfig, BrandConfig,
  QuoteQuizConfig, DisplayConfig, DeviceStatus, WifiConfig, MelodyRequest,
  OqClockConfig, OqScrollConfig, OqDigitalConfig, OqTimeConfig,
  AlarmConfig, AlarmReadResult, MelodyItem, MelodyPage,
} from '../models/device-config.model';
import { FALLBACK_MELODIES } from '../constants/melodies';
import {
  CHAR_GENERAL_UUID, CHAR_TIMEWEATHER_UUID, CHAR_NEWS_UUID,
  CHAR_BRAND_UUID, CHAR_QUOTEQUIZ_UUID, CHAR_DISPLAY_UUID,
  CHAR_WIFI_UUID, CHAR_MELODY_UUID, CHAR_STATUS_UUID, CHAR_ALARM_UUID, CHAR_OQ_ALARM_UUID,
  CHAR_OQ_CLOCK_UUID, CHAR_OQ_SCROLL_UUID, CHAR_OQ_DIGITAL_UUID,
  DEVICE_TYPE_ORAQUADRA,
} from '../constants/ble-uuids';

@Injectable({ providedIn: 'root' })
export class DeviceStoreService {

  readonly general$ = new BehaviorSubject<GeneralConfig | null>(null);
  readonly timeWeather$ = new BehaviorSubject<TimeWeatherConfig | null>(null);
  readonly news$ = new BehaviorSubject<NewsConfig | null>(null);
  readonly brand$ = new BehaviorSubject<BrandConfig | null>(null);
  readonly quoteQuiz$ = new BehaviorSubject<QuoteQuizConfig | null>(null);
  readonly display$ = new BehaviorSubject<DisplayConfig | null>(null);
  readonly wifi$ = new BehaviorSubject<WifiConfig | null>(null);
  readonly status$ = new BehaviorSubject<DeviceStatus | null>(null);
  readonly alarms$ = new BehaviorSubject<AlarmConfig[]>([]);

  // Configurazioni specifiche Oraquadra
  readonly oqClock$ = new BehaviorSubject<OqClockConfig | null>(null);
  readonly oqScroll$ = new BehaviorSubject<OqScrollConfig | null>(null);
  readonly oqDigital$ = new BehaviorSubject<OqDigitalConfig | null>(null);
  readonly oqTime$ = new BehaviorSubject<OqTimeConfig | null>(null);

  constructor(private ble: BleService) {
    // Subscribe to status notifications
    this.ble.deviceStatus$.subscribe(s => this.status$.next(s));
  }

  // Tipo del dispositivo attualmente connesso ('oraquadra' per FreeClock Oraquadra)
  get deviceType(): string {
    return this.status$.value?.deviceType ?? '';
  }

  get isOraquadra(): boolean {
    return this.deviceType === DEVICE_TYPE_ORAQUADRA;
  }

  async loadAllFromDevice(): Promise<void> {
    // Lo status (senza auth) identifica il tipo di dispositivo: da esso dipende
    // quali characteristic esistono e quindi cosa leggere
    const status = await this.ble.readCharacteristic<DeviceStatus>(CHAR_STATUS_UUID);
    this.status$.next(status);

    if (status.deviceType === DEVICE_TYPE_ORAQUADRA) {
      const [quoteQuiz, wifi, oqClock, oqScroll, oqDigital, oqTime] =
        await Promise.all([
          this.ble.readCharacteristic<QuoteQuizConfig>(CHAR_QUOTEQUIZ_UUID),
          this.ble.readCharacteristic<WifiConfig>(CHAR_WIFI_UUID),
          this.ble.readCharacteristic<OqClockConfig>(CHAR_OQ_CLOCK_UUID),
          this.ble.readCharacteristic<OqScrollConfig>(CHAR_OQ_SCROLL_UUID),
          this.ble.readCharacteristic<OqDigitalConfig>(CHAR_OQ_DIGITAL_UUID),
          this.ble.readCharacteristic<OqTimeConfig>(CHAR_TIMEWEATHER_UUID),
        ]);

      this.quoteQuiz$.next(quoteQuiz);
      this.wifi$.next(wifi);
      this.oqClock$.next(oqClock);
      this.oqScroll$.next(oqScroll);
      this.oqDigital$.next(oqDigital);
      this.oqTime$.next(oqTime);
      return;
    }

    const [general, timeWeather, news, brand, quoteQuiz, display, wifi] =
      await Promise.all([
        this.ble.readCharacteristic<GeneralConfig>(CHAR_GENERAL_UUID),
        this.ble.readCharacteristic<TimeWeatherConfig>(CHAR_TIMEWEATHER_UUID),
        this.ble.readCharacteristic<NewsConfig>(CHAR_NEWS_UUID),
        this.ble.readCharacteristic<BrandConfig>(CHAR_BRAND_UUID),
        this.ble.readCharacteristic<QuoteQuizConfig>(CHAR_QUOTEQUIZ_UUID),
        this.ble.readCharacteristic<DisplayConfig>(CHAR_DISPLAY_UUID),
        this.ble.readCharacteristic<WifiConfig>(CHAR_WIFI_UUID),
      ]);

    this.general$.next(general);
    this.timeWeather$.next(timeWeather);
    this.news$.next(news);
    this.brand$.next(brand);
    this.quoteQuiz$.next(quoteQuiz);
    this.display$.next(display);
    this.wifi$.next(wifi);
  }

  async updateGeneral(config: Partial<GeneralConfig>): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_GENERAL_UUID, config);
    const current = this.general$.value;
    if (current) this.general$.next({ ...current, ...config });
  }

  async updateTimeWeather(config: Partial<TimeWeatherConfig>): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_TIMEWEATHER_UUID, config);
    const current = this.timeWeather$.value;
    if (current) this.timeWeather$.next({ ...current, ...config });
  }

  async updateNews(config: Partial<NewsConfig>): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_NEWS_UUID, config);
    const current = this.news$.value;
    if (current) this.news$.next({ ...current, ...config });
  }

  async updateBrand(config: Partial<BrandConfig>): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_BRAND_UUID, config);
    const current = this.brand$.value;
    if (current) this.brand$.next({ ...current, ...config });
  }

  async updateQuoteQuiz(config: Partial<QuoteQuizConfig>): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_QUOTEQUIZ_UUID, config);
    const current = this.quoteQuiz$.value;
    if (current) this.quoteQuiz$.next({ ...current, ...config });
  }

  async updateDisplay(config: Partial<DisplayConfig>): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_DISPLAY_UUID, config);
    const current = this.display$.value;
    if (current) this.display$.next({ ...current, ...config });
  }

  async updateWifi(ssid: string, pass: string): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeWifiConfig(ssid, pass);
    this.wifi$.next({ ssid, pass: '********' });
  }

  // Metodi per scrittura completa (deferred save dalle pagine impostazioni)
  async writeGeneral(config: GeneralConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_GENERAL_UUID, config);
    this.general$.next(config);
  }

  async writeTimeWeather(config: TimeWeatherConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_TIMEWEATHER_UUID, config);
    this.timeWeather$.next(config);
  }

  async writeNews(config: NewsConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_NEWS_UUID, config);
    this.news$.next(config);
  }

  async writeBrand(config: BrandConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_BRAND_UUID, config);
    this.brand$.next(config);
  }

  async writeQuoteQuiz(config: QuoteQuizConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_QUOTEQUIZ_UUID, config);
    this.quoteQuiz$.next(config);
  }

  async writeDisplay(config: DisplayConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_DISPLAY_UUID, config);
    this.display$.next(config);
  }

  async writeMelody(req: MelodyRequest): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_MELODY_UUID, req);
  }

  /**
   * Lista melodie del dispositivo. Con i firmware che la espongono a pagine
   * (status.melodyPage) la legge pagina per pagina; altrimenti prova la lettura
   * unica e, se fallisce (lista troncata oltre i 512 byte), usa quella integrata.
   */
  async loadMelodies(): Promise<MelodyItem[]> {
    try {
      await this.ble.ensureConnected();
      if (this.status$.value?.melodyPage) {
        const all: MelodyItem[] = [];
        for (let p = 0; p < 20; p++) {
          await this.ble.writeCharacteristic(CHAR_MELODY_UUID, { page: p });
          const page = await this.ble.readCharacteristic<MelodyPage>(CHAR_MELODY_UUID);
          all.push(...(page.m ?? []));
          if (page.pc === undefined || p + 1 >= page.pc) break;
        }
        if (all.length) return all;
      } else {
        const result = await this.ble.readCharacteristic<MelodyPage>(CHAR_MELODY_UUID);
        if (result.m?.length) return result.m;
      }
    } catch {
      // si usa la lista integrata
    }
    return FALLBACK_MELODIES;
  }

  // --- Sveglie (FreeClock >= 2.2.0, Oraquadra >= 2.1.0) ---

  /** Oraquadra usa un UUID diverso: FC0000D0 e' la sua characteristic clock */
  private get alarmUuid(): string {
    return this.isOraquadra ? CHAR_OQ_ALARM_UUID : CHAR_ALARM_UUID;
  }

  get alarmsSupported(): boolean {
    return !!this.status$.value?.alarmMax;
  }

  get alarmMax(): number {
    return this.status$.value?.alarmMax ?? 0;
  }

  /** Aggiorna lo status (per timeOk) */
  async refreshStatus(): Promise<DeviceStatus | null> {
    await this.ble.ensureConnected();
    const status = await this.ble.readCharacteristic<DeviceStatus>(CHAR_STATUS_UUID);
    this.status$.next(status);
    return status;
  }

  /** Legge tutte le sveglie, una per lettura (ogni lettura resta sotto i 512 byte) */
  async readAlarms(): Promise<AlarmConfig[]> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(this.alarmUuid, { get: 0 });
    const first = await this.ble.readCharacteristic<AlarmReadResult>(this.alarmUuid);
    const alarms: AlarmConfig[] = first.a ? [first.a] : [];
    for (let k = 1; k < first.n; k++) {
      await this.ble.writeCharacteristic(this.alarmUuid, { get: k });
      const r = await this.ble.readCharacteristic<AlarmReadResult>(this.alarmUuid);
      if (r.a) alarms.push(r.a);
    }
    alarms.sort((x, y) => x.h * 60 + x.m - (y.h * 60 + y.m));
    this.alarms$.next(alarms);
    return alarms;
  }

  async saveAlarm(alarm: AlarmConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(this.alarmUuid, { set: alarm });
    await this.readAlarms();
  }

  async deleteAlarm(id: number): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(this.alarmUuid, { del: id });
    await this.readAlarms();
  }

  // --- Oraquadra ---

  async writeOqClock(config: OqClockConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_OQ_CLOCK_UUID, config);
    this.oqClock$.next(config);
  }

  async writeOqScroll(config: OqScrollConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_OQ_SCROLL_UUID, config);
    this.oqScroll$.next(config);
  }

  async writeOqDigital(config: OqDigitalConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_OQ_DIGITAL_UUID, config);
    this.oqDigital$.next(config);
  }

  async writeOqTime(config: OqTimeConfig): Promise<void> {
    await this.ble.ensureConnected();
    await this.ble.writeCharacteristic(CHAR_TIMEWEATHER_UUID, config);
    this.oqTime$.next(config);
  }

  clear(): void {
    this.general$.next(null);
    this.timeWeather$.next(null);
    this.news$.next(null);
    this.brand$.next(null);
    this.quoteQuiz$.next(null);
    this.display$.next(null);
    this.wifi$.next(null);
    this.status$.next(null);
    this.alarms$.next([]);
    this.oqClock$.next(null);
    this.oqScroll$.next(null);
    this.oqDigital$.next(null);
    this.oqTime$.next(null);
  }
}
