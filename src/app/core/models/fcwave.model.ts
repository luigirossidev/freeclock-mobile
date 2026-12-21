// FreeClock Wave (firmware Phosphor): impostazioni e stato letti via HTTP sulla rete di casa.
//
// Le impostazioni sono il file di testo della scheda, una riga chiave=valore (GET /api/settings le restituisce,
// POST /api/settings le accetta anche in parte: le righe group/station, se presenti, sostituiscono le liste intere).

export type FcWaveLang = 'en' | 'tr' | 'it' | 'es';
export type FcWaveTheme = 'vfd' | 'c64' | 'amiga' | 'atari';
export type FcWaveCards = 'settemezzo' | 'blackjack';
export type FcWaveRepeat = 'daily' | 'weekdays' | 'days' | 'once';

export interface FcWaveRadioGroup {
  key: string;   // etichetta del pulsante (max 6 lettere)
  name: string;  // nome del genere (max 16)
}

export interface FcWaveStation {
  group: number; // indice del gruppo
  name: string;  // max 16
  url: string;   // stream MP3 o AAC, http(s)
}

export interface FcWaveSettings {
  city: string;
  lat: number;
  lon: number;
  lang: FcWaveLang;
  h24: boolean;
  unit: 'c' | 'f';
  night: number;      // 0 spento, 1 = 22-07, 2 = 23-07, 3 = 00-08
  saver: number;      // 0 sotto il 20%, 1 sempre, 2 mai
  days: string;       // giorni della sveglia, '135' = lun mer ven; '' = solo il ritmo della campana
  hide: string[];     // pagine tolte dal giro
  focus: number;
  short: number;
  long: number;
  assist: 'kitt' | 'bot';
  talk: 'single' | 'chat';
  press: 'hold' | 'tap';
  wake: boolean;
  ota: string;
  cards: FcWaveCards | null;  // gioco di carte della pagina Giochi; null = firmware senza la scelta
  groups: FcWaveRadioGroup[];
  stations: FcWaveStation[];
}

/** Aggiornamento dal portale: release e latest sono i numeri dei rilasci del portale */
export interface FcWaveUpdate {
  release: number;       // installato
  latest: number;        // visto dalla scheda, 0 = nessuno
  state: 'idle' | 'checking' | 'installing' | 'failed';
  percent: number;
  reason: string;        // '' | net | battery | alarm | file | release | flash | memory
}

/** GET /status */
export interface FcWaveStatus {
  name: string;          // nome mDNS senza .local
  fw: string;
  ip: string;
  rssi: number;
  battery_pct: number;
  charging: boolean;
  uptime_s: number;
  device?: string;            // tipo sul portale ('fcWave'); assente, come update, sui firmware senza OTA
  update?: FcWaveUpdate;
  volume: number;
  brightness: number;
}

/** POST /cmd name=state: lo stato del gadget (sveglia, radio, tema) */
export interface FcWaveState {
  theme: FcWaveTheme;
  natural_scenes: boolean;
  radio: 'off' | 'connecting' | 'playing' | 'failed';
  station: number;
  station_name: string;
  title: string;
  volume: number;
  alarm: string;         // 'HH:MM'
  alarm_on: boolean;
  alarm_repeat: FcWaveRepeat;
  ringing: boolean;
}

export const FCWAVE_DEFAULT_OTA = 'https://api.tenclass.net/xiaozhi/ota/';
export const FCWAVE_MAX_GROUPS = 7;
export const FCWAVE_MAX_STATIONS = 60;

/** Pagine del giro: chiave della scheda e chiave di traduzione; locked = non si possono nascondere */
export const FCWAVE_PAGES: { key: string; label: string; locked?: boolean }[] = [
  { key: 'clock', label: 'FCWAVE.PAGE_CLOCK', locked: true },
  { key: 'radio', label: 'FCWAVE.PAGE_RADIO' },
  { key: 'assistant', label: 'FCWAVE.PAGE_ASSISTANT' },
  { key: 'weather', label: 'FCWAVE.PAGE_WEATHER' },
  { key: 'timer', label: 'FCWAVE.PAGE_TIMER' },
  { key: 'study', label: 'FCWAVE.PAGE_FOCUS' },
  { key: 'move', label: 'FCWAVE.PAGE_MOVE' },
  { key: 'hourglass', label: 'FCWAVE.PAGE_HOURGLASS' },
  { key: 'aquarium', label: 'FCWAVE.PAGE_AQUARIUM' },
  { key: 'snow', label: 'FCWAVE.PAGE_SNOW' },
  { key: 'fire', label: 'FCWAVE.PAGE_FIRE' },
  { key: 'sea', label: 'FCWAVE.PAGE_LIGHTHOUSE' },
  { key: 'wave', label: 'FCWAVE.PAGE_SHIP' },
  { key: 'lava', label: 'FCWAVE.PAGE_LAVA' },
  { key: 'tools', label: 'FCWAVE.PAGE_TOOLS' },
  { key: 'play', label: 'FCWAVE.PAGE_PLAY' },
  { key: 'settings', label: 'FCWAVE.PAGE_SETTINGS', locked: true },
];

