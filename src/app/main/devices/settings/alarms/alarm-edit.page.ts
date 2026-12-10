import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
  IonList, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonToggle,
  IonDatetime, IonItemDivider, IonNote, IonFooter, IonButton, IonSpinner, IonIcon,
  ToastController, AlertController, NavController,
} from '@ionic/angular/standalone';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { playOutline, trashOutline } from 'ionicons/icons';
import { DeviceStoreService } from '../../../../core/services/device-store.service';
import { ALARM_MSG_MAX, AlarmConfig, MelodyItem } from '../../../../core/models/device-config.model';
import { toDisplayText } from '../../../../core/utils/display-text';
import { WEEK_ORDER } from './alarm-labels';

@Component({
  selector: 'app-alarm-edit',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
    IonList, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonToggle,
    IonDatetime, IonItemDivider, IonNote, IonFooter, IonButton, IonSpinner, IonIcon,
  ],
  templateUrl: './alarm-edit.page.html',
  styleUrl: './alarm-edit.page.scss',
})
export class AlarmEditPage {
  readonly msgMax = ALARM_MSG_MAX;
  readonly week = WEEK_ORDER;

  alarm: AlarmConfig = { id: -1, on: true, h: 7, m: 0, d: 0, mel: 0, snz: false, msg: '' };
  melodies: MelodyItem[] = [];
  timeValue = '';
  isNew = true;
  saving = false;
  previewing = false;

  constructor(
    private route: ActivatedRoute,
    private nav: NavController,
    private store: DeviceStoreService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController,
    private translate: TranslateService,
  ) {
    addIcons({ playOutline, trashOutline });
  }

  async ionViewWillEnter() {
    const param = this.route.snapshot.paramMap.get('alarmId');
    const existing = this.store.alarms$.value.find(a => String(a.id) === param);
    this.isNew = !existing;
    if (existing) this.alarm = { ...existing };
    this.timeValue = this.toIso(this.alarm.h, this.alarm.m);
    this.melodies = await this.store.loadMelodies();
    if (this.isNew && this.melodies.length) this.alarm.mel = this.melodies[0].i;
  }

  // ion-datetime lavora con valori ISO: la data e' fissa, conta solo l'ora
  private toIso(h: number, m: number): string {
    return `2024-01-01T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
  }

  onTimeChange(event: CustomEvent) {
    const value = String(event.detail.value ?? '');
    const match = value.match(/T(\d{2}):(\d{2})/);
    if (match) {
      this.alarm.h = Number(match[1]);
      this.alarm.m = Number(match[2]);
    }
  }

  isDaySelected(day: number): boolean {
    return (this.alarm.d & (1 << day)) !== 0;
  }

  toggleDay(day: number) {
    this.alarm.d ^= (1 << day);
  }

  onMessageInput() {
    // Il display mostra solo ASCII: si convertono gli accenti mentre si scrive
    this.alarm.msg = toDisplayText(this.alarm.msg ?? '', this.msgMax);
  }

  async preview() {
    this.previewing = true;
    try {
      await this.store.writeMelody({ id: this.alarm.mel, msg: this.alarm.msg.trim(), rep: 1 });
    } catch {
      await this.toast('COMMON.ERROR', 'danger');
    }
    this.previewing = false;
  }

  async save() {
    this.saving = true;
    try {
      await this.store.saveAlarm({ ...this.alarm, msg: toDisplayText(this.alarm.msg.trim(), this.msgMax) });
      await this.toast('ALARMS.SAVED', 'success');
      this.nav.back();
    } catch {
      await this.toast('COMMON.ERROR', 'danger');
    }
    this.saving = false;
  }

  async confirmDelete() {
    const alert = await this.alertCtrl.create({
      header: this.translate.instant('ALARMS.DELETE'),
      message: this.translate.instant('ALARMS.CONFIRM_DELETE'),
      buttons: [
        { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
        { text: this.translate.instant('ALARMS.DELETE'), role: 'destructive', handler: () => { this.delete(); } },
      ],
    });
    await alert.present();
  }

  private async delete() {
    this.saving = true;
    try {
      await this.store.deleteAlarm(this.alarm.id);
      this.nav.back();
    } catch {
      await this.toast('COMMON.ERROR', 'danger');
    }
    this.saving = false;
  }

  private async toast(key: string, color: string) {
    const t = await this.toastCtrl.create({
      message: this.translate.instant(key), duration: 1500, position: 'bottom', color,
    });
    await t.present();
  }
}
