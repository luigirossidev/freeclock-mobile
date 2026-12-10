import { Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { IonApp, IonRouterOutlet, AlertController, Platform } from '@ionic/angular/standalone';
import { TranslateService } from '@ngx-translate/core';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { PushNotificationService } from './core/services/push-notification.service';
import { appLanguageFor } from './core/constants/app-languages';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent implements OnDestroy {
  constructor(
    private translate: TranslateService,
    private alertCtrl: AlertController,
    private platform: Platform,
    private router: Router,
    private pushNotification: PushNotificationService,
  ) {
    this.translate.use(appLanguageFor(this.translate.getBrowserLang()));

    const applyTheme = (theme: 'light' | 'dark') => {
      document.body.classList.toggle('ion-palette-dark', theme === 'dark');
    };
    applyTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    if (!Capacitor.isNativePlatform()) {
      (window as any).setLang = (lang: string) => {
        this.translate.use(lang);
        console.log(`Language set to: ${lang}`);
      };
      (window as any).setTheme = (theme: 'light' | 'dark') => {
        applyTheme(theme);
        console.log(`Theme set to: ${theme}`);
      };
      console.log('%c🎛 Dev tools available:', 'font-weight:bold', 'setLang("en") | setLang("it") | setLang("es") — setTheme("light") | setTheme("dark")');
    }

    if (Capacitor.isNativePlatform()) {
      // Il listener (anche vuoto) disattiva il comportamento nativo di Capacitor
      // (goBack del WebView / uscita) e lascia la gestione alla catena di Ionic.
      App.addListener('backButton', () => {});
      // Il NavController di Ionic (priorità 0) fa pop e passa comunque al gestore
      // successivo: annotiamo l'URL prima (priorità 1) e chiediamo di uscire
      // solo se, dopo il tentativo di tornare indietro, la pagina non è cambiata
      // (dalla radice di Dispositivi/Info si va prima alla Home).
      let urlBeforeBack = '';
      this.platform.backButton.subscribeWithPriority(1, (processNextHandler) => {
        urlBeforeBack = this.router.url;
        processNextHandler();
      });
      this.platform.backButton.subscribeWithPriority(-1, () => {
        setTimeout(() => {
          if (this.router.url !== urlBeforeBack) return;
          const path = this.router.url.split(/[?#]/)[0];
          // Dalla radice di un'altra tab si torna prima alla Home
          if (path === '/main/devices' || path === '/main/info') {
            this.router.navigateByUrl('/main/home');
          } else {
            this.confirmExit();
          }
        }, 300);
      });
      this.pushNotification.initialize();
    }
  }

  private exitAlertOpen = false;

  private async confirmExit(): Promise<void> {
    if (this.exitAlertOpen) return;
    this.exitAlertOpen = true;
    const alert = await this.alertCtrl.create({
      header: this.translate.instant('COMMON.EXIT_TITLE'),
      message: this.translate.instant('COMMON.EXIT_MESSAGE'),
      buttons: [
        { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
        { text: this.translate.instant('COMMON.EXIT'), handler: () => App.exitApp() },
      ],
    });
    alert.onDidDismiss().then(() => (this.exitAlertOpen = false));
    await alert.present();
  }

  ngOnDestroy() {
    if (Capacitor.isNativePlatform()) {
      App.removeAllListeners();
      this.pushNotification.removeListeners();
    }
  }
}
