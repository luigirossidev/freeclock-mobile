import { Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
  IonItemDivider, IonButton, IonNote, IonRefresher, IonRefresherContent, AlertController, RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { FcWaveStatus } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

@Component({
  selector: 'app-wave-info',
  standalone: true,
  imports: [
    TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonList, IonItem, IonLabel,
    IonItemDivider, IonButton, IonNote, IonRefresher, IonRefresherContent,
  ],
  templateUrl: './wave-info.page.html',
})
export class WaveInfoPage extends WaveSettingsPage {
  status: FcWaveStatus | null = null;
  host = '';

  constructor(private alertCtrl: AlertController, private router: Router) {
    super();
  }

  protected override async onEnter() {
    this.status = this.fcwave.status$.value;
    this.host = this.fcwave.device$.value?.host ?? '';
    await this.refresh();
  }

  async refresh(ev?: RefresherCustomEvent) {
    try {
      this.status = await this.fcwave.refreshStatus();
    } catch {
      await this.toast(this.translate.instant('FCWAVE.NOT_REACHABLE'), 'danger');
    }
    ev?.target.complete();
  }

  uptime(s: number): string {
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
  }

  // La scheda torna in configurazione Bluetooth (la rete salvata resta): da "Aggiungi dispositivo" si sceglie la
  // nuova rete, poi la scheda riparte da sola.
  async setupAgain() {
    const alert = await this.alertCtrl.create({
      header: this.translate.instant('FCWAVE.SETUP_AGAIN'),
      message: this.translate.instant('FCWAVE.SETUP_AGAIN_CONFIRM'),
      buttons: [
        { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
        {
          text: this.translate.instant('COMMON.CONFIRM'), handler: async () => {
            if (await this.run(() => this.fcwave.command('setup'), 'FCWAVE.SETUP_STARTED')) {
              this.fcwave.disconnect();
              this.router.navigate(['/wizard/scan'], { replaceUrl: true });
            }
          },
        },
      ],
    });
    await alert.present();
  }
}
