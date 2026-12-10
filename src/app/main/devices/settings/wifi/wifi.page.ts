import { Component, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
  IonList, IonItem, IonLabel, IonIcon, IonInput, IonInputPasswordToggle, IonButton, IonSpinner,
  ToastController,
} from '@ionic/angular/standalone';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { wifiOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { BleService } from '../../../../core/services/ble.service';
import { DeviceStoreService } from '../../../../core/services/device-store.service';
import { WifiNetwork } from '../../../../core/models/device-config.model';

const WIFI_SCAN_TIMEOUT_MS = 20000;

@Component({
  selector: 'app-wifi',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    IonContent, IonHeader, IonToolbar, IonTitle, IonBackButton, IonButtons,
    IonList, IonItem, IonLabel, IonIcon, IonInput, IonInputPasswordToggle, IonButton, IonSpinner,
  ],
  templateUrl: './wifi.page.html',
  styles: [`
    ion-item.selected {
      --background: rgba(var(--ion-color-primary-rgb), 0.08);
    }
    .selected-form {
      padding: 0 0 0.75rem 1rem;
      border-left: 3px solid var(--ion-color-primary);
      margin-bottom: 0.5rem;
    }
    .scan-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 3rem 2rem;
      opacity: 0.85;

      ion-spinner {
        width: 3.5rem;
        height: 3.5rem;
        margin-bottom: 1rem;
      }

      ion-icon {
        font-size: 4.5rem;
        margin-bottom: 1rem;
      }

      h2 {
        font-size: 1.25rem;
        font-weight: 600;
        margin: 0 0 0.5rem;
      }

      p {
        font-size: 0.95rem;
        color: var(--ion-color-medium);
        max-width: 280px;
        line-height: 1.5;
      }
    }
  `],
})
export class WifiPage implements OnDestroy {
  currentSsid = '';
  scanning = false;
  manualEntry = false;
  manualSsid = '';
  private scanTimer?: ReturnType<typeof setTimeout>;
  scanDone = false;
  saving = false;
  networks: WifiNetwork[] = [];
  selectedNetwork: WifiNetwork | null = null;
  @ViewChild('pwd') pwdInput?: IonInput;
  password = '';
  private subs: Subscription[] = [];

  constructor(
    private ble: BleService,
    private store: DeviceStoreService,
    private toastCtrl: ToastController,
    private translate: TranslateService,
  ) {
    addIcons({ wifiOutline });
  }

  ionViewWillEnter() {
    this.scanDone = false;
    this.subs.push(
      this.store.status$.subscribe(s => { if (s) this.currentSsid = s.ssid; }),
      this.ble.wifiScanResults$.subscribe(result => {
        this.clearScanTimer();
        this.networks = (result?.n ?? []).sort((a, b) => b.r - a.r);
        this.scanning = false;
        this.scanDone = true;
      }),
    );
  }

  ionViewWillLeave() {
    this.subs.forEach(s => s.unsubscribe());
    this.subs = [];
  }

  ngOnDestroy() {
    this.clearScanTimer();
    this.subs.forEach(s => s.unsubscribe());
  }

  async scanNetworks() {
    this.scanning = true;
    this.networks = [];
    this.selectedNetwork = null;
    this.clearScanTimer();
    // Se la risposta non arriva (BLE perso, notifica malformata) non restare in attesa per sempre
    this.scanTimer = setTimeout(() => {
      this.scanning = false;
      this.scanDone = true;
    }, WIFI_SCAN_TIMEOUT_MS);
    try {
      await this.ble.triggerWifiScan();
    } catch (e) {
      console.warn('WiFi scan trigger failed', e);
      this.clearScanTimer();
      this.scanning = false;
      this.scanDone = true;
    }
  }

  private clearScanTimer() {
    if (this.scanTimer) {
      clearTimeout(this.scanTimer);
      this.scanTimer = undefined;
    }
  }

  selectNetwork(net: WifiNetwork) {
    this.selectedNetwork = net;
    this.manualEntry = false;
    this.password = '';
    // Il campo password compare sotto la rete scelta: focus diretto, tastiera pronta
    if (net.e !== 'OPEN') setTimeout(() => this.pwdInput?.setFocus(), 150);
  }

  /** Rete nascosta o non presente in elenco: SSID inserito a mano */
  enterManually() {
    this.manualEntry = true;
    this.manualSsid = '';
    this.selectedNetwork = { s: '', r: 0, e: '' };
    this.password = '';
  }

  cancelSelection() {
    this.manualEntry = false;
    this.selectedNetwork = null;
    this.password = '';
  }

  get targetSsid(): string {
    return this.manualEntry ? this.manualSsid.trim() : (this.selectedNetwork?.s ?? '');
  }

  async saveWifi() {
    if (!this.selectedNetwork || !this.targetSsid) return;
    this.saving = true;
    try {
      const ssid = this.targetSsid;
      await this.store.updateWifi(ssid, this.password);
      const toast = await this.toastCtrl.create({ message: this.translate.instant('COMMON.SUCCESS'), duration: 1500, position: 'bottom', color: 'success' });
      await toast.present();
      this.selectedNetwork = null;
      this.manualEntry = false;
      this.networks = [];
    } catch {
      const toast = await this.toastCtrl.create({ message: this.translate.instant('COMMON.ERROR'), duration: 2000, position: 'bottom', color: 'danger' });
      await toast.present();
    }
    this.saving = false;
  }
}
