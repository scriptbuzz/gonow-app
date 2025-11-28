import React from 'react';
import { X, HelpCircle, LayoutDashboard, Calendar, Users, Building2, BarChart, Activity } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface HelpModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
    const { t } = useTranslation();

    if (!isOpen) return null;

    const features = [
        {
            icon: <LayoutDashboard className="text-indigo-600" size={24} />,
            title: t('help.dashboard.title'),
            description: t('help.dashboard.desc')
        },
        {
            icon: <Calendar className="text-indigo-600" size={24} />,
            title: t('help.calendar.title'),
            description: t('help.calendar.desc')
        },
        {
            icon: <Users className="text-indigo-600" size={24} />,
            title: t('help.team.title'),
            description: t('help.team.desc')
        },
        {
            icon: <Building2 className="text-indigo-600" size={24} />,
            title: t('help.customers.title'),
            description: t('help.customers.desc')
        },
        {
            icon: <BarChart className="text-indigo-600" size={24} />,
            title: t('help.reports.title'),
            description: t('help.reports.desc')
        },
        {
            icon: <Activity className="text-indigo-600" size={24} />,
            title: t('help.appStatus.title'),
            description: t('help.appStatus.desc')
        }
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] animate-scale-in">
                <div className="flex justify-between items-center p-6 border-b border-gray-100 shrink-0">
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <HelpCircle className="text-indigo-600" />
                        {t('help.title')}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1">
                        <X size={24} />
                    </button>
                </div>

                <div className="overflow-y-auto p-6 space-y-6">
                    <p className="text-gray-600 text-lg">
                        {t('help.intro')}
                    </p>

                    <div className="grid gap-4">
                        {features.map((feature, index) => (
                            <div key={index} className="flex gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-md transition-all">
                                <div className="shrink-0 p-3 bg-white rounded-lg shadow-sm h-fit">
                                    {feature.icon}
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900 mb-1">{feature.title}</h3>
                                    <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 bg-gray-50 rounded-b-2xl shrink-0 text-right">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HelpModal;
