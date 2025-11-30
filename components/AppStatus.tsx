import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, MessageSquare, ChevronRight } from 'lucide-react';
import AppHealth from './app-status/AppHealth';
import ReportIssues from './app-status/ReportIssues';

type AppStatusView = 'health' | 'issues';

const AppStatus = () => {
    const { t } = useTranslation();
    const [selectedView, setSelectedView] = useState<AppStatusView | null>(null);

    const views = [
        {
            id: 'health',
            title: t('appStatus.systemHealth', 'System Health'),
            description: t('appStatus.subtitle', 'System health, connectivity, and infrastructure monitoring'),
            icon: Activity,
            color: 'bg-green-50 text-green-600',
        },
        {
            id: 'issues',
            title: t('appStatus.reportIssue', 'Report an Issue'),
            description: t('appStatus.reportIssueDesc', 'Report bugs or issues and track their status.'),
            icon: MessageSquare,
            color: 'bg-red-50 text-red-600',
        },
    ];

    const renderView = () => {
        switch (selectedView) {
            case 'health':
                return <AppHealth />;
            case 'issues':
                return <ReportIssues />;
            default:
                return null;
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                    {selectedView ? (
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setSelectedView(null)}
                                className="text-gray-500 hover:text-gray-900 transition-colors"
                            >
                                {t('appStatus.title')}
                            </button>
                            <ChevronRight size={24} className="text-gray-400" />
                            <span>
                                {views.find(v => v.id === selectedView)?.title}
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <Activity className="text-indigo-600" />
                            {t('appStatus.title')}
                        </div>
                    )}
                </h1>
                {!selectedView && (
                    <p className="text-gray-500 mt-1">{t('appStatus.subtitle')}</p>
                )}
            </div>

            {!selectedView ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {views.map((view) => (
                        <button
                            key={view.id}
                            onClick={() => setSelectedView(view.id as AppStatusView)}
                            className="flex flex-col text-left bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group"
                        >
                            <div className={`p-3 rounded-lg w-fit mb-4 ${view.color} group-hover:scale-110 transition-transform`}>
                                <view.icon size={24} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">
                                {view.title}
                            </h3>
                            <p className="text-gray-500 text-sm">
                                {view.description}
                            </p>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                    {renderView()}
                </div>
            )}
        </div>
    );
};

export default AppStatus;
