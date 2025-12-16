import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Database, DownloadCloud, UploadCloud, Trash2, RefreshCw, FileArchive, ShieldAlert, Cloud, Server, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';
import { createBackup, listBackups, restoreBackup, deleteBackup, BackupFile } from '../services/BackupService';
import { triggerManualBackup, fetchNativeBackups, NativeBackup } from '../services/nativeBackupService';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';

interface BackupRestoreProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
}

const BackupRestore: React.FC<BackupRestoreProps> = ({ onShowAlert }) => {
    const { t } = useTranslation();
    const { userProfile } = useAuth();
    const [tab, setTab] = useState<'json' | 'native'>('json');

    // JSON State
    const [backups, setBackups] = useState<BackupFile[]>([]);
    const [loading, setLoading] = useState(false);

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

    // --- JSON Logic ---
    const fetchJsonBackups = async () => {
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

    const handleCreateJsonBackup = async () => {
        if (!userProfile) return;
        setActionLoading(true);
        try {
            await createBackup(userProfile);
            onShowAlert('Success', t('settings.backup.successCreate'), 'success');
            await fetchJsonBackups();
        } catch (error: any) {
            console.error(error);
            onShowAlert('Error', `Failed to create backup: ${error.message || 'Unknown error'}`, 'danger');
        } finally {
            setActionLoading(false);
        }
    };

    const confirmRestoreJson = (backup: BackupFile) => {
        setModalConfig({
            isOpen: true,
            title: t('settings.backup.confirmRestoreTitle'),
            message: t('settings.backup.confirmRestoreMsg', { name: backup.name }),
            variant: 'danger',
            onConfirm: () => executeRestoreJson(backup)
        });
    };

    const executeRestoreJson = async (backup: BackupFile) => {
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

    const confirmDeleteJson = (backup: BackupFile) => {
        setModalConfig({
            isOpen: true,
            title: t('settings.backup.confirmDeleteTitle'),
            message: t('settings.backup.confirmDeleteMsg', { name: backup.name }),
            variant: 'danger',
            onConfirm: () => executeDeleteJson(backup)
        });
    };

    const executeDeleteJson = async (backup: BackupFile) => {
        if (!userProfile) return;
        setActionLoading(true);
        try {
            await deleteBackup(backup.path, userProfile);
            onShowAlert('Success', t('settings.backup.successDelete'), 'success');
            await fetchJsonBackups();
        } catch (error) {
            console.error(error);
            onShowAlert('Error', 'Failed to delete backup.', 'danger');
        } finally {
            setActionLoading(false);
        }
    };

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

    // Load initial data
    useEffect(() => {
        if (userProfile?.role === Role.ADMINISTRATOR || userProfile?.role === Role.MANAGER) {
            if (tab === 'json') fetchJsonBackups();
            if (tab === 'native') loadNativeBackups();
        }
    }, [userProfile, tab]);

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

            <div className="border-b border-gray-100 bg-gray-50/50">
                <div className="p-6 pb-4 flex justify-between items-start">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                            <Database size={20} className="text-indigo-600" />
                            {t('settings.backup.title')}
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">{t('settings.backup.subtitle')}</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex px-6 gap-6">
                    <button
                        onClick={() => setTab('json')}
                        className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${tab === 'json'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <FileArchive size={16} />
                        {t('settings.backup.jsonTab')}
                    </button>
                    <button
                        onClick={() => setTab('native')}
                        className={`pb-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${tab === 'native'
                                ? 'border-indigo-600 text-indigo-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Cloud size={16} />
                        {t('settings.backup.nativeTab')}
                    </button>
                </div>
            </div>

            <div className="p-6">
                {/* JSON BACKUPS TAB */}
                {tab === 'json' && (
                    <>
                        <div className="flex justify-end gap-2 mb-4">
                            <button
                                onClick={fetchJsonBackups}
                                disabled={loading || actionLoading}
                                className="p-2 text-gray-400 hover:text-indigo-600 transition-colors"
                                title="Refresh List"
                            >
                                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                            </button>
                            <button
                                onClick={handleCreateJsonBackup}
                                disabled={actionLoading || loading}
                                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                            >
                                {actionLoading ? <RefreshCw className="animate-spin" size={16} /> : <UploadCloud size={16} />}
                                {t('settings.backup.create')}
                            </button>
                        </div>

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
                                                        onClick={() => confirmRestoreJson(backup)}
                                                        disabled={actionLoading}
                                                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                        title={t('settings.backup.restore')}
                                                    >
                                                        <DownloadCloud size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => confirmDeleteJson(backup)}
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
                    </>
                )}

                {/* NATIVE BACKUPS TAB */}
                {tab === 'native' && (
                    <>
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
                                            <th className="px-4 py-3 text-right">Status</th>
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
                                                    {/* Try to parse standard ISO from ID or Date field */}
                                                    {backup.date.includes('T') ? format(new Date(backup.date), 'PPP p') : backup.date}
                                                </td>
                                                <td className="px-4 py-3 text-right text-gray-500">
                                                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium">
                                                        Available
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <div className="mt-6 p-4 bg-orange-50 border border-orange-100 rounded-xl flex gap-3 items-start">
                            <AlertTriangle className="text-orange-600 shrink-0 mt-0.5" size={20} />
                            <p className="text-orange-800 text-sm">
                                {t('settings.backup.restoreHelp')}
                            </p>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default BackupRestore;
