import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import ar from './locales/ar.json';

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            en: {
                translation: en
            },
            ar: {
                translation: ar
            }
        },
        lng: 'en', // Force default to English on initial load if no detection
        fallbackLng: 'en',
        detection: {
            order: ['localStorage'], // Only look at local storage
            caches: ['localStorage'], // Only cache to local storage
        },
        interpolation: {
            escapeValue: false // react already safes from xss
        }
    });

// Update the HTML dir attribute when language changes
i18n.on('languageChanged', (lng) => {
    document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lng;
});

export default i18n;
