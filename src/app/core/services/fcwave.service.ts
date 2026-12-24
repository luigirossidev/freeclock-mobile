import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { CapacitorHttp, HttpResponse } from '@capacitor/core';
import { PairedDevice } from '../models/paired-device.model';
import {
  FcWaveSettings, FcWaveState, FcWaveStatus, parseFcWaveSettings, serializeFcWaveSettings,
} from '../models/fcwave.model';
import { StorageService } from './storage.service';

// FreeClock Wave (firmware Phosphor) dopo la configurazione: il Bluetooth e' spento e la scheda risponde via HTTP
// sulla rete di casa. Le richieste passano da CapacitorHttp (nativo): niente CORS, e su Android/iOS l'HTTP in chiaro
// verso la rete locale e' permesso dalla configurazione dell'app.
//
// Indirizzo: l'IP salvato alla configurazione, poi il nome mDNS ('phosphor-8bd0.local', risolto da iOS e da molti
// Android) se nel frattempo il router ha dato un altro IP. Chi risponde deve avere il nome atteso.

const CONNECT_TIMEOUT_MS = 4000;
const READ_TIMEOUT_MS = 8000;

export class FcWaveError extends Error {
  constructor(public readonly code: 'unreachable' | 'rejected' | 'http', message: string) {
    super(message);
  }
}

@Injectable({ providedIn: 'root' })
export class FcWaveService {
  readonly device$ = new BehaviorSubject<PairedDevice | null>(null);
  readonly status$ = new BehaviorSubject<FcWaveStatus | null>(null);
  readonly settings$ = new BehaviorSubject<FcWaveSettings | null>(null);
  private base = '';

  constructor(private storage: StorageService) {}

  get connected(): boolean {
    return !!this.base;
  }

  /** Trova la scheda in rete, legge stato e impostazioni. Aggiorna l'IP salvato se e' cambiato. */
  async connect(device: PairedDevice): Promise<void> {
    this.disconnect();
    const expected = (device.host ?? '').replace(/\.local$/, '');
    const candidates = [device.ip, device.host].filter((h): h is string => !!h && h !== '0.0.0.0');
    for (const host of candidates) {
      const base = `http://${host}`;
      try {
        const status = await this.json<FcWaveStatus>(base + '/status');
        if (expected && status.name && status.name !== expected) continue;  // un altro dispositivo con quell'IP
        this.base = base;
        this.status$.next(status);
        this.device$.next(device);
        if (status.ip && status.ip !== device.ip) {
          const updated = { ...device, ip: status.ip };
          await this.storage.addPairedDevice(updated);
          this.device$.next(updated);
        }
        await this.loadSettings();
        return;
      } catch {
        // prova il prossimo indirizzo
      }
    }
    this.base = '';
    throw new FcWaveError('unreachable', 'FreeClock Wave not reachable');
  }

  disconnect(): void {
    this.base = '';
    this.device$.next(null);
    this.status$.next(null);
    this.settings$.next(null);
  }

  async refreshStatus(): Promise<FcWaveStatus> {
    const status = await this.json<FcWaveStatus>(this.url('/status'));
    this.status$.next(status);
    return status;
  }

  async loadSettings(): Promise<FcWaveSettings> {
    const res = await this.request('GET', this.url('/api/settings'));
    const settings = parseFcWaveSettings(this.text(res));
    this.settings$.next(settings);
    return settings;
  }

  /** Salva solo le chiavi date; la scheda le applica subito. Errore con il messaggio della scheda se le rifiuta. */
  async saveSettings(changes: Partial<FcWaveSettings>): Promise<void> {
    const res = await this.request('POST', this.url('/api/settings'), serializeFcWaveSettings(changes), {
      'Content-Type': 'text/plain',
      'X-Phosphor': '1',  // la scheda accetta il salvataggio solo con questa intestazione
    });
    if (res.status !== 200) throw new FcWaveError('rejected', this.text(res).trim() || `HTTP ${res.status}`);
    const current = this.settings$.value;
    if (current) this.settings$.next({ ...current, ...changes });
  }

  /** Comandi del gadget (POST /cmd): sveglia, tema, radio, 'setup'... Risponde con lo stato. */
  async command(name: string, arg = ''): Promise<FcWaveState> {
    const res = await this.request('POST', this.url('/cmd'), { name, arg }, {
      'Content-Type': 'application/x-www-form-urlencoded',
    });
    if (res.status !== 200) throw new FcWaveError('rejected', this.text(res).trim() || `HTTP ${res.status}`);
    const state = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    if (state?.error) throw new FcWaveError('rejected', state.error);
    return state as FcWaveState;
  }

  /** Shows a message page (POST /text). ttlS = 0: it stays until the screen is tapped. */
  async sendText(text: string, title = '', ttlS = 0): Promise<void> {
    const res = await this.request('POST', this.url('/text'), { text, title, ttl: String(ttlS) }, {
      'Content-Type': 'application/x-www-form-urlencoded',
    });
    if (res.status !== 200) throw new FcWaveError('rejected', this.text(res).trim() || `HTTP ${res.status}`);
  }

  state(): Promise<FcWaveState> {
    return this.command('state');
  }

  private url(path: string): string {
    if (!this.base) throw new FcWaveError('unreachable', 'not connected');
    return this.base + path;
  }

  private async json<T>(url: string): Promise<T> {
    const res = await this.request('GET', url);
    if (res.status !== 200) throw new FcWaveError('http', `HTTP ${res.status}`);
    return (typeof res.data === 'string' ? JSON.parse(res.data) : res.data) as T;
  }

  private text(res: HttpResponse): string {
    return typeof res.data === 'string' ? res.data : JSON.stringify(res.data ?? '');
  }

  private async request(method: 'GET' | 'POST', url: string, data?: unknown, headers: Record<string, string> = {}): Promise<HttpResponse> {
    try {
      return await CapacitorHttp.request({
        method, url, data, headers,
        connectTimeout: CONNECT_TIMEOUT_MS,
        readTimeout: READ_TIMEOUT_MS,
        responseType: 'text',
      });
    } catch (e: any) {
      throw new FcWaveError('unreachable', e?.message ?? 'network error');
    }
  }
}
