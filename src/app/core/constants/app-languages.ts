/** Lingue dell'interfaccia dell'app (file in assets/i18n) */
export type AppLanguage = 'it' | 'en' | 'es';

export const APP_LANGUAGES: AppLanguage[] = ['it', 'en', 'es'];

/** Lingua dell'app in base a quella del telefono: inglese se non supportata */
export function appLanguageFor(phoneLang: string | undefined): AppLanguage {
  const code = (phoneLang ?? '').toLowerCase().slice(0, 2);
  return (APP_LANGUAGES as string[]).includes(code) ? code as AppLanguage : 'en';
}
