/** Lingue dell'interfaccia dell'app (file in assets/i18n) */
export type AppLanguage = 'it' | 'en' | 'es';

export const APP_LANGUAGES: AppLanguage[] = ['it', 'en', 'es'];

/** Lingua dell'app in base a quella del telefono: inglese se non supportata */
export function appLanguageFor(phoneLang: string | undefined): AppLanguage {
  const code = (phoneLang ?? '').toLowerCase().slice(0, 2);
  return (APP_LANGUAGES as string[]).includes(code) ? code as AppLanguage : 'en';
}

/**
 * Lingua da chiedere al server FreeClock (news, note di rilascio firmware),
 * che ha contenuti solo in italiano e inglese: per le altre lingue l'inglese.
 */
export function serverLanguageFor(appLang: string | undefined): 'it' | 'en' {
  return appLang === 'it' ? 'it' : 'en';
}
