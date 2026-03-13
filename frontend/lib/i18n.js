import EnglishTranslation from '@/Languages/EnglishLanguage';
import SwedenTranslation from '@/Languages/SwedishLanguage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const STORAGE_KEY = 'lomex_lang';

function getStoredLanguage() {
  if (typeof window === 'undefined') return undefined;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'sv' || stored === 'en') return stored;
  } catch {}
  return undefined;
}

i18n
  .use(initReactI18next)
  .init({
    lng: getStoredLanguage() || 'sv',
    fallbackLng: 'sv',
    interpolation: {
      escapeValue: false,
    },
    resources: {
      sv: {
        translation: SwedenTranslation,
      },
      en: {
        translation: EnglishTranslation,
      },
    },
  });

i18n.on('languageChanged', (lng) => {
  try {
    const code = (lng || '').slice(0, 2);
    if (code === 'sv' || code === 'en') {
      localStorage.setItem(STORAGE_KEY, code);
    }
  } catch {}
  });
export default i18n;