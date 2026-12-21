import { Component } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonSpinner, IonCard, IonCardHeader,
  IonCardTitle, IonCardContent, IonButton, IonNote, IonProgressBar, AlertController,
} from '@ionic/angular/standalone';
import { TranslateModule } from '@ngx-translate/core';
import { FcWaveStatus } from '../../../../../core/models/fcwave.model';
import { WaveSettingsPage } from '../wave-base';

const PORTAL_URL = 'https://freeclock.matesemakers.it';
const POLL_MS = 2000;
const START_TIMEOUT_MS = 20000;     // la scheda deve iniziare entro questo tempo
const INSTALL_TIMEOUT_MS = 600000;

interface OtaVersionResponse {
  latest: number;
  notes: string;
}

type Phase = 'checking' | 'checkFailed' | 'unsupported' | 'upToDate' | 'available' | 'installing' | 'restarting' | 'done' | 'failed';

// Aggiornamento della FreeClock Wave: versione e note dal portale come per gli altri FreeClock, avvio e avanzamento
// via Wi-Fi (POST /cmd name=update, poi il campo "update" di GET /status).
@Component({
  selector: 'app-wave-update',
  standalone: true,
  imports: [
    TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons, IonSpinner, IonCard, IonCardHeader,
    IonCardTitle, IonCardContent, IonButton, IonNote, IonProgressBar,
  ],
  templateUrl: './wave-update.page.html',
})
export class WaveUpdatePage extends WaveSettingsPage {
  phase: Phase = 'checking';
  firmware = '';
  latest = 0;
  percent = 0;
  errorKey = '';
  safeNotes: SafeHtml = '';
  private visit = 0;  // cambia a ogni ingresso e uscita: ferma le attese della visita precedente

  constructor(private alertCtrl: AlertController, private sanitizer: DomSanitizer) {
    super();
  }

  protected override async onEnter() {
    await this.check();
  }

  ionViewWillLeave() {
    this.visit++;
  }

  async check() {
    const visit = ++this.visit;
    this.phase = 'checking';
    try {
      const status = await this.fcwave.refreshStatus();
      if (visit !== this.visit) return;
      this.firmware = status.fw;
      const update = status.update;
      if (!update) {
        this.phase = 'unsupported';
        return;
      }
      if (update.state === 'installing') {  // avviato dalla scheda, o pagina riaperta durante l'installazione
        this.latest = update.latest;
        await this.follow(visit, update.release);
        return;
      }
      const lang = this.translate.currentLang ?? 'it';
      const res = await fetch(`${PORTAL_URL}/api/fw/ver_mobile?device=${status.device}&lang=${lang}`);
      const text = await res.text();
      if (visit !== this.visit) return;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (text.trim() === 'No firmware found') {
        this.phase = 'upToDate';
        return;
      }
      const data: OtaVersionResponse = JSON.parse(text);
      this.latest = data.latest;
      this.safeNotes = this.sanitizer.bypassSecurityTrustHtml(data.notes);
      this.phase = data.latest > update.release ? 'available' : 'upToDate';
    } catch {
      if (visit === this.visit) this.phase = 'checkFailed';
    }
  }

  async confirmStart() {
    const alert = await this.alertCtrl.create({
      header: this.translate.instant('UPDATE.START'),
      message: this.translate.instant('FCWAVE.UPDATE_CONFIRM'),
      buttons: [
        { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
        { text: this.translate.instant('COMMON.CONFIRM'), handler: () => { void this.start(); } },
      ],
    });
    await alert.present();
  }

  private async start() {
    const visit = ++this.visit;
    this.percent = 0;
    this.phase = 'installing';
    try {
      const before = await this.fcwave.refreshStatus();
      await this.fcwave.command('update', 'install');
      await this.follow(visit, before.update?.release ?? 0);
    } catch {
      if (visit === this.visit) this.fail('net');
    }
  }

  // Segue l'installazione fino al riavvio: la scheda non risponde per qualche secondo, poi torna con il numero nuovo.
  private async follow(visit: number, oldRelease: number) {
    this.phase = 'installing';
    const begin = Date.now();
    let started = false;
    let uptime = 0;
    while (visit === this.visit && Date.now() - begin < INSTALL_TIMEOUT_MS) {
      let status: FcWaveStatus | null = null;
      try {
        status = await this.fcwave.refreshStatus();
      } catch {
        // si sta riavviando, o la rete ha perso un colpo
      }
      if (visit !== this.visit) return;
      const update = status?.update;
      if (!status || !update) {
        if (started && this.percent >= 100) this.phase = 'restarting';
      } else if (update.release > oldRelease) {
        this.firmware = status.fw;
        this.phase = 'done';
        return;
      } else if (update.state === 'installing') {
        started = true;
        this.phase = 'installing';
        this.percent = update.percent;
      } else if (update.state === 'failed') {
        this.fail(update.reason);
        return;
      } else if (status.uptime_s < uptime || (!started && Date.now() - begin > START_TIMEOUT_MS)) {
        this.fail('');  // ripartita con la versione di prima, o mai iniziato
        return;
      } else if (started) {
        this.fail(update.reason);
        return;
      }
      if (status) uptime = status.uptime_s;
      await new Promise(resolve => setTimeout(resolve, POLL_MS));
    }
    if (visit === this.visit) this.fail('');
  }

  private fail(reason: string) {
    this.errorKey = reason === 'net' ? 'FCWAVE.UPDATE_ERR_NET'
      : reason === 'battery' ? 'FCWAVE.UPDATE_ERR_BATTERY'
      : reason === 'alarm' ? 'FCWAVE.UPDATE_ERR_ALARM'
      : 'FCWAVE.UPDATE_ERR_OTHER';
    this.phase = 'failed';
  }
}
