import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
  IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonToggle, IonInput, IonNote,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { FCWAVE_DEFAULT_OTA } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

@Component({
  selector: 'app-wave-assistant',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
    IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonToggle, IonInput, IonNote,
  ],
  templateUrl: './wave-assistant.page.html',
})
export class WaveAssistantPage extends WaveSettingsPage {
  defaultServer() {
    if (this.draft) this.draft.ota = FCWAVE_DEFAULT_OTA;
  }

  async send() {
    if (!this.draft) return;
    this.draft.ota = this.draft.ota.trim() || FCWAVE_DEFAULT_OTA;
    if (!/^https?:\/\//.test(this.draft.ota)) {
      await this.toast(this.translate.instant('FCWAVE.SERVER_INVALID'), 'danger');
      return;
    }
    this.save(['assist', 'talk', 'press', 'wake', 'ota']);
  }
}
