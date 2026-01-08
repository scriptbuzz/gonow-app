import React from 'react';
import { useTranslation } from 'react-i18next';
import { X, Shield, Scale } from 'lucide-react';

interface TermsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation();

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl animate-scaleIn overflow-hidden border border-slate-200">

                {/* Header */}
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="bg-white p-2 rounded-xl shadow-sm text-indigo-600">
                            <Scale size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">{t('aboutPage.terms.title')}</h2>
                            <p className="text-xs text-gray-500 font-medium">{t('aboutPage.terms.lastUpdated')}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-sm text-gray-600 leading-relaxed custom-scrollbar">

                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 text-indigo-800 text-xs font-medium">
                        {t('aboutPage.terms.intro')}
                    </div>

                    <section>
                        <h3 className="text-base font-bold text-gray-900 mb-2">{t('aboutPage.terms.sections.license.title')}</h3>
                        <p>{t('aboutPage.terms.sections.license.content')}</p>
                    </section>

                    <section className="bg-red-50 p-4 rounded-xl border border-red-100">
                        <h3 className="text-base font-bold text-red-700 mb-2 flex items-center gap-2">
                            <Shield size={16} />
                            {t('aboutPage.terms.sections.disclaimer.title')}
                        </h3>
                        <p className="text-red-600 font-medium uppercase text-xs">{t('aboutPage.terms.sections.disclaimer.content')}</p>
                    </section>

                    <section className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <h3 className="text-base font-bold text-gray-900 mb-2">{t('aboutPage.terms.sections.liability.title')}</h3>
                        <p className="uppercase text-xs font-medium">{t('aboutPage.terms.sections.liability.content')}</p>
                    </section>

                    <section>
                        <h3 className="text-base font-bold text-gray-900 mb-2">{t('aboutPage.terms.sections.indemnification.title')}</h3>
                        <p>{t('aboutPage.terms.sections.indemnification.content')}</p>
                    </section>

                    <section>
                        <h3 className="text-base font-bold text-gray-900 mb-2">{t('aboutPage.terms.sections.modifications.title')}</h3>
                        <p>{t('aboutPage.terms.sections.modifications.content')}</p>
                    </section>

                    <section>
                        <h3 className="text-base font-bold text-gray-900 mb-2">{t('aboutPage.terms.sections.governingLaw.title')}</h3>
                        <p>{t('aboutPage.terms.sections.governingLaw.content')}</p>
                    </section>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                        {t('aboutPage.terms.agree')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TermsModal;
