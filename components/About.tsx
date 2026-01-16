import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Truck, Users, Calendar, BarChart3, Smartphone, CheckCircle, Package, Cpu, Activity, Scale } from 'lucide-react';
import TermsModal from './TermsModal';

const About = () => {
    const { t } = useTranslation();
    const [showTerms, setShowTerms] = useState(false);

    return (
        <div className="page-container space-y-8 md:space-y-12">
            <div className="text-center mb-12">
                <h1 className="display-title mb-2">{t('aboutPage.title')}</h1>
                <p className="text-sm text-gray-500 mb-4">{t('aboutPage.copyright')}</p>
                <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed px-4">
                    {t('aboutPage.subtitle')}
                </p>
            </div>

            <div className="space-y-6 md:space-y-12">
                {/* Logistics Command Center */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-brand/10 text-brand rounded-xl shrink-0">
                            <Activity size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.dashboard.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.dashboard.hub')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.dashboard.analytics')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.dashboard.refresh')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Authentication & User Management */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                            <Shield size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.auth.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.auth.secureLogin')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.auth.roleBased')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.auth.profile')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Route Management */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-blue-100 text-blue-600 rounded-xl shrink-0">
                            <Truck size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.routes.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.routes.create')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.routes.routes')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.routes.track')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.routes.calendar')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.routes.media')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.routes.analysis')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Fleet Management */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                            <Truck size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.fleet.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.fleet.registry')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.fleet.maintenance')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.fleet.costs')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.fleet.reporting')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Inventory Management */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl shrink-0">
                            <Package size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.inventory.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.inventory.catalog')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.inventory.manifest')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.inventory.tracking')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Customer Management */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-amber-100 text-amber-600 rounded-xl shrink-0">
                            <Users size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.customers.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.customers.database')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.customers.search')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.customers.mapping')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.customers.bulk')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Reporting */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                            <BarChart3 size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.reports.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.reports.status')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.reports.performance')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.reports.export')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.reports.history')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Mobile First */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-teal-100 text-teal-600 rounded-xl shrink-0">
                            <Smartphone size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.mobile.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.mobile.responsive')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.mobile.touch')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.mobile.sync')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* App Status */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-cyan-100 text-cyan-600 rounded-xl shrink-0">
                            <BarChart3 size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.system.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.system.health')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.system.issues')} & Global Issue Tracking</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.system.loginHistory')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.system.seeding')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.system.recovery')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.system.security')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>
                {/* Modern Architecture */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl shrink-0">
                            <Cpu size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.architecture.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.architecture.modular')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.architecture.hooks')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.architecture.cleanCode')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.architecture.optimization')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.architecture.jspdf')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Quality Assurance */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6">
                        <div className="p-3 bg-purple-100 text-purple-600 rounded-xl shrink-0">
                            <CheckCircle size={24} />
                        </div>
                        <div>
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3 md:mb-4">{t('aboutPage.testing.title')}</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.testing.unit')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.testing.e2e')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.testing.coverage')}</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span className="leading-relaxed">{t('aboutPage.testing.crossPlatform')}</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Legal & Compliance */}
                <section className="bg-white rounded-2xl p-5 md:p-8 shadow-sm border border-gray-100 cursor-pointer hover:border-indigo-200 transition-colors group" onClick={() => setShowTerms(true)}>
                    <div className="flex flex-col md:flex-row items-center md:items-start gap-4 md:gap-6 text-center md:text-left">
                        <div className="p-3 bg-slate-100 text-slate-600 rounded-xl shrink-0 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                            <Scale size={24} />
                        </div>
                        <div className="flex-1">
                            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-2">{t('aboutPage.terms.title')}</h2>
                            <p className="text-sm text-gray-500">{t('aboutPage.terms.intro')}</p>
                        </div>
                        <button className="px-4 py-2 bg-slate-50 text-slate-600 font-bold text-sm rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-all">
                            {t('common.view', 'View Terms')}
                        </button>
                    </div>
                </section>
            </div>

            <div className="mt-12 text-center text-gray-400 text-sm pb-8">
                <p>{t('aboutPage.footer')}</p>
            </div>

            <TermsModal isOpen={showTerms} onClose={() => setShowTerms(false)} />
        </div >
    );
};

export default About;
