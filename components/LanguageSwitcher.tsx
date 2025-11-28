import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

const LanguageSwitcher = () => {
    const { i18n } = useTranslation();

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'ar' : 'en';
        i18n.changeLanguage(newLang);
    };

    return (
        <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all"
            title={i18n.language === 'en' ? 'Switch to Arabic' : 'Switch to English'}
        >
            <Globe size={14} className="md:w-4 md:h-4" />
            <span className="hidden md:inline">{i18n.language === 'en' ? 'العربية' : 'English'}</span>
            <span className="md:hidden">{i18n.language === 'en' ? 'ع' : 'EN'}</span>
        </button>
    );
};

export default LanguageSwitcher;
