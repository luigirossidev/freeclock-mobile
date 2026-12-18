import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
  IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonToggle, IonInput, IonNote, IonChip,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { FcWaveRepeat } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

// Sveglia: ora, acceso/spento e ritmo sono comandi del gadget (/cmd alarm), i giorni sono un'impostazione (days).
@Component({
  selector: 'app-wave-alarm',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
    IonItemDivider, IonFooter, IonButton, IonSpinner, IonSegment, IonSegmentButton, IonToggle, IonInput, IonNote, IonChip,
  ],
  templateUrl: './wave-alarm.page.html',
})
export class WaveAlarmPage extends WaveSettingsPage {
  readonly dayKeys = ['1', '2', '3', '4', '5', '6', '7'];  // 1 = lunedi'
  loaded = false;
  time = '07:00';
  on = false;
  repeat: FcWaveRepeat = 'daily';

  protected override async onEnter() {
    this.loaded = false;
    try {
      const st = await this.fcwave.state();
      this.time = st.alarm;
      this.on = st.alarm_on;
      this.repeat = st.alarm_repeat;
      this.loaded = true;
    } catch {
      await this.toast(this.translate.instant('FCWAVE.NOT_REACHABLE'), 'danger');
    }
  }

  hasDay(d: string): boolean {
    return !!this.draft?.days.includes(d);
  }

  toggleDay(d: string) {
    if (!this.draft) return;
    const set = new Set(this.draft.days.split(''));
    set.has(d) ? set.delete(d) : set.add(d);
    this.draft.days = [...set].sort().join('');
  }

  async send() {
    if (!this.draft) return;
    if (this.repeat === 'days' && !this.draft.days) {
      await this.toast(this.translate.instant('FCWAVE.ALARM_PICK_DAYS'), 'danger');
      return;
    }
    const days = this.draft.days;
    await this.run(async () => {
      await this.fcwave.saveSettings({ days });
      await this.fcwave.command('alarm', this.time);         // ora (accende)
      await this.fcwave.command('alarm', this.repeat);       // ritmo (accende)
      if (!this.on) await this.fcwave.command('alarm', 'off');
    });
  }
}
