import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, writeBatch, getDocs, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { LoginLog, Role } from '../../types';
import { Clock, Monitor, User, X, Smartphone, Globe, Calendar, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { enUS, ar } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';

interface LoginHistoryProps {
    onConfirm?: (title: string, message: string, onConfirm: () => void, variant?: 'info' | 'danger' | 'warning', confirmLabel?: string) => void;
}

const LoginHistory: React.FC<LoginHistoryProps> = ({ onConfirm }) => {
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'ar' ? ar : enUS;
    const { userRole, userProfile } = useAuth();
    const [logs, setLogs] = useState<LoginLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedLog, setSelectedLog] = useState<LoginLog | null>(null);

    useEffect(() => {
        if (!userProfile?.tenantId) return;

        const q = query(
            collection(db, 'app_status'),
            where('tenantId', '==', userProfile.tenantId),
            orderBy('timestamp', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedLogs: LoginLog[] = [];
            snapshot.forEach((doc) => {
                const data = doc.data();
                fetchedLogs.push({
                    id: doc.id,
                    ...data,
                    timestamp: data.timestamp?.toDate() || new Date()
                } as LoginLog);
            });
            setLogs(fetchedLogs);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const handleResetHistory = async () => {
        if (!userProfile?.tenantId) return;

        const performReset = async () => {
            try {
                const q = query(
                    collection(db, 'app_status'),
                    where('tenantId', '==', userProfile.tenantId)
                );
                const snapshot = await getDocs(q);

                if (snapshot.empty) return;

                const batchSize = 500;
                const chunks = [];

                for (let i = 0; i < snapshot.docs.length; i += batchSize) {
                    const chunk = snapshot.docs.slice(i, i + batchSize);
                    const batch = writeBatch(db);
                    chunk.forEach(doc => batch.delete(doc.ref));
                    chunks.push(batch.commit());
                }

                await Promise.all(chunks);
                // Success is handled by UI update via snapshot listener
            } catch (error) {
                console.error("Error resetting history:", error);
                alert(t('common.error') || "Failed to reset history.");
            }
        };

        if (onConfirm) {
            onConfirm(
                t('appStatus.resetHistory'),
                t('appStatus.resetHistoryConfirm'),
                performReset,
                'danger',
                t('common.delete')
            );
        } else {
            if (window.confirm(t('appStatus.resetHistoryConfirm'))) {
                performReset();
            }
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">{t('appStatus.recentActivity')}</h2>
                        <p className="text-sm text-gray-500">{t('appStatus.clickForDetails')}</p>
                    </div>
                    {userRole === Role.ADMINISTRATOR && logs.length > 0 && (
                        <button
                            onClick={handleResetHistory}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                        >
                            <Trash2 size={16} />
                            {t('appStatus.resetHistory')}
                        </button>
                    )}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-3">{t('appStatus.status')}</th>
                                <th className="px-6 py-3">{t('appStatus.user')}</th>
                                <th className="px-6 py-3">{t('appStatus.ipAddress')}</th>
                                <th className="px-6 py-3">{t('appStatus.browserTime')}</th>
                                <th className="px-6 py-3">{t('appStatus.deviceInfo')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {logs.map((log) => (
                                <tr
                                    key={log.id}
                                    onClick={() => setSelectedLog(log)}
                                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                                >
                                    <td className="px-6 py-4">
                                        {log.status === 'SUCCESS' ? (
                                            <div className="flex items-center gap-2 text-green-600">
                                                <CheckCircle size={16} />
                                                <span className="text-xs font-medium">{t('appStatus.success')}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-red-600">
                                                <XCircle size={16} />
                                                <span className="text-xs font-medium">{t('appStatus.failure')}</span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
                                                <User size={16} />
                                            </div>
                                            <div>
                                                <div className="font-medium text-gray-900">{log.userName}</div>
                                                <div className="text-xs text-gray-500">
                                                    {log.userEmail || log.userPhone || t('common.unknown')}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-600 font-mono text-xs">
                                        {log.ipAddress || t('common.unknown')}
                                    </td>
                                    <td className="px-6 py-4 text-gray-600">
                                        <div className="flex items-center gap-2">
                                            <Clock size={14} className="text-gray-400" />
                                            <div className="text-xs">{format(log.timestamp, 'Pp', { locale: dateLocale })}</div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-start gap-2 max-w-xs">
                                            <Monitor size={14} className="text-gray-400 mt-0.5 shrink-0" />
                                            <div className="text-xs text-gray-500 truncate" title={log.userAgent}>
                                                {log.platform} - {log.userAgent}
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {logs.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                                        {t('appStatus.noActivity')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Details Modal */}
            {selectedLog && (
                <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-in">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Monitor className="text-indigo-600" size={20} />
                                {t('appStatus.loginDetails')}
                            </h3>
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-200 rounded-full"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Status Info */}
                            <div className={`p-4 rounded-lg border ${selectedLog.status === 'SUCCESS' ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                                <div className="flex items-center gap-2 mb-1">
                                    {selectedLog.status === 'SUCCESS' ? (
                                        <CheckCircle size={18} className="text-green-600" />
                                    ) : (
                                        <XCircle size={18} className="text-red-600" />
                                    )}
                                    <span className={`font-bold ${selectedLog.status === 'SUCCESS' ? 'text-green-900' : 'text-red-900'}`}>
                                        {selectedLog.status === 'SUCCESS' ? t('appStatus.loginSuccess') : t('appStatus.loginFailed')}
                                    </span>
                                </div>
                                {selectedLog.failureReason && (
                                    <p className="text-sm text-red-700 mt-1 pl-6">
                                        {selectedLog.failureReason}
                                    </p>
                                )}
                            </div>

                            {/* User Info */}
                            <div className="flex items-start gap-4 p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                                    <User size={24} />
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900">{selectedLog.userName}</h4>
                                    <p className="text-sm text-indigo-600 font-medium">
                                        {selectedLog.userEmail}
                                        {selectedLog.userEmail && selectedLog.userPhone && <span className="text-gray-400 mx-1">•</span>}
                                        {selectedLog.userPhone}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">{t('appStatus.id')}: {selectedLog.userId}</p>
                                </div>
                            </div>

                            {/* Timestamps */}
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
                                        <Clock size={12} /> {t('appStatus.browserTime')}
                                    </label>
                                    <p className="text-sm font-medium text-gray-900 bg-gray-50 p-2 rounded border border-gray-100">
                                        {format(selectedLog.timestamp, 'Pp', { locale: dateLocale })}
                                    </p>
                                </div>
                            </div>

                            {/* Device Info */}
                            <div className="space-y-3">
                                <h4 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">{t('appStatus.deviceInfo')}</h4>

                                <div className="grid grid-cols-[100px_1fr] gap-2 text-sm">
                                    <span className="text-gray-500">{t('appStatus.platform')}:</span>
                                    <span className="font-medium text-gray-900">{selectedLog.platform}</span>

                                    <span className="text-gray-500">{t('appStatus.userAgent')}:</span>
                                    <span className="font-mono text-xs text-gray-600 bg-gray-50 p-2 rounded border border-gray-100 break-all">
                                        {selectedLog.userAgent}
                                    </span>

                                    <span className="text-gray-500">{t('appStatus.ipAddress')}:</span>
                                    <span className="font-mono text-xs text-gray-600 bg-gray-50 p-2 rounded border border-gray-100">
                                        {selectedLog.ipAddress || t('common.unknown')}
                                    </span>

                                    <span className="text-gray-500">{t('appStatus.logId')}:</span>
                                    <span className="font-mono text-xs text-gray-400">{selectedLog.id}</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                            <button
                                onClick={() => setSelectedLog(null)}
                                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                            >
                                {t('common.close')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default LoginHistory;
