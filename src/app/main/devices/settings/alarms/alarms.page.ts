import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
  IonList, IonItem, IonLabel, IonToggle, IonIcon, IonFooter, IonButton, IonSpinner,
  ToastController,
} from '@ionic/angular/standalone';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { alarmOutline, informationCircleOutline, warningOutline, addOutline } from 'ionicons/icons';
import { DeviceStoreService } from '../../../../core/services/device-store.service';
import { AlarmConfig, DeviceStatus, MelodyItem } from '../../../../core/models/device-config.model';
import { alarmDaysLabel, alarmTime, melodyName } from './alarm-labels';

@Component({
  selector: 'app-alarms',
  standalone: true,
  imports: [
    TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
    IonList, IonItem, IonLabel, IonToggle, IonIcon, IonFooter, IonButton, IonSpinner,
  ],
  templateUrl: './alarms.page.html',
  styleUrl: './alarms.page.scss',
})
export class AlarmsPage {
  alarms: AlarmConfig[] = [];
  melodies: MelodyItem[] = [];
  status: DeviceStatus | null = null;
  max = 0;
  loading = false;
  busy = false;

  constructor(
    private store: DeviceStoreService,
    private route: ActivatedRoute,
    private router: Router,
    private toastCtrl: ToastController,
    private translate: TranslateService,
  ) {
    addIcons({ alarmOutline, informationCircleOutline, warningOutline, addOutline });
  }

  async ionViewWillEnter() {
    this.loading = true;
    try {
      this.status = await this.store.refreshStatus();
      this.max = this.store.alarmMax;
      if (!this.melodies.length) this.melodies = await this.store.loadMelodies();
      this.alarms = await this.store.readAlarms();
    } catch {
      await this.toast('COMMON.ERROR', 'danger');
    }
    this.loading = false;
  }

  /** Ora del FreeClock non sincronizzata: le sveglie non suonano */
  get timeNotSynced(): boolean {
    return this.status?.timeOk === false;
  }

  get canAdd(): boolean {
    return this.alarms.length < this.max;
  }

  time(a: AlarmConfig) { return alarmTime(a); }
  days(a: AlarmConfig) { return alarmDaysLabel(a.d, this.translate); }
  melody(a: AlarmConfig) { return melodyName(a.mel, this.melodies); }

  edit(a: AlarmConfig) {
    this.router.navigate([String(a.id)], { relativeTo: this.route });
  }

  add() {
    if (!this.canAdd) return;
    this.router.navigate(['new'], { relativeTo: this.route });
  }

  async toggle(a: AlarmConfig, event: CustomEvent) {
    const on = !!event.detail.checked;
    if (on === a.on) return;
    this.busy = true;
    try {
      await this.store.saveAlarm({ ...a, on });
      this.alarms = this.store.alarms$.value;
    } catch {
      await this.toast('COMMON.ERROR', 'danger');
    }
    this.busy = false;
  }

  private async toast(key: string, color: string) {
    const t = await this.toastCtrl.create({
      message: this.translate.instant(key), duration: 2000, position: 'bottom', color,
    });
    await t.present();
  }
}
