import { Directive, inject } from '@angular/core';
import { ToastController } from '@ionic/angular/standalone';
import { TranslateService } from '@ngx-translate/core';
import { FcWaveSettings } from '../../../../core/models/fcwave.model';
import { FcWaveError, FcWaveService } from '../../../../core/services/fcwave.service';

// Base delle pagine FreeClock Wave: una bozza delle impostazioni (copia di quelle lette dalla scheda), salvata
// mandando solo le chiavi della pagina.
@Directive()
export abstract class WaveSettingsPage {
  protected readonly fcwave = inject(FcWaveService);
  private readonly toastCtrl = inject(ToastController);
  protected readonly translate = inject(TranslateService);

  draft: FcWaveSettings | null = null;
  saving = false;

  ionViewWillEnter() {
    const s = this.fcwave.settings$.value;
    this.draft = s ? structuredClone(s) : null;
    this.onEnter();
  }

  protected onEnter(): void {}

  protected async save(keys: (keyof FcWaveSettings)[]): Promise<boolean> {
    if (!this.draft) return false;
    const changes: Partial<FcWaveSettings> = {};
    for (const k of keys) (changes as any)[k] = this.draft[k];
    return this.run(() => this.fcwave.saveSettings(changes));
  }

  /** Esegue un'azione verso la scheda con spinner e messaggio di esito. */
  protected async run(action: () => Promise<unknown>, okMessage = 'COMMON.SUCCESS'): Promise<boolean> {
    this.saving = true;
    let ok = true;
    try {
      await action();
      await this.toast(this.translate.instant(okMessage), 'success');
    } catch (e) {
      ok = false;
      const msg = e instanceof FcWaveError && e.code === 'rejected' ? e.message : this.translate.instant('FCWAVE.NOT_REACHABLE');
      await this.toast(msg, 'danger');
    }
    this.saving = false;
    return ok;
  }

  protected async toast(message: string, color: 'success' | 'danger') {
    const t = await this.toastCtrl.create({ message, duration: color === 'success' ? 1500 : 3000, position: 'bottom', color });
    await t.present();
  }
}
