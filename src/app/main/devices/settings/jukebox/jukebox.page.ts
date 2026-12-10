import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
  IonList, IonItem, IonInput, IonSelect, IonSelectOption,
  IonFooter, IonButton, IonSpinner, IonNote, ToastController,
} from '@ionic/angular/standalone';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DeviceStoreService } from '../../../../core/services/device-store.service';
import { MelodyItem } from '../../../../core/models/device-config.model';


@Component({
  selector: 'app-jukebox',
  standalone: true,
  imports: [
    FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
    IonList, IonItem, IonInput, IonSelect, IonSelectOption,
    IonFooter, IonButton, IonSpinner, IonNote,
  ],
  templateUrl: './jukebox.page.html',
})
export class JukeboxPage {
  melodies: MelodyItem[] = [];
  selectedId = 0;
  message = '';
  repeatCount = 1;
  sending = false;
  loading = false;

  constructor(
    private store: DeviceStoreService,
    private toastCtrl: ToastController,
    private translate: TranslateService,
  ) {}

  async ionViewWillEnter() {
    this.loading = true;
    this.melodies = await this.store.loadMelodies();
    this.selectedId = this.melodies[0].i;
    this.loading = false;
  }

  async play() {
    const rep = Math.min(1000, Math.max(1, Math.round(this.repeatCount)));
    this.sending = true;
    try {
      await this.store.writeMelody({ id: this.selectedId, msg: (this.message ?? '').trim(), rep });
      const toast = await this.toastCtrl.create({
        message: this.translate.instant('JUKEBOX.SENT'),
        duration: 1500,
        position: 'bottom',
        color: 'success',
      });
      await toast.present();
    } catch {
      const toast = await this.toastCtrl.create({
        message: this.translate.instant('COMMON.ERROR'),
        duration: 2000,
        position: 'bottom',
        color: 'danger',
      });
      await toast.present();
    }
    this.sending = false;
  }
}
