import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Database, DownloadCloud, UploadCloud, Trash2, RefreshCw, FileArchive, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';
import { createBackup, listBackups, restoreBackup, deleteBackup, BackupFile } from '../services/BackupService';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';

interface BackupRestoreProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
}

const BackupRestore: React.FC<BackupRestoreProps> = ({ onShowAlert }) => {
    const { t } = useTranslation();
    const { userProfile } = useAuth();
    const [backups, setBackups] = useState<BackupFile[]>([]);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);

    // Modal State
    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        variant: ModalVariant;
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', variant: 'danger', onConfirm: () => { } });

    const fetchBackups = async () => {
        setLoading(true);
        try {
            const list = await listBackups();
            setBackups(list);
        } catch (error) {
            console.error(error);
            onShowAlert('Error', 'Failed to list backups.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (userProfile?.role === Role.ADMINISTRATOR || userProfile?.role === Role.MANAGER) {
            fetchBackups();
        }
    }, [userProfile]);

    const handleCreateBackup = async () => {
        if (!userProfile) return;
        setActionLoading(true);
        try {
            await createBackup(userProfile);
            onShowAlert('Success', t('settings.backup.successCreate'), 'success');
            await fetchBackups();
        } catch (error: any) {
            console.error(error);
            onShowAlert('Error', `Failed to create backup: ${error.message || 'Unknown error'}`, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const confirmRestore = (backup: BackupFile) => {
        setModalConfig({
            isOpen: true,
            title: t('settings.backup.confirmRestoreTitle'),
            message: t('settings.backup.confirmRestoreMsg', { name: backup.name }),
            variant: 'danger',
            onConfirm: () => executeRestore(backup)
        });
    };

    const executeRestore = async (backup: BackupFile) => {
        if (!userProfile) return;
        setActionLoading(true);
        try {
            await restoreBackup(backup.path, userProfile);
            onShowAlert('Success', t('settings.backup.successRestore'), 'success');
        } catch (error) {
            console.error(error);
            onShowAlert('Error', "Restore failed. Check console for details.", 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const confirmDelete = (backup: BackupFile) => {
        setModalConfig({
            isOpen: true,
            title: t('settings.backup.confirmDeleteTitle'),
            message: t('settings.backup.confirmDeleteMsg', { name: backup.name }),
            variant: 'danger',
            onConfirm: () => executeDelete(backup)
        });
    };

    const executeDelete = async (backup: BackupFile) => {
        if (!userProfile) return;
        setActionLoading(true);
        try {
            await deleteBackup(backup.path, userProfile);
            onShowAlert('Success', t('settings.backup.successDelete'), 'success');
            await fetchBackups();
        } catch (error) {
            console.error(error);
            onShowAlert('Error', 'Failed to delete backup.', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    if (userProfile?.role !== Role.ADMINISTRATOR && userProfile?.role !== Role.MANAGER) {
        return (
            <div className="p-6 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-4">
                <ShieldAlert className="text-red-500" size={24} />
                <div>
                    <h3 className="font-semibold text-red-900">Access Denied</h3>
                    <p className="text-red-700 text-sm">Only Administrators and Managers can manage backups.</p>
                </div>
            </div>
        );
    }

    const formatSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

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

            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Database size={20} className="text-indigo-600" />
                    {t('settings.backup.title')}
                </h2>
                <div className="flex gap-2">
                    <button
                        onClick={fetchBackups}
                        disabled={loading || actionLoading}
                        className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                        title="Refresh List"
                    >
                        <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    </button>
                    <button
                        onClick={handleCreateBackup}
                        disabled={actionLoading || loading}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    >
                        {actionLoading ? (
                            <RefreshCw className="animate-spin" size={16} />
                        ) : (
                            <UploadCloud size={16} />
                        )}
                        {t('settings.backup.create')}
                    </button>
                </div>
            </div>

            <div className="p-6">
                <p className="text-sm text-gray-500 mb-6">{t('settings.backup.subtitle')}</p>

                {backups.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <FileArchive className="mx-auto text-gray-300 mb-2" size={32} />
                        <p className="text-gray-500">{t('settings.backup.noBackups')}</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto border border-gray-200 rounded-xl">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                                <tr>
                                    <th className="px-4 py-3">{t('settings.backup.folderName')}</th>
                                    <th className="px-4 py-3">{t('settings.backup.date')}</th>
                                    <th className="px-4 py-3">{t('settings.backup.size')}</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {backups.map((backup) => (
                                    <tr key={backup.path} className="hover:bg-gray-50/50">
                                        <td className="px-4 py-3 font-medium text-gray-900 flex items-center gap-2">
                                            <FileArchive size={16} className="text-indigo-400" />
                                            {backup.name.replace('backup_', '')}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">
                                            {format(new Date(backup.timeCreated), 'PPP p')}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600 font-mono">
                                            {formatSize(backup.size)}
                                        </td>
                                        <td className="px-4 py-3 flex gap-2 justify-end">
                                            <button
                                                onClick={() => confirmRestore(backup)}
                                                disabled={actionLoading}
                                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                title={t('settings.backup.restore')}
                                            >
                                                <DownloadCloud size={18} />
                                            </button>
                                            <button
                                                onClick={() => confirmDelete(backup)}
                                                disabled={actionLoading}
                                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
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
            </div>
        </div>
    );
};

export default BackupRestore;