export function parseFcWaveSettings(text: string): FcWaveSettings {
  const s: FcWaveSettings = {
    city: '', lat: 0, lon: 0, lang: 'it', h24: true, unit: 'c', night: 0, saver: 0, days: '', hide: [],
    focus: 25, short: 5, long: 15, assist: 'kitt', talk: 'single', press: 'hold', wake: false,
    ota: FCWAVE_DEFAULT_OTA, cards: null, groups: [], stations: [],
  };
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1);
    switch (k) {
      case 'city': s.city = v; break;
      case 'lat': s.lat = parseFloat(v) || 0; break;
      case 'lon': s.lon = parseFloat(v) || 0; break;
      case 'lang': s.lang = v.startsWith('tr') ? 'tr' : v.startsWith('it') ? 'it' : v.startsWith('es') ? 'es' : 'en'; break;
      case 'h24': s.h24 = parseInt(v, 10) !== 0; break;
      case 'unit': s.unit = v.startsWith('f') ? 'f' : 'c'; break;
      case 'night': s.night = parseInt(v, 10) || 0; break;
      case 'saver': s.saver = parseInt(v, 10) || 0; break;
      case 'days': s.days = v.replace(/[^1-7]/g, ''); break;
      case 'hide': s.hide = v.split(',').map(x => x.trim()).filter(Boolean); break;
      case 'focus': s.focus = parseInt(v, 10) || 25; break;
      case 'short': s.short = parseInt(v, 10) || 5; break;
      case 'long': s.long = parseInt(v, 10) || 15; break;
      case 'assist': s.assist = v.startsWith('bot') ? 'bot' : 'kitt'; break;
      case 'talk': s.talk = v.startsWith('chat') ? 'chat' : 'single'; break;
      case 'press': s.press = v.startsWith('tap') ? 'tap' : 'hold'; break;
      case 'wake': s.wake = v.startsWith('on'); break;
      case 'ota': s.ota = v.trim(); break;
      case 'cards': s.cards = v.startsWith('blackjack') ? 'blackjack' : 'settemezzo'; break;
      case 'group': {
        const bar = v.indexOf('|');
        s.groups.push(bar < 0 ? { key: v, name: v } : { key: v.slice(0, bar), name: v.slice(bar + 1) });
        break;
      }
      case 'station': {
        const b1 = v.indexOf('|'), b2 = b1 < 0 ? -1 : v.indexOf('|', b1 + 1);
        if (b2 > 0) s.stations.push({ group: parseInt(v.slice(0, b1), 10) || 0, name: v.slice(b1 + 1, b2), url: v.slice(b2 + 1) });
        break;
      }
    }
  }
  return s;
}

// Testo per POST /api/settings con solo le chiavi date (le altre restano come sono sulla scheda).
// Il '|' e gli a capo non possono stare nei campi: la scheda separa con quelli.
export function serializeFcWaveSettings(s: Partial<FcWaveSettings>): string {
  const clean = (x: string) => x.replace(/[|\r\n]/g, ' ').trim();
  const out: string[] = [];
  if (s.city !== undefined) out.push(`city=${clean(s.city)}`);
  if (s.lat !== undefined) out.push(`lat=${s.lat.toFixed(4)}`);
  if (s.lon !== undefined) out.push(`lon=${s.lon.toFixed(4)}`);
  if (s.lang !== undefined) out.push(`lang=${s.lang}`);
  if (s.h24 !== undefined) out.push(`h24=${s.h24 ? 1 : 0}`);
  if (s.unit !== undefined) out.push(`unit=${s.unit}`);
  if (s.night !== undefined) out.push(`night=${s.night}`);
  if (s.saver !== undefined) out.push(`saver=${s.saver}`);
  if (s.days !== undefined) out.push(`days=${s.days}`);
  if (s.hide !== undefined) out.push(`hide=${s.hide.join(',')}`);
  if (s.focus !== undefined) out.push(`focus=${s.focus}`);
  if (s.short !== undefined) out.push(`short=${s.short}`);
  if (s.long !== undefined) out.push(`long=${s.long}`);
  if (s.assist !== undefined) out.push(`assist=${s.assist}`);
  if (s.talk !== undefined) out.push(`talk=${s.talk}`);
  if (s.press !== undefined) out.push(`press=${s.press}`);
  if (s.wake !== undefined) out.push(`wake=${s.wake ? 'on' : 'off'}`);
  if (s.ota !== undefined) out.push(`ota=${clean(s.ota)}`);
  if (s.cards) out.push(`cards=${s.cards}`);
  if (s.groups !== undefined) for (const g of s.groups) out.push(`group=${clean(g.key)}|${clean(g.name)}`);
  if (s.stations !== undefined) for (const st of s.stations) out.push(`station=${st.group}|${clean(st.name)}|${clean(st.url)}`);
  return out.join('\n') + '\n';
}
