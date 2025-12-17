import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Database, UploadCloud, Trash2, RefreshCw, ShieldAlert, Cloud, Server, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';
import { triggerManualBackup, fetchNativeBackups, deleteNativeBackup, NativeBackup } from '../services/nativeBackupService';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';

interface BackupRestoreProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
}

const BackupRestore: React.FC<BackupRestoreProps> = ({ onShowAlert }) => {
    const { t } = useTranslation();
    const { userProfile } = useAuth();

    // Helper to format bytes
    const formatBytes = (bytes?: number) => {
        if (bytes === undefined || bytes === null) return '-';
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    // Native State
    const [nativeBackups, setNativeBackups] = useState<NativeBackup[]>([]);
    const [nativeLoading, setNativeLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Modal State
    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        variant: ModalVariant;
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', variant: 'danger', onConfirm: () => { } });

    // --- Native Logic ---
    const loadNativeBackups = async () => {
        setNativeLoading(true);
        try {
            const list = await fetchNativeBackups();
            setNativeBackups(list);
        } catch (error: any) {
            console.error(error);
            onShowAlert('Error', `Failed to list native backups: ${error.message}`, 'danger');
        } finally {
            setNativeLoading(false);
        }
    };

    const handleCreateNativeBackup = async () => {
        setActionLoading(true);
        try {
            await triggerManualBackup();
            onShowAlert('Success', 'Cloud Snapshot initiated. It may take a few minutes to appear in the list.', 'info');
            // Wait slightly before refreshing, although export is async
            setTimeout(() => loadNativeBackups(), 3000);
        } catch (error: any) {
            console.error(error);
            onShowAlert('Error', `Failed to start snapshot: ${error.message}`, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const confirmDeleteNative = (backup: NativeBackup) => {
        setModalConfig({
            isOpen: true,
            title: t('settings.backup.confirmDeleteTitle'), // Recycle existing key or "Delete Snapshot"
            message: `Are you sure you want to delete snapshot ${backup.id}? This cannot be undone.`,
            variant: 'danger', // Still using danger for modal variant as it is destructive
            onConfirm: () => executeDeleteNative(backup)
        });
    };

    const executeDeleteNative = async (backup: NativeBackup) => {
        setActionLoading(true);
        try {
            await deleteNativeBackup(backup.path);
            onShowAlert('Success', 'Snapshot deleted successfully.', 'success');
            await loadNativeBackups();
        } catch (error: any) {
            console.error(error);
            onShowAlert('Error', `Failed to delete snapshot: ${error.message}`, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    // Load initial data
    useEffect(() => {
        if (userProfile?.role === Role.ADMINISTRATOR || userProfile?.role === Role.MANAGER) {
            loadNativeBackups();
        }
    }, [userProfile]);

    if (userProfile?.role !== Role.ADMINISTRATOR && userProfile?.role !== Role.MANAGER) {
        return (
            <div className="p-6 bg-gray-50 border border-gray-100 rounded-2xl flex items-center gap-4">
                <ShieldAlert className="text-gray-400" size={24} />
                <div>
                    <h3 className="font-semibold text-gray-900">Access Denied</h3>
                    <p className="text-gray-500 text-sm">Only Administrators and Managers can manage backups.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <ConfirmationModal
                isOpen={modalConfig.isOpen}
                title={modalConfig.title}
                message={modalConfig.message}
                variant={modalConfig.variant}
                onConfirm={() => {
                    modalConfig.onConfirm();
                    setModalConfig(prev => ({ ...prev, isOpen: false }));
                }}
                onCancel={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
            />

            <div className="border-b border-gray-100 bg-gray-50/50">
                <div className="p-6 flex justify-between items-start">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                            <Cloud size={20} className="text-indigo-600" />
                            {t('settings.backup.nativeTitle')}
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">{t('settings.backup.subtitle')}</p>
                    </div>
                </div>
            </div>

            <div className="p-6">
                <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl flex gap-3 items-start">
                    <Server className="text-blue-600 shrink-0 mt-0.5" size={20} />
                    <div>
                        <h4 className="font-semibold text-blue-900 text-sm">{t('settings.backup.nativeTitle')}</h4>
                        <p className="text-blue-700 text-sm mt-1">{t('settings.backup.nativeSubtitle')}</p>
                    </div>
                </div>

                <div className="flex justify-end gap-2 mb-4">
                    <button
                        onClick={loadNativeBackups}
                        disabled={nativeLoading || actionLoading}
                        className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                        title={t('settings.backup.refreshList')}
                    >
                        <RefreshCw size={18} className={nativeLoading ? "animate-spin" : ""} />
                    </button>
                    <button
                        onClick={handleCreateNativeBackup}
                        disabled={actionLoading || nativeLoading}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    >
                        {actionLoading ? <RefreshCw className="animate-spin" size={16} /> : <UploadCloud size={16} />}
                        {t('settings.backup.nativeCreate')}
                    </button>
                </div>

                {nativeBackups.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <Cloud className="mx-auto text-gray-300 mb-2" size={32} />
                        <p className="text-gray-500">No native snapshots found.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto border border-gray-200 rounded-xl">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                                <tr>
                                    <th className="px-4 py-3">Snapshot ID</th>
                                    <th className="px-4 py-3">{t('settings.backup.date')}</th>
                                    <th className="px-4 py-3">{t('settings.backup.size')}</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {nativeBackups.map((backup) => (
                                    <tr key={backup.id} className="hover:bg-gray-50/50">
                                        <td className="px-4 py-3 font-medium text-gray-900 flex items-center gap-2">
                                            <Server size={16} className="text-indigo-400" />
                                            {backup.id}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">
                                            {(() => {
                                                try {
                                                    // Handle date string that might have dashes instead of colons (from folder names)
                                                    // e.g. 2025-12-16T13-30-00.000Z -> 2025-12-16T13:30:00.000Z
                                                    let dateStr = backup.date;
                                                    // If it contains T and dashes in the time part (simple heuristic: more than 2 dashes)
                                                    if (dateStr.includes('T') && (dateStr.match(/-/g) || []).length > 2) {
                                                        const parts = dateStr.split('T');
                                                        if (parts.length === 2) {
                                                            const datePart = parts[0];
                                                            const timePart = parts[1].replace(/-/g, ':');
                                                            dateStr = `${datePart}T${timePart}`;
                                                        }
                                                    }

                                                    const dateObj = new Date(dateStr);
                                                    if (isNaN(dateObj.getTime())) return backup.date; // Fallback to raw string
                                                    return format(dateObj, 'PPP p');
                                                } catch (e) {
                                                    return backup.date;
                                                }
                                            })()}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600 font-mono text-xs">
                                            {formatBytes(backup.size)}
                                        </td>
                                        <td className="px-4 py-3 text-gray-500">
                                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium">
                                                Available
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 flex gap-2 justify-end">
                                            <button
                                                onClick={() => confirmDeleteNative(backup)}
                                                disabled={actionLoading}
                                                className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-md transition-colors"
                                                title={t('common.delete')}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-xl flex gap-3 items-start">
                    <AlertTriangle className="text-gray-400 shrink-0 mt-0.5" size={20} />
                    <p className="text-gray-600 text-sm">
                        {t('settings.backup.restoreHelp')}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default BackupRestore;
