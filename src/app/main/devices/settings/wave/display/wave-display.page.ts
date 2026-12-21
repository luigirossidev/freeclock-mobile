import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
  IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonSelect, IonSelectOption, IonToggle,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { FcWaveTheme } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

@Component({
  selector: 'app-wave-display',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
    IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonSelect, IonSelectOption, IonToggle,
  ],
  templateUrl: './wave-display.page.html',
})
export class WaveDisplayPage extends WaveSettingsPage {
  readonly languages = [{ code: 'it', name: 'Italiano' }, { code: 'en', name: 'English' }, { code: 'es', name: 'Español' }, { code: 'tr', name: 'Türkçe' }];
  readonly themes: { key: FcWaveTheme; name: string }[] = [
    { key: 'vfd', name: 'VFD' }, { key: 'c64', name: 'C64' }, { key: 'amiga', name: 'Amiga' }, { key: 'atari', name: 'Atari' },
  ];
  theme: FcWaveTheme | null = null;
  naturalScenes = false;

  protected override async onEnter() {
    try {
      const st = await this.fcwave.state();
      this.theme = st.theme;
      this.naturalScenes = st.natural_scenes;
    } catch {
      this.theme = null;
    }
  }

  // Tema e colori delle scene sono comandi: cambiano subito sulla scheda
  setTheme(t: FcWaveTheme) {
    this.theme = t;
    this.run(() => this.fcwave.command('theme', t));
  }

  setNatural(on: boolean) {
    this.naturalScenes = on;
    this.run(() => this.fcwave.command('theme', on ? 'natural' : 'themed'));
  }

  send() {
    this.save(['lang', 'h24', 'unit', 'night', 'saver']);
  }
}
