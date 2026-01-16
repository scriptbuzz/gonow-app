import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, MessageSquare, ChevronRight, History } from 'lucide-react';
import AppHealth from './app-status/AppHealth';
import ReportIssues from './app-status/ReportIssues';
import LoginHistory from './app-status/LoginHistory';
import { Role, Tenant } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { PageHeader } from './PageHeader';

type AppStatusView = 'health' | 'issues' | 'logins';

interface AppStatusProps {
    onConfirm?: (title: string, message: string, onConfirm: () => void, variant?: 'info' | 'danger' | 'warning', confirmLabel?: string) => void;
    tenants?: Tenant[];
}

const AppStatus: React.FC<AppStatusProps> = ({ onConfirm, tenants }) => {
    const { t } = useTranslation();
    const { userRole } = useAuth();
    const [selectedView, setSelectedView] = useState<AppStatusView | null>(null);

    const views = [
        {
            id: 'health',
            title: t('appStatus.systemHealth', 'System Health'),
            description: t('appStatus.systemHealthDesc', 'System health, connectivity, and infrastructure monitoring'),
            icon: Activity,
            color: 'bg-green-50 text-green-600',
            allowedRoles: [Role.SUPER_ADMIN]
        },
        {
            id: 'issues',
            title: userRole === Role.SUPER_ADMIN ? 'Global Issue Tracker' : t('appStatus.reportIssue', 'Report an Issue'),
            description: userRole === Role.SUPER_ADMIN
                ? 'View and manage issues across all tenants.'
                : t('appStatus.reportIssueDesc', 'Report bugs or issues and track their status.'),
            icon: MessageSquare,
            color: 'bg-red-50 text-red-600',
            allowedRoles: [Role.MANAGER, Role.ADMINISTRATOR, Role.EMPLOYEE, Role.VIEWER, Role.SUPER_ADMIN]
        },
        {
            id: 'logins',
            title: t('appStatus.loginHistory', 'Login History'),
            description: t('appStatus.loginHistoryDesc', 'View recent user login activity and device info.'),
            icon: History,
            color: 'bg-blue-50 text-blue-600',
            allowedRoles: [Role.SUPER_ADMIN]
        },
    ];

    const filteredViews = views.filter(view => view.allowedRoles.includes(userRole || Role.VIEWER));

    const renderView = () => {
        switch (selectedView) {
            case 'health':
                return <AppHealth />;
            case 'issues':
                return <ReportIssues onConfirm={onConfirm} tenants={tenants} />;
            case 'logins':
                return <LoginHistory onConfirm={onConfirm} />;
            default:
                return null;
        }
    };

    return (
        <div className="page-container p-4 md:p-6">
            <div className="mb-0">
                <PageHeader
                    title={
                        selectedView ? (
                            <div className="flex items-center gap-2 overflow-hidden text-base md:text-2xl min-w-0 flex-1">
                                <span
                                    onClick={() => setSelectedView(null)}
                                    className="text-gray-500 hover:text-gray-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                    {t('appStatus.title')}
                                </span>
                                <ChevronRight size={20} className="text-gray-400 shrink-0" />
                                <span className="truncate text-gray-900 font-semibold min-w-0">
                                    {views.find(v => v.id === selectedView)?.title}
                                </span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                <Activity className="text-brand" />
                                {t('appStatus.title')}
                            </div>
                        )
                    }
                    subtitle={!selectedView ? t('appStatus.subtitle') : undefined}
                />
            </div>

            {!selectedView ? (
                <div className="grid md:grid-cols-2 gap-6">
                    {filteredViews.map((view) => (
                        <button
                            key={view.id}
                            onClick={() => setSelectedView(view.id as AppStatusView)}
                            className="flex flex-col text-left bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-indigo-100 transition-all group relative overflow-hidden"
                        >
                            <div className={`p-4 rounded-2xl w-fit mb-4 ${view.color} bg-opacity-50 ring-1 ring-inset ring-black/5 group-hover:scale-110 transition-transform duration-300`}>
                                <view.icon size={28} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">
                                {view.title}
                            </h3>
                            <p className="text-sm text-gray-500 leading-relaxed">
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
