import React from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Truck, Users, Calendar, BarChart3, Smartphone, CheckCircle } from 'lucide-react';

const About = () => {
    const { t } = useTranslation();

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <div className="text-center mb-12">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{t('aboutPage.title')}</h1>
                <p className="text-sm text-gray-500 mb-4">{t('aboutPage.copyright')}</p>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    {t('aboutPage.subtitle')}
                </p>
            </div>

            <div className="space-y-12">
                {/* Authentication & User Management */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
                            <Shield size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">{t('aboutPage.auth.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.auth.secureLogin')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.auth.roleBased')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.auth.profile')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Route Management */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                            <Truck size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">{t('aboutPage.routes.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.routes.create')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.routes.routes')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.routes.track')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.routes.calendar')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.routes.media')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Customer Management */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
                            <Users size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">{t('aboutPage.customers.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.customers.database')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.customers.search')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.customers.mapping')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Reporting */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-rose-100 text-rose-600 rounded-xl">
                            <BarChart3 size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">{t('aboutPage.reports.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.reports.status')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.reports.performance')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.reports.export')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.reports.history')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Mobile First */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-teal-100 text-teal-600 rounded-xl">
                            <Smartphone size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">{t('aboutPage.mobile.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.mobile.responsive')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.mobile.touch')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.mobile.sync')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* App Status */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-cyan-100 text-cyan-600 rounded-xl">
                            <BarChart3 size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">{t('aboutPage.system.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.system.health')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.system.issues')}</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span>{t('aboutPage.system.loginHistory')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>
            </div >

            <div className="mt-12 text-center text-gray-400 text-sm">
                <p>{t('aboutPage.footer')}</p>
            </div>
        </div >
    );
};

export default About;
