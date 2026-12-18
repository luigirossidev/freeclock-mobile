import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
  IonSearchbar, IonSpinner, IonNote, IonIcon,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { locationOutline } from 'ionicons/icons';
import { WaveSettingsPage } from '../wave-base';

interface Place {
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

// La citta' decide meteo e fuso orario della scheda: si cerca con il geocoding di Open-Meteo, lo stesso servizio
// da cui la scheda prende il meteo.
@Component({
  selector: 'app-wave-location',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
    IonSearchbar, IonSpinner, IonNote, IonIcon,
  ],
  templateUrl: './wave-location.page.html',
})
export class WaveLocationPage extends WaveSettingsPage {
  query = '';
  searching = false;
  results: Place[] = [];
  searched = false;

  constructor() {
    super();
    addIcons({ locationOutline });
  }

  async search() {
    const q = this.query.trim();
    if (!q || !this.draft) return;
    this.searching = true;
    this.searched = false;
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=${this.draft.lang}&name=${encodeURIComponent(q)}`);
      this.results = ((await r.json()).results ?? []) as Place[];
    } catch {
      this.results = [];
    }
    this.searching = false;
    this.searched = true;
  }

  where(p: Place): string {
    return [p.admin1, p.country].filter(Boolean).join(', ');
  }

  async pick(p: Place) {
    if (!this.draft) return;
    this.draft.city = p.admin1 && p.admin1 !== p.name ? `${p.name}, ${p.admin1}` : p.name;
    this.draft.lat = p.latitude;
    this.draft.lon = p.longitude;
    if (await this.save(['city', 'lat', 'lon'])) {
      this.results = [];
      this.query = '';
      this.searched = false;
    }
  }
}
