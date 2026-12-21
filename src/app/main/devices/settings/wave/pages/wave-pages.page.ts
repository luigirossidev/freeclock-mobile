import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonFooter,
  IonButton, IonSpinner, IonToggle, IonNote, IonLabel, IonItemDivider,
  IonSegment, IonSegmentButton,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { FCWAVE_PAGES } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

@Component({
  selector: 'app-wave-pages',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonFooter,
    IonButton, IonSpinner, IonToggle, IonNote, IonLabel, IonItemDivider,
    IonSegment, IonSegmentButton,
  ],
  templateUrl: './wave-pages.page.html',
})
export class WavePagesPage extends WaveSettingsPage {
  readonly pages = FCWAVE_PAGES;

  shown(key: string): boolean {
    return !this.draft?.hide.includes(key);
  }

  setShown(key: string, on: boolean) {
    if (!this.draft) return;
    const hide = new Set(this.draft.hide);
    on ? hide.delete(key) : hide.add(key);
    this.draft.hide = FCWAVE_PAGES.map(p => p.key).filter(k => hide.has(k));  // nell'ordine del giro
  }

  send() {
    this.save(['hide', 'cards']);
  }
}
