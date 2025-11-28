import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, Server, Database, ExternalLink, Wifi, WifiOff, CheckCircle, AlertCircle } from 'lucide-react';
import { version } from '../package.json';
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '../services/firebase';

const AppStatus = () => {
    const { t } = useTranslation();
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [stats, setStats] = useState({
        users: 0,
        tasks: 0,
        customers: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        fetchStats();

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const fetchStats = async () => {
        try {
            const [usersSnap, tasksSnap, customersSnap] = await Promise.all([
                getCountFromServer(collection(db, 'users')),
                getCountFromServer(collection(db, 'todos')),
                getCountFromServer(collection(db, 'categories'))
            ]);

            setStats({
                users: usersSnap.data().count,
                tasks: tasksSnap.data().count,
                customers: customersSnap.data().count
            });
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gonow-web';

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                    <Activity className="text-indigo-600" />
                    {t('appStatus.title')}
                </h1>
                <p className="text-gray-500 mt-1">{t('appStatus.subtitle')}</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* System Health */}
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Server size={20} className="text-gray-500" />
                        {t('appStatus.systemHealth')}
                    </h2>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-600">{t('appStatus.version')}</span>
                            <span className="text-sm font-bold text-gray-900">v{version}</span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-600">{t('appStatus.connectivity')}</span>
                            <div className={`flex items-center gap-2 text-sm font-bold ${isOnline ? 'text-green-600' : 'text-red-600'}`}>
                                {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
                                {isOnline ? t('appStatus.online') : t('appStatus.offline')}
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-600">{t('appStatus.database')}</span>
                            <div className="flex items-center gap-2 text-sm font-bold text-green-600">
                                <CheckCircle size={16} />
                                {t('appStatus.connected')}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Resource Usage */}
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Database size={20} className="text-gray-500" />
                        {t('appStatus.resourceUsage')}
                    </h2>

                    {loading ? (
                        <div className="animate-pulse space-y-4">
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-medium text-gray-600">{t('appStatus.totalUsers')}</span>
                                <span className="text-sm font-bold text-gray-900">{stats.users}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-medium text-gray-600">{t('appStatus.totalTasks')}</span>
                                <span className="text-sm font-bold text-gray-900">{stats.tasks}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-medium text-gray-600">{t('appStatus.totalCustomers')}</span>
                                <span className="text-sm font-bold text-gray-900">{stats.customers}</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Infrastructure & Billing */}
                <div className="md:col-span-2 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <ExternalLink size={20} className="text-gray-500" />
                        {t('appStatus.infrastructure')}
                    </h2>

                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={20} />
                            <div>
                                <h3 className="text-sm font-bold text-blue-800 mb-1">{t('appStatus.billingNoteTitle')}</h3>
                                <p className="text-sm text-blue-600">
                                    {t('appStatus.billingNoteDesc')}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <a
                            href={`https://console.firebase.google.com/project/${projectId}/usage/details`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors group"
                        >
                            <div>
                                <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{t('appStatus.firebaseConsole')}</div>
                                <div className="text-xs text-gray-500">{t('appStatus.viewUsage')}</div>
                            </div>
                            <ExternalLink size={18} className="text-gray-400 group-hover:text-indigo-600" />
                        </a>

                        <a
                            href={`https://console.cloud.google.com/billing/linkedaccount?project=${projectId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors group"
                        >
                            <div>
                                <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{t('appStatus.billingDashboard')}</div>
                                <div className="text-xs text-gray-500">{t('appStatus.viewCosts')}</div>
                            </div>
                            <ExternalLink size={18} className="text-gray-400 group-hover:text-indigo-600" />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AppStatus;
