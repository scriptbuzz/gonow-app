import React, { useState, useEffect } from 'react';
import { Settings, Save, AlertTriangle, RefreshCw } from 'lucide-react';
import { getCurrentRouteId, setRouteCounterStart } from '../services/TaskService';
import { useTranslation } from 'react-i18next';

interface SystemSettingsProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
}

const SystemSettings: React.FC<SystemSettingsProps> = ({ onShowAlert }) => {
    const { t } = useTranslation();
    const [currentId, setCurrentId] = useState<number | null>(null);
    const [newStartId, setNewStartId] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const fetchCurrentId = async () => {
        setRefreshing(true);
        try {
            const id = await getCurrentRouteId();
            setCurrentId(id);
            setNewStartId((id + 1).toString());
        } catch (error) {
            console.error("Error fetching route ID", error);
            onShowAlert('Error', 'Failed to fetch current route settings', 'danger');
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchCurrentId();
    }, []);

    const handleUpdateCounter = async (e: React.FormEvent) => {
        e.preventDefault();
        const idVal = parseInt(newStartId);

        if (isNaN(idVal) || idVal < 0) {
            onShowAlert(t('settings.invalidInput'), t('settings.invalidInputMessage'), 'warning');
            return;
        }

        if (currentId !== null && idVal < currentId) {
            // Warning about setting it lower?
            if (!confirm(t('settings.confirmLower'))) {
                return;
            }
        }

        setLoading(true);
        try {
            const targetId = idVal - 1;
            await setRouteCounterStart(targetId);

            onShowAlert(t('common.save'), t('settings.updateSuccess', { id: idVal }), 'success');
            fetchCurrentId();
        } catch (error) {
            console.error("Error updating counter", error);
            onShowAlert('Error', 'Failed to update route counter', 'danger');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-3 mb-6">
                <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
                    <Settings size={28} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{t('settings.title')}</h1>
                    <p className="text-gray-500">{t('settings.subtitle')}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
                {/* Route ID Configuration */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                            {t('settings.routeThinking')}
                            <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">{t('settings.autoCounter')}</span>
                        </h2>
                        <button
                            onClick={fetchCurrentId}
                            disabled={refreshing}
                            className={`p-2 text-gray-400 hover:text-indigo-600 transition-colors ${refreshing ? 'animate-spin' : ''}`}
                            title={t('settings.refreshHint')}
                        >
                            <RefreshCw size={18} />
                        </button>
                    </div>

                    <div className="p-6">
                        <div className="flex flex-col md:flex-row gap-8">
                            <div className="flex-1 space-y-4">
                                <div className="bg-blue-50 text-blue-800 p-4 rounded-xl text-sm flex gap-3 items-start">
                                    <AlertTriangle className="shrink-0 mt-0.5" size={16} />
                                    <p>
                                        <strong>{t('settings.useCaution')}</strong> {t('settings.cautionMessage')}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    <span className="text-gray-600 font-medium">{t('settings.currentLastId')}</span>
                                    <span className="text-2xl font-mono font-bold text-gray-900">
                                        {currentId !== null ? currentId : '...'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex-1 border-l border-gray-100 md:pl-8 pt-4 md:pt-0 border-t md:border-t-0 space-y-4">
                                <form onSubmit={handleUpdateCounter} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.setNextId')}</label>
                                        <p className="text-xs text-gray-400 mb-2">{t('settings.nextIdHint')}</p>
                                        <div className="flex gap-2">
                                            <input
                                                type="number"
                                                value={newStartId}
                                                onChange={(e) => setNewStartId(e.target.value)}
                                                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 font-mono"
                                                placeholder="e.g. 5000"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading || refreshing}
                                        className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {loading ? t('settings.saving') : (
                                            <>
                                                <Save size={18} /> {t('settings.updateCounter')}
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemSettings;
