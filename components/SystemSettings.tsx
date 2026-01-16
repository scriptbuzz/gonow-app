import React, { useState, useEffect, useRef } from 'react';
import { Settings, Save, AlertTriangle, RefreshCw, MapPin, Camera, ShieldAlert } from 'lucide-react';
import { getCurrentRouteId, setDailyCounter, getDeliveryConfig, saveDeliveryConfig } from '../services/RouteService';
import { useTranslation } from 'react-i18next';
import ConfirmationModal from './ConfirmationModal';
import { PageHeader } from './PageHeader';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';
import ExportData from './ExportData';
import { useData } from '../contexts/DataContext';

interface SystemSettingsProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
    onClose?: () => void;
}

const SystemSettings: React.FC<SystemSettingsProps> = ({ onShowAlert, onClose }) => {
    const { t } = useTranslation();
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [dailyCount, setDailyCount] = useState<string>('');
    const [warehouseName, setWarehouseName] = useState('');
    const [warehouseLat, setWarehouseLat] = useState('');
    const [warehouseLng, setWarehouseLng] = useState('');
    const [warehouseGeo, setWarehouseGeo] = useState('');
    const [enableCamera, setEnableCamera] = useState(false);

    // Seeding State
    // Storage Management State
    const [blockUploads, setBlockUploads] = useState(false);

    // Initial Config State for Comparison
    const [initialConfig, setInitialConfig] = useState<{
        warehouseName: string;
        warehouseGeo: string;
        enableCamera: boolean;
        blockUploads: boolean;
    } | null>(null);



    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const routeRef = useRef<HTMLDivElement>(null);
    const warehouseRef = useRef<HTMLDivElement>(null);
    const cameraRef = useRef<HTMLDivElement>(null);
    const storageRef = useRef<HTMLDivElement>(null);
    const backupRef = useRef<HTMLDivElement>(null);

    const { userProfile } = useAuth();
    const { refreshUsers } = useData();

    // Modal State
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        variant?: 'warning' | 'danger' | 'info';
        confirmLabel?: string;
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', onConfirm: () => { } });



    const scrollToSection = (ref: React.RefObject<HTMLDivElement>) => {
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const fetchData = async () => {
        if (!userProfile?.tenantId) return;

        setRefreshing(true);
        try {
            const [id, config] = await Promise.all([
                getCurrentRouteId(userProfile.tenantId),
                getDeliveryConfig(userProfile.tenantId)
            ]);
            setCurrentId(id);
            // newStartId logic: extract the counter part (after '.')
            if (id && id.includes('.')) {
                const parts = id.split('.');
                const currentCount = parseInt(parts[1]);
                if (!isNaN(currentCount)) {
                    setDailyCount((currentCount + 1).toString());
                } else {
                    setDailyCount('1');
                }
            } else {
                setDailyCount('1');
            }

            if (config?.warehouseLocation) {
                setWarehouseName(config.warehouseLocation.name || '');
                setWarehouseLat(config.warehouseLocation.coordinates?.lat.toString() || '');
                setWarehouseLng(config.warehouseLocation.coordinates?.lng.toString() || '');
                setWarehouseGeo(config.warehouseLocation.geoLocation || '');
            }
            if (config?.enableCamera !== undefined) {
                setEnableCamera(config.enableCamera);
            }
            if (config?.blockUploads !== undefined) {
                setBlockUploads(config.blockUploads);
            }



            // Set Initial Config for Unsaved Changes Logic
            setInitialConfig({
                warehouseName: config?.warehouseLocation?.name || '',
                warehouseGeo: config?.warehouseLocation?.geoLocation || '',
                enableCamera: config?.enableCamera !== undefined ? config.enableCamera : false,
                blockUploads: config?.blockUploads !== undefined ? config.blockUploads : false
            });
        } catch (error) {
            console.error("Error fetching settings", error);
            onShowAlert('Error', 'Failed to fetch system settings', 'danger');
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [userProfile]); // Added userProfile dependency

    // Permission Guard
    if (userProfile?.role !== Role.MANAGER && userProfile?.role !== Role.ADMINISTRATOR && userProfile?.role !== Role.SUPER_ADMIN) {
        return (
            <div className="flex flex-col items-center justify-center p-12 text-center">
                <ShieldAlert className="w-16 h-16 text-gray-300 mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">{t('common.unknown')}</h2>
                <p className="text-gray-500">Access Denied</p>
            </div>
        );
    }

    const handleUpdateCounter = async (e: React.FormEvent) => {
        e.preventDefault();
        const countVal = parseInt(dailyCount);

        if (isNaN(countVal) || countVal < 0) {
            onShowAlert(t('settings.invalidInput'), t('settings.invalidInputMessage'), 'warning');
            return;
        }

        if (currentId && currentId.includes('.')) {
            const parts = currentId.split('.');
            const currentCount = parseInt(parts[1]);
            if (!isNaN(currentCount) && countVal < currentCount) {
                setConfirmModal({
                    isOpen: true,
                    title: t('settings.useCaution'),
                    message: t('settings.confirmLower'),
                    variant: 'warning',
                    confirmLabel: t('common.save'),
                    onConfirm: () => executeUpdateCounter(countVal)
                });
                return;
            }
        }

        await executeUpdateCounter(countVal);
    };

    const executeUpdateCounter = async (countVal: number) => {
        if (!userProfile?.tenantId) return;
        setLoading(true);
        try {
            // We are setting the COUNTER, so the next generated ID will be date.(count + 1)
            // If user enters "5", they mean "Next ID = date.5" or "Last Used = 5"?
            // Existing logic was "setRouteCounterStart" which set "lastRouteId".
            // TaskService says: setDailyCounter(count) sets the "dailyCount" (last used).
            // So if I type 5, the last used is 5, next is 6.
            // But usually users want to set "Next ID".
            // If I want next ID to be 5, I should set last used to 4.

            const targetLastCount = countVal - 1;
            await setDailyCounter(userProfile.tenantId, targetLastCount >= 0 ? targetLastCount : 0);

            onShowAlert(t('common.save'), t('settings.updateSuccess', { id: countVal }), 'success');
            fetchData();
        } catch (error) {
            console.error("Error updating counter", error);
            onShowAlert('Error', 'Failed to update route counter', 'danger');
        } finally {
            setLoading(false);
        }
    };

    // Parse Google Maps Link for Coordinates
    const extractCoordinatesFromUrl = (url: string) => {
        // Regex for various Google Maps formats
        // 1. /@31.963,35.930
        // 2. ?q=31.963,35.930
        // 3. /place/31.963,35.930
        // 4. !3d31.963!4d35.930 (Embed format)

        let lat = null;
        let lng = null;

        // Try standard @lat,lng or q=lat,lng or place/lat,lng
        const standardRegex = /(@|q=|place\/)(-?\d+\.\d+),(-?\d+\.\d+)/;
        const standardMatch = url.match(standardRegex);
        if (standardMatch) {
            lat = standardMatch[2];
            lng = standardMatch[3];
        }

        // Try embed format !3d...!4d...
        if (!lat) {
            const embedRegex = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/;
            const embedMatch = url.match(embedRegex);
            if (embedMatch) {
                lat = embedMatch[1];
                lng = embedMatch[2];
            }
        }

        if (lat && lng) {
            return { lat, lng };
        }
        return null;
    };

    const handleGeoLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setWarehouseGeo(val);

        // Reset if empty
        if (!val) {
            setWarehouseLat('');
            setWarehouseLng('');
            return;
        }

        // Check for short links explicitly to give better feedback
        if (val.includes('goo.gl') || val.includes('maps.app.goo.gl')) {
            // We can't parse these client-side, but we won't alert immediately on typing, 
            // just leave fields empty. The submit handler will warn.
            setWarehouseLat('');
            setWarehouseLng('');
            return;
        }

        const coords = extractCoordinatesFromUrl(val);
        if (coords) {
            setWarehouseLat(coords.lat);
            setWarehouseLng(coords.lng);
        } else {
            setWarehouseLat('');
            setWarehouseLng('');
        }
    };

    const hasUnsavedDeliveryChanges = () => {
        if (!initialConfig) return false;
        if (warehouseName !== initialConfig.warehouseName) return true;
        if (warehouseGeo !== initialConfig.warehouseGeo) return true;
        if (enableCamera !== initialConfig.enableCamera) return true;
        if (blockUploads !== initialConfig.blockUploads) return true;
        return false;
    };

    const handleResetDeliveryConfig = () => {
        if (!initialConfig) {
            if (onClose) onClose();
            return;
        }

        if (hasUnsavedDeliveryChanges()) {
            setConfirmModal({
                isOpen: true,
                title: t('common.unsavedChanges'),
                message: t('common.confirmDiscard'),
                variant: 'warning',
                confirmLabel: t('common.discard'),
                onConfirm: () => {
                    setConfirmModal(prev => ({ ...prev, isOpen: false })); // Close modal first
                    setWarehouseName(initialConfig.warehouseName);
                    setWarehouseGeo(initialConfig.warehouseGeo);
                    setEnableCamera(initialConfig.enableCamera);
                    setBlockUploads(initialConfig.blockUploads);
                    // Re-calculate coords
                    const coords = extractCoordinatesFromUrl(initialConfig.warehouseGeo);
                    if (coords) {
                        setWarehouseLat(coords.lat);
                        setWarehouseLng(coords.lng);
                    } else {
                        setWarehouseLat('');
                        setWarehouseLng('');
                    }
                    if (onClose) onClose();
                }
            });
        } else {
            if (onClose) onClose();
        }
    };

    const handleUpdateDeliveryConfig = async (e: React.FormEvent) => {
        e.preventDefault();
        const lat = parseFloat(warehouseLat);
        const lng = parseFloat(warehouseLng);

        if (!warehouseGeo) {
            onShowAlert('Missing Link', t('settings.mapsLink') + ' is required.', 'warning');
            return;
        }

        // Specific check for short links
        if (warehouseGeo.includes('goo.gl') || warehouseGeo.includes('maps.app.goo.gl')) {
            onShowAlert(
                'Short Link Detected',
                t('settings.shortLinkNote') + ' ' + t('settings.shortLinkInstruction'),
                'warning'
            );
            return;
        }

        if (isNaN(lat) || isNaN(lng)) {
            onShowAlert('Invalid Coordinates', t('settings.coordinatesHint'), 'warning');
            return;
        }

        if (!userProfile?.tenantId) return;

        setLoading(true);
        try {
            await saveDeliveryConfig(userProfile.tenantId, {
                warehouseLocation: {
                    name: warehouseName,
                    coordinates: { lat, lng },
                    geoLocation: warehouseGeo
                },
                enableCamera,
                blockUploads
            });
            onShowAlert(t('common.save'), t('settings.deliverySettingsUpdated'), 'success');
        } catch (error) {
            console.error('Error saving delivery config', error);
            onShowAlert('Error', 'Failed to save delivery settings.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    // --- Storage Cleanup Logic ---


    // New: Date-Based Storage Cleanup (Efficient Folder Deletion)


    return (
        <div className="page-container space-y-6">
            <PageHeader
                title={
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-100 text-brand rounded-lg">
                            <Settings size={24} />
                        </div>
                        <span>{t('settings.title')}</span>
                    </div>
                }
                subtitle={t('settings.subtitle')}
            />

            {/* Tab Navigation */}
            <div className="grid grid-cols-1 gap-6">
                {/* Configuration Section */}
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    {/* Route ID Configuration */}
                    <div ref={routeRef} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-4 md:p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                <RefreshCw size={20} className="text-brand" />
                                {t('settings.routeThinking')}
                                <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-medium">{t('settings.autoCounter')}</span>
                            </h2>
                            <button
                                onClick={fetchData}
                                disabled={refreshing}
                                className={`p-2 text-gray-400 hover:text-brand transition-colors ${refreshing ? 'animate-spin' : ''}`}
                                title={t('settings.refreshHint')}
                            >
                                <RefreshCw size={18} />
                            </button>
                        </div>

                        <div className="p-4 md:p-6">
                            <div className="flex flex-col md:flex-row gap-8">
                                <div className="flex-1 space-y-4">
                                    <div className="text-sm text-blue-800 bg-blue-50 p-4 rounded-xl leading-relaxed">
                                        {t('settings.cautionMessage')}
                                    </div>

                                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                                        <span className="text-gray-600 font-medium">{t('settings.currentLastId')}</span>
                                        <span className="text-xl md:text-2xl font-mono font-bold text-gray-900">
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
                                                    value={dailyCount}
                                                    onChange={(e) => setDailyCount(e.target.value)}
                                                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 font-mono"
                                                    placeholder="e.g. 1"
                                                />
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={loading || refreshing}
                                            className="w-full flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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

                    {/* Delivery Configuration */}
                    <div ref={warehouseRef} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-4 md:p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                <MapPin size={20} className="text-brand" />
                                {t('settings.deliveryConfig')}
                            </h2>
                        </div>

                        <div className="p-4 md:p-6">
                            <form onSubmit={handleUpdateDeliveryConfig} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.warehouseName')}</label>
                                            <input
                                                type="text"
                                                value={warehouseName}
                                                onChange={(e) => setWarehouseName(e.target.value)}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                                                placeholder={t('settings.warehousePlaceholder')}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.mapsLink')}</label>
                                            <input
                                                type="text"
                                                value={warehouseGeo}
                                                onChange={handleGeoLinkChange}
                                                className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 font-mono text-sm"
                                                placeholder={t('settings.mapsLinkPlaceholder')}
                                                required
                                            />
                                            <div className="mt-3 text-sm text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-100 leading-relaxed">
                                                {t('settings.shortLinkNote')} {t('settings.shortLinkInstruction')}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('settings.coordinatesCalculated')}</label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <span className="text-xs text-gray-500 block mb-1">{t('settings.latitude')}</span>
                                                <input
                                                    type="text"
                                                    value={warehouseLat}
                                                    readOnly
                                                    className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed font-mono text-sm"
                                                    placeholder="--"
                                                />
                                            </div>
                                            <div>
                                                <span className="text-xs text-gray-500 block mb-1">{t('settings.longitude')}</span>
                                                <input
                                                    type="text"
                                                    value={warehouseLng}
                                                    readOnly
                                                    className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed font-mono text-sm"
                                                    placeholder="--"
                                                />
                                            </div>
                                        </div>
                                        <div className="text-sm text-gray-500 mt-2 leading-relaxed">
                                            {t('settings.coordinatesHint')}
                                        </div>

                                    </div>
                                </div>

                                <div ref={cameraRef} className="pt-6 border-t border-gray-100">
                                    <h3 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                                        <Camera size={16} /> {t('settings.photoDocumentation')}
                                    </h3>
                                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200">
                                        <div>
                                            <div className="font-medium text-gray-900">{t('settings.enablePhotoCapture')}</div>
                                            <div className="text-sm text-gray-500 mt-1.5 leading-relaxed max-w-xl">
                                                {t('settings.enablePhotoCaptureDesc')}
                                            </div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                className="sr-only peer"
                                                checked={enableCamera}
                                                onChange={(e) => setEnableCamera(e.target.checked)}
                                            />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                        </label>
                                    </div>

                                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200 mt-4">
                                        <div className="flex items-start gap-3">
                                            <ShieldAlert className="text-gray-400 mt-1" size={20} />
                                            <div>
                                                <div className="font-medium text-gray-900">{t('settings.emergencyStop')}</div>
                                                <div className="text-sm text-gray-500 mt-1.5 leading-relaxed max-w-lg">
                                                    {t('settings.emergencyStopDesc')}
                                                </div>
                                            </div>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input
                                                type="checkbox"
                                                className="sr-only peer"
                                                checked={blockUploads}
                                                onChange={(e) => setBlockUploads(e.target.checked)}
                                            />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                        </label>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-gray-100 flex flex-wrap justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleResetDeliveryConfig}
                                        disabled={loading || refreshing}
                                        className="flex items-center justify-center gap-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 py-2 px-6 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {t('common.cancel')}
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading || refreshing}
                                        className="flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white py-2 px-6 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {loading ? t('common.loading') : (
                                            <>
                                                <Save size={18} /> {t('common.save')}
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>


                {(userProfile?.role === Role.ADMINISTRATOR || userProfile?.role === Role.MANAGER || userProfile?.role === Role.SUPER_ADMIN) && (
                    <div ref={backupRef} className="scroll-mt-24 space-y-6">
                        <ExportData onShowAlert={onShowAlert} />
                    </div>
                )}
            </div>

            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                variant={confirmModal.variant as any || 'warning'}
                confirmLabel={confirmModal.confirmLabel || t('common.save')}
            />
        </div >
    );
};

export default SystemSettings;
