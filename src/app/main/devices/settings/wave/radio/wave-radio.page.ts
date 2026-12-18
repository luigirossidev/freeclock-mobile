import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
  IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonInput, IonNote, IonIcon,
  IonReorderGroup, IonReorder, IonSearchbar, AlertController, ItemReorderEventDetail,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { add, play, stop, trashOutline, createOutline, chevronBack, chevronForward, searchOutline, linkOutline } from 'ionicons/icons';
import { FCWAVE_MAX_GROUPS, FCWAVE_MAX_STATIONS, FcWaveStation } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

interface Found {
  name: string;
  url: string;
  meta: string;
}

// Radio: gruppi (un pulsante ciascuno sulla scheda, max 7) e stazioni (max 60). Si modifica una bozza, poi si
// manda tutta la lista insieme (le righe group/station sulla scheda sostituiscono le liste intere).
@Component({
  selector: 'app-wave-radio',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
    IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonInput, IonNote, IonIcon,
    IonReorderGroup, IonReorder, IonSearchbar,
  ],
  templateUrl: './wave-radio.page.html',
})
export class WaveRadioPage extends WaveSettingsPage {
  group = 0;
  query = '';
  searching = false;
  searched = false;
  found: Found[] = [];
  playing = '';

  constructor(private alertCtrl: AlertController) {
    super();
    addIcons({ add, play, stop, trashOutline, createOutline, chevronBack, chevronForward, searchOutline, linkOutline });
  }

  protected override onEnter() {
    this.group = 0;
  }

  get stations(): FcWaveStation[] {
    return this.draft?.stations.filter(s => s.group === this.group) ?? [];
  }

  get canAddGroup(): boolean {
    return (this.draft?.groups.length ?? 0) < FCWAVE_MAX_GROUPS;
  }

  get canAddStation(): boolean {
    return (this.draft?.stations.length ?? 0) < FCWAVE_MAX_STATIONS && (this.draft?.groups.length ?? 0) > 0;
  }

  // --- gruppi ---

  addGroup() {
    if (!this.draft || !this.canAddGroup) return;
    this.draft.groups.push({ key: 'NEW', name: this.translate.instant('FCWAVE.NEW_GROUP') });
    this.group = this.draft.groups.length - 1;
  }

  moveGroup(dir: -1 | 1) {
    if (!this.draft) return;
    const a = this.group, b = a + dir;
    if (b < 0 || b >= this.draft.groups.length) return;
    [this.draft.groups[a], this.draft.groups[b]] = [this.draft.groups[b], this.draft.groups[a]];
    for (const s of this.draft.stations) s.group = s.group === a ? b : s.group === b ? a : s.group;
    this.group = b;
  }

  async deleteGroup() {
    if (!this.draft || this.draft.groups.length <= 1) return;
    const alert = await this.alertCtrl.create({
      header: this.translate.instant('FCWAVE.DELETE_GROUP'),
      message: this.translate.instant('FCWAVE.DELETE_GROUP_CONFIRM', { n: this.stations.length }),
      buttons: [
        { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
        {
          text: this.translate.instant('COMMON.CONFIRM'), handler: () => {
            const d = this.draft!, g = this.group;
            d.groups.splice(g, 1);
            d.stations = d.stations.filter(s => s.group !== g).map(s => ({ ...s, group: s.group > g ? s.group - 1 : s.group }));
            this.group = Math.max(0, g - 1);
          },
        },
      ],
    });
    await alert.present();
  }

  // --- stazioni ---

  reorder(ev: CustomEvent<ItemReorderEventDetail>) {
    if (!this.draft) return;
    const mine = ev.detail.complete(this.stations) as FcWaveStation[];
    // la lista della scheda: gruppo per gruppo, nell'ordine dei gruppi
    const rest = this.draft.stations.filter(s => s.group !== this.group);
    this.draft.stations = [...rest, ...mine].sort((a, b) => a.group - b.group);
  }

  private addStation(name: string, url: string) {
    if (!this.draft || !this.canAddStation) return;
    this.draft.stations.push({ group: this.group, name: name.trim().slice(0, 16) || 'STATION', url: url.trim() });
    this.draft.stations.sort((a, b) => a.group - b.group);
  }

  removeStation(st: FcWaveStation) {
    if (!this.draft) return;
    this.draft.stations = this.draft.stations.filter(s => s !== st);
  }

  async editStation(st?: FcWaveStation) {
    const alert = await this.alertCtrl.create({
      header: this.translate.instant(st ? 'FCWAVE.EDIT_STATION' : 'FCWAVE.ADD_BY_URL'),
      inputs: [
        { name: 'name', type: 'text', value: st?.name ?? '', placeholder: this.translate.instant('FCWAVE.STATION_NAME'), attributes: { maxlength: 16 } },
        { name: 'url', type: 'url', value: st?.url ?? '', placeholder: 'http://…mp3' },
      ],
      buttons: [
        { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
        {
          text: this.translate.instant('COMMON.SAVE'), handler: (v: { name: string; url: string }) => {
            if (!/^https?:\/\//.test(v.url.trim())) {
              this.toast(this.translate.instant('FCWAVE.URL_INVALID'), 'danger');
              return false;
            }
            if (st) {
              st.name = v.name.trim().slice(0, 16) || st.name;
              st.url = v.url.trim();
            } else {
              this.addStation(v.name, v.url);
            }
            return true;
          },
        },
      ],
    });
    await alert.present();
  }

  async test(url: string) {
    this.playing = url;
    await this.run(() => this.fcwave.command('radiotest', url), 'FCWAVE.TESTING');
  }

  async stopTest() {
    this.playing = '';
    await this.run(() => this.fcwave.command('radio', 'stop'), 'FCWAVE.STOPPED');
  }

  // --- ricerca su Radio Browser, come la pagina della scheda: solo MP3 e AAC (o formato ignoto, da provare) ---

  async search() {
    const q = this.query.trim();
    if (!q) return;
    this.searching = true;
    this.searched = false;
    const base = 'https://all.api.radio-browser.info/json/stations/search?hidebroken=true&order=votes&reverse=true&limit=40&';
    const lists = await Promise.all(['name', 'tag', 'country'].map(f =>
      fetch(base + f + '=' + encodeURIComponent(q)).then(r => r.json()).catch(() => [])));
    const seen = new Set<string>();
    const out: Found[] = [];
    for (const arr of lists) for (const s of arr as any[]) {
      const codec = String(s.codec || '').toUpperCase();
      const unknown = !codec || codec === 'UNKNOWN';
      if (!(unknown || codec === 'MP3' || codec.startsWith('AAC'))) continue;
      const url: string = s.url_resolved || s.url;
      if (!url || seen.has(url) || url.includes('.m3u8')) continue;
      seen.add(url);
      const meta = [s.country, unknown ? '?' : codec, s.bitrate ? `${s.bitrate} kbps` : ''].filter(Boolean).join(' · ');
      out.push({ name: String(s.name || '').trim(), url, meta });
    }
    this.found = out.slice(0, 25);
    this.searching = false;
    this.searched = true;
  }

  isAdded(url: string): boolean {
    return !!this.draft?.stations.some(s => s.url === url);
  }

  addFound(f: Found) {
    this.addStation(f.name, f.url);
  }

  send() {
    if (!this.draft) return;
    this.save(['groups', 'stations']);
  }
}
