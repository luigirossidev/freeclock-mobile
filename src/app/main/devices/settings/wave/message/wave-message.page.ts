import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonFooter,
  IonButton, IonSpinner, IonInput, IonTextarea, IonSelect, IonSelectOption, IonNote,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { WaveSettingsPage } from '../wave-base';

export const WAVE_MESSAGE_MAX = 200;

@Component({
  selector: 'app-wave-message',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonFooter,
    IonButton, IonSpinner, IonInput, IonTextarea, IonSelect, IonSelectOption, IonNote,
  ],
  templateUrl: './wave-message.page.html',
})
export class WaveMessagePage extends WaveSettingsPage {
  readonly maxLength = WAVE_MESSAGE_MAX;
  // Seconds on screen; 0 = until the screen is tapped
  readonly durations = [0, 60, 300, 1800];

  title = '';
  text = '';
  ttl = 0;

  get canSend(): boolean {
    return !this.saving && this.text.trim().length > 0;
  }

  send() {
    if (!this.canSend) return;
    this.run(() => this.fcwave.sendText(this.text.trim(), this.title.trim(), this.ttl), 'FCWAVE.MESSAGE_SENT');
  }
}
