import React from 'react';
import { X, HelpCircle, LayoutDashboard, Calendar, Users, Building2, BarChart, Activity, Settings, Package, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface HelpModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentView?: string;
}

const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, currentView }) => {
    const { t } = useTranslation();

    if (!isOpen) return null;

    // Map AppView to help keys
    const viewMapping: Record<string, string> = {
        'DASHBOARD': 'dashboard',
        'CALENDAR': 'calendar',
        'TEAM': 'team',
        'CATEGORIES': 'customers',
        'REPORTS': 'reports',
        'APP_STATUS': 'appStatus',
        'SETTINGS': 'settings',
        'PRODUCTS': 'products',
        'WAREHOUSE': 'warehouse',
        'ROUTE_EDITOR': 'calendar',
        'FLEET': 'fleet'
    };

    const activeKey = currentView ? viewMapping[currentView] : null;

    const allFeatures = [
        {
            key: 'dashboard',
            icon: <LayoutDashboard className="text-white" size={24} />,
            bg: 'bg-brand',
            title: t('help.dashboard.title'),
            description: t('help.dashboard.desc'),
            instructions: t('help.dashboard.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'calendar', // Represents Task Management specifically
            icon: <Calendar className="text-white" size={24} />,
            bg: 'bg-blue-500',
            title: t('help.calendar.title'),
            description: t('help.calendar.desc'),
            instructions: t('help.calendar.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'team',
            icon: <Users className="text-white" size={24} />,
            bg: 'bg-purple-500',
            title: t('help.team.title'),
            description: t('help.team.desc'),
            instructions: t('help.team.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'customers',
            icon: <Building2 className="text-white" size={24} />,
            bg: 'bg-emerald-500',
            title: t('help.customers.title'),
            description: t('help.customers.desc'),
            instructions: t('help.customers.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'products',
            icon: <Package className="text-white" size={24} />,
            bg: 'bg-pink-500',
            title: t('help.products.title'),
            description: t('help.products.desc'),
            instructions: t('help.products.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'warehouse',
            icon: <LayoutDashboard className="text-white" size={24} />, // Reusing layout or maybe Truck?
            bg: 'bg-cyan-600',
            title: t('help.warehouse.title'),
            description: t('help.warehouse.desc'),
            instructions: t('help.warehouse.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'reports',
            icon: <BarChart className="text-white" size={24} />,
            bg: 'bg-orange-500',
            title: t('help.reports.title'),
            description: t('help.reports.desc'),
            instructions: t('help.reports.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'appStatus',
            icon: <Activity className="text-white" size={24} />,
            bg: 'bg-rose-500',
            title: t('help.appStatus.title'),
            description: t('help.appStatus.desc'),
            instructions: t('help.appStatus.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'settings',
            icon: <Settings className="text-white" size={24} />,
            bg: 'bg-slate-600',
            title: t('settings.title'),
            description: t('settings.subtitle'),
            instructions: t('help.settings.instructions', { returnObjects: true }) as string[]
        },
        {
            key: 'fleet',
            icon: <Truck className="text-white" size={24} />,
            bg: 'bg-indigo-600',
            title: t('help.fleet.title'),
            description: t('help.fleet.desc'),
            instructions: t('help.fleet.instructions', { returnObjects: true }) as string[]
        }
    ];

    // Split into Active and Others
    const activeFeature = allFeatures.find(f => f.key === activeKey);
    const otherFeatures = allFeatures.filter(f => f.key !== activeKey);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-scale-in overflow-hidden">
                <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-100 shrink-0 bg-gray-50/50">
                    <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-3">
                        <div className="p-2 bg-brand/10 rounded-lg">
                            <HelpCircle className="text-brand" size={20} />
                        </div>
                        {t('help.title')}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-full">
                        <X size={24} />
                    </button>
                </div>

                <div className="overflow-y-auto p-4 md:p-6 space-y-8">

                    {/* Active Context Help */}
                    {activeFeature && (
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
                                {t('common.currentView', { defaultValue: 'Current Page Guide' })}
                            </h3>
                            <div className="bg-gradient-to-br from-brand/5 to-white p-4 md:p-6 rounded-2xl border border-brand/10 shadow-sm relative overflow-hidden">
                                <div className="absolute -top-6 -right-6 opacity-10 transform rotate-12 scale-150 pointer-events-none">
                                    <div className={`text-brand/20 ${activeFeature.bg.replace('bg-', 'text-')}`}>
                                        {React.cloneElement(activeFeature.icon as React.ReactElement<any>, { size: 160, className: 'currentColor' })}
                                    </div>
                                </div>

                                <div className="relative z-10 flex flex-col md:flex-row gap-4 md:gap-6">
                                    <div className={`shrink-0 p-3 md:p-4 rounded-xl shadow-lg h-fit w-fit ${activeFeature.bg}`}>
                                        {activeFeature.icon}
                                    </div>
                                    <div className="space-y-4 flex-1">
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-900">{activeFeature.title}</h3>
                                            <p className="text-gray-600 mt-1">{activeFeature.description}</p>
                                        </div>

                                        {activeFeature.instructions && (
                                            <ul className="grid gap-3 text-sm">
                                                {activeFeature.instructions.map((inst, i) => (
                                                    <li key={i} className="flex items-start gap-3 bg-white/60 p-3 rounded-lg border border-brand/5">
                                                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-brand/10 text-brand text-xs font-bold shrink-0 mt-0.5">
                                                            {i + 1}
                                                        </span>
                                                        <span className="text-gray-700 leading-relaxed active-instruction">{inst}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* All Features Grid */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">
                            {activeFeature ? t('help.otherFeatures', { defaultValue: 'Other Features' }) : t('help.allFeatures', { defaultValue: 'All Features' })}
                        </h3>
                        <div className="grid md:grid-cols-2 gap-4">
                            {otherFeatures.map((feature, index) => (
                                <div key={index} className="flex gap-4 p-4 rounded-xl border border-gray-100 bg-white hover:border-brand/40 hover:shadow-md transition-all group">
                                    <div className={`shrink-0 p-3 rounded-lg shadow-sm h-fit transition-colors ${feature.bg} bg-opacity-90 group-hover:bg-opacity-100`}>
                                        {feature.icon}
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900 mb-1">{feature.title}</h3>
                                        <p className="text-gray-600 text-xs leading-relaxed line-clamp-2 md:line-clamp-none">
                                            {feature.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 bg-gray-50 shrink-0 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-white border border-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HelpModal;
