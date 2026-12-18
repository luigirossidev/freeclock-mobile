import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonFooter,
  IonButton, IonSpinner, IonInput, IonNote,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { WaveSettingsPage } from '../wave-base';

@Component({
  selector: 'app-wave-focus',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonFooter,
    IonButton, IonSpinner, IonInput, IonNote,
  ],
  templateUrl: './wave-focus.page.html',
})
export class WaveFocusPage extends WaveSettingsPage {
  send() {
    if (!this.draft) return;
    const clamp = (v: number, lo: number, hi: number, def: number) => Math.min(hi, Math.max(lo, Math.round(Number(v) || def)));
    this.draft.focus = clamp(this.draft.focus, 1, 180, 25);
    this.draft.short = clamp(this.draft.short, 1, 60, 5);
    this.draft.long = clamp(this.draft.long, 1, 120, 15);
    this.save(['focus', 'short', 'long']);
  }
}
