import React, { useState, useEffect } from 'react';
import { Settings, Save, AlertTriangle, RefreshCw, MapPin } from 'lucide-react';
import { getCurrentRouteId, setDailyCounter, getDeliveryConfig, saveDeliveryConfig } from '../services/TaskService';
import { useTranslation } from 'react-i18next';

interface SystemSettingsProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
}

const SystemSettings: React.FC<SystemSettingsProps> = ({ onShowAlert }) => {
    const { t } = useTranslation();
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [dailyCount, setDailyCount] = useState<string>('');
    const [warehouseName, setWarehouseName] = useState('');
    const [warehouseLat, setWarehouseLat] = useState('');
    const [warehouseLng, setWarehouseLng] = useState('');
    const [warehouseGeo, setWarehouseGeo] = useState('');
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const fetchData = async () => {
        setRefreshing(true);
        try {
            const [id, config] = await Promise.all([
                getCurrentRouteId(),
                getDeliveryConfig()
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
        } catch (error) {
            console.error("Error fetching settings", error);
            onShowAlert('Error', 'Failed to fetch system settings', 'danger');
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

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
                if (!confirm(t('settings.confirmLower'))) {
                    return;
                }
            }
        }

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
            await setDailyCounter(targetLastCount >= 0 ? targetLastCount : 0);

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

    const handleUpdateDeliveryConfig = async (e: React.FormEvent) => {
        e.preventDefault();
        const lat = parseFloat(warehouseLat);
        const lng = parseFloat(warehouseLng);

        if (!warehouseGeo) {
            onShowAlert('Missing Link', 'Google Maps Link is required.', 'warning');
            return;
        }

        // Specific check for short links
        if (warehouseGeo.includes('goo.gl') || warehouseGeo.includes('maps.app.goo.gl')) {
            onShowAlert(
                'Short Link Detected',
                'Short links (goo.gl, maps.app.goo.gl) do not contain coordinates. Please open the link in your browser first, wait for it to load, and then copy the FULL URL from the address bar.',
                'warning'
            );
            return;
        }

        if (isNaN(lat) || isNaN(lng)) {
            onShowAlert('Invalid Coordinates', 'Could not extract valid coordinates. Please ensure you are pasting the full Google Maps URL (containing @lat,lng).', 'warning');
            return;
        }

        setLoading(true);
        try {
            await saveDeliveryConfig({
                warehouseLocation: {
                    name: warehouseName,
                    coordinates: { lat, lng },
                    geoLocation: warehouseGeo
                }
            });
            onShowAlert('Saved', 'Delivery settings updated successfully.', 'success');
        } catch (error) {
            console.error('Error saving delivery config', error);
            onShowAlert('Error', 'Failed to save delivery settings.', 'danger');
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
                            onClick={fetchData}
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

                {/* Delivery Configuration */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                            <MapPin size={20} className="text-indigo-600" />
                            Delivery Configuration
                        </h2>
                    </div>

                    <div className="p-6">
                        <form onSubmit={handleUpdateDeliveryConfig} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse / Start Location Name</label>
                                        <input
                                            type="text"
                                            value={warehouseName}
                                            onChange={(e) => setWarehouseName(e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                                            placeholder="e.g. Main Warehouse"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Google Maps Link (Required)</label>
                                        <input
                                            type="text"
                                            value={warehouseGeo}
                                            onChange={handleGeoLinkChange}
                                            className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500 font-mono text-sm"
                                            placeholder="https://www.google.com/maps/..."
                                            required
                                        />
                                        <div className="mt-2 text-xs text-gray-500 space-y-1">
                                            <p className="flex items-start gap-1">
                                                <AlertTriangle size={12} className="mt-0.5 text-amber-500 shrink-0" />
                                                <span><strong>Note:</strong> Short links (goo.gl, maps.app.goo.gl) are NOT supported.</span>
                                            </p>
                                            <p>Please open the link, let it load, then copy the full URL (containing @lat,lng) from the address bar.</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Coordinates (Calculated)</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <span className="text-xs text-gray-500 block mb-1">Latitude</span>
                                            <input
                                                type="text"
                                                value={warehouseLat}
                                                readOnly
                                                className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed font-mono text-sm"
                                                placeholder="--"
                                            />
                                        </div>
                                        <div>
                                            <span className="text-xs text-gray-500 block mb-1">Longitude</span>
                                            <input
                                                type="text"
                                                value={warehouseLng}
                                                readOnly
                                                className="w-full px-4 py-2 border border-gray-200 bg-gray-50 text-gray-500 rounded-lg outline-none cursor-not-allowed font-mono text-sm"
                                                placeholder="--"
                                            />
                                        </div>
                                    </div>
                                    <p className="text-xs text-indigo-500">
                                        Coordinates are auto-extracted from the valid full URL.
                                    </p>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-gray-100 flex justify-end">
                                <button
                                    type="submit"
                                    disabled={loading || refreshing}
                                    className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-6 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? 'Saving...' : (
                                        <>
                                            <Save size={18} /> Save Settings
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SystemSettings;
