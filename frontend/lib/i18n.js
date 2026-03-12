import EnglishTranslation from '@/Languages/EnglishLanguage';
import SwedenTranslation from '@/Languages/SwedishLanguage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

i18n
  .use(initReactI18next)
  .init({
    lng: 'sv', // Default language (Swedish first)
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

export default i18n;