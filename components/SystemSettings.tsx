import React, { useState, useEffect, useRef } from 'react';
import { Settings, Save, AlertTriangle, RefreshCw, MapPin, Camera, Trash2, HardDrive, ShieldAlert, Database } from 'lucide-react';
import { getCurrentRouteId, setDailyCounter, getDeliveryConfig, saveDeliveryConfig } from '../services/RouteService';
import { useTranslation } from 'react-i18next';
import { db, storage } from '../services/firebase';
import { collection, query, where, getDocs, writeBatch, doc, Timestamp, setDoc } from 'firebase/firestore';
import { ref, deleteObject, listAll, StorageReference, getMetadata } from 'firebase/storage';
import ConfirmationModal from './ConfirmationModal';
import InputModal from './InputModal';
import { subDays, subMonths } from 'date-fns';
import { PageHeader } from './PageHeader';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';
import ExportData from './ExportData';
import { reseedData, SeedingOptions, DEFAULT_SEEDING_OPTIONS, CITY_DEFAULTS } from '../services/clientSeedingService';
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
    const [seedingOptions, setSeedingOptions] = useState<SeedingOptions>(DEFAULT_SEEDING_OPTIONS);

    // Storage Management State
    const [blockUploads, setBlockUploads] = useState(false);

    // Initial Config State for Comparison
    const [initialConfig, setInitialConfig] = useState<{
        warehouseName: string;
        warehouseGeo: string;
        enableCamera: boolean;
        blockUploads: boolean;
    } | null>(null);

    const [isCleaning, setIsCleaning] = useState(false);
    const [cleanupProgress, setCleanupProgress] = useState('');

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

    const [inputModal, setInputModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        expectedValue: string;
        onConfirm: (val: string) => void;
    }>({ isOpen: false, title: '', message: '', expectedValue: '', onConfirm: () => { } });

    // Storage Size State
    const [storageSize, setStorageSize] = useState<string | null>(null);
    const [storageDetails, setStorageDetails] = useState<string | null>(null);
    const [calculatingSize, setCalculatingSize] = useState(false);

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

            // Load Seeding Options from tenant config
            const configData = config as any;
            if (configData?.seedingDefaults) {
                const savedOptions = configData.seedingDefaults as SeedingOptions;
                const mergedOptions = { ...seedingOptions, ...savedOptions };

                // Backfill warehouse defaults if missing for the selected city
                if (!mergedOptions.warehouseLocation && mergedOptions.city && CITY_DEFAULTS[mergedOptions.city]) {
                    mergedOptions.warehouseLocation = CITY_DEFAULTS[mergedOptions.city];
                }

                setSeedingOptions(mergedOptions);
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
    const handleDateBasedCleanup = async (year: string, month: string) => {
        const folderPath = `tenants/${userProfile?.tenantId}/proofs/year=${year}/month=${parseInt(month)}`;
        // const confirmMsg = `DANGER: This will delete ALL photos in folder '${folderPath}'. Ensure you have backed up any needed data. Type "DELETE" to confirm.`;

        setInputModal({
            isOpen: true,
            title: t('settings.confirmBulkDelete'),
            message: t('settings.confirmBulkDeleteMsg', { path: folderPath }),
            expectedValue: 'DELETE',
            onConfirm: () => executeDateBasedCleanup(year, month, folderPath)
        });
    };

    const executeDateBasedCleanup = async (year: string, month: string, folderPath: string) => {
        setIsCleaning(true);
        setCleanupProgress(t('settings.cleaning', { path: folderPath }));

        try {
            const folderRef = ref(storage, folderPath);
            // Note: Firebase Storage client SDK does NOT support recursive delete of folders directly.
            // We must list all items and delete them.
            // This can be slow for thousands of files, but for a month it might be okay or require Cloud Functions.
            // For client-side, we will listAll() and delete.

            // Problem: listAll only lists current directory. It doesn't crawl subdirectories (RouteIDs).
            // Strategy: List RouteID folders in Month -> List Files in RouteID -> Delete Files.


            // Helper function for deep recursive deletion
            const deleteFolderRecursively = async (folderRef: StorageReference) => {
                const list = await listAll(folderRef);

                // 1. Delete all files in this folder
                const deleteFilePromises = list.items.map(fileRef => deleteObject(fileRef));
                await Promise.all(deleteFilePromises);
                let count = list.items.length;

                // 2. Recursively process all subfolders (prefixes)
                for (const subFolder of list.prefixes) {
                    count += await deleteFolderRecursively(subFolder);
                }

                return count;
            };

            // Start recursive delete from year/month root
            // This handles any structure: /YYYY/MM/Route/file.jpg OR /YYYY/MM/DD/Route/file.jpg
            const deletedCount = await deleteFolderRecursively(folderRef);

            setCleanupProgress(t('settings.cleanupSuccess', { count: deletedCount, tasks: '...' })); // Updated later or part of success msg? 
            // Wait, I need tasksUpdated count *after* this step.
            // I'll update progress message at end.

            // 2. Sync Firestore: Remove references to these deleted photos from Tasks
            // This prevents broken image links in the UI.
            const startOfMonth = new Date(parseInt(year), parseInt(month) - 1, 1);
            const endOfMonth = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);

            const tasksRef = collection(db, 'routes');
            const q = query(
                tasksRef,
                where('tenantId', '==', userProfile?.tenantId),
                where('dueDate', '>=', Timestamp.fromDate(startOfMonth)),
                where('dueDate', '<=', Timestamp.fromDate(endOfMonth))
            );

            const snapshot = await getDocs(q);
            let tasksUpdated = 0;
            const batchSize = 50;
            const chunks = [];
            for (let i = 0; i < snapshot.size; i += batchSize) {
                chunks.push(snapshot.docs.slice(i, i + batchSize));
            }

            for (const chunk of chunks) {
                const batch = writeBatch(db);
                let hasUpdates = false;

                chunk.forEach(docSnap => {
                    const task = docSnap.data();
                    let taskModified = false;
                    const destinations = task.destinations || [];

                    // Filter out photos that match the deleted folder path
                    // Path pattern: /proofs/YYYY/MM/
                    // In URL this looks like: .../proofs%2FYYYY%2FMM%2F...
                    const deletedPathSignature = `proofs%2F${year}%2F${month}`;

                    for (const dest of destinations) {
                        if (dest.photos && dest.photos.length > 0) {
                            const originalLen = dest.photos.length;
                            // Keep photos that naturally DO NOT Match the deleted path
                            // (e.g. keep old /task_photos/ ones if any exist, or different folders)
                            dest.photos = dest.photos.filter((url: string) => !url.includes(deletedPathSignature));

                            if (dest.photos.length !== originalLen) {
                                taskModified = true;
                            }
                        }
                    }

                    if (taskModified) {
                        batch.update(doc(db, 'routes', docSnap.id), { destinations: destinations });
                        tasksUpdated++;
                        hasUpdates = true;
                    }
                });

                if (hasUpdates) {
                    await batch.commit();
                }
            }

            setCleanupProgress(t('settings.cleanupSuccess', { count: deletedCount, tasks: tasksUpdated }));
            onShowAlert('Storage Cleanup', t('settings.cleanupSuccess', { count: deletedCount, tasks: tasksUpdated }), 'success');

        } catch (error) {
            console.error("Date cleanup error", error);
            setCleanupProgress(`${t('settings.cleanupFailPrefix')} ${error}`);
            onShowAlert(t('common.unknown'), t('settings.cleanupError'), 'danger');
        } finally {
            setIsCleaning(false);
        }
    };

    const [activeTab, setActiveTab] = useState<'config' | 'maintenance'>('config');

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
            <div className="flex p-1 bg-gray-100/80 rounded-xl mb-6">
                <button
                    onClick={() => setActiveTab('config')}
                    className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${activeTab === 'config'
                        ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
                        }`}
                >
                    <Settings size={18} />
                    {t('settings.deliveryConfig')} & Values
                </button>
                {userProfile?.role === Role.SUPER_ADMIN && (
                    <button
                        onClick={() => setActiveTab('maintenance')}
                        className={`flex-1 py-3 px-4 rounded-lg text-sm font-medium transition-all duration-200 flex items-center justify-center gap-2 ${activeTab === 'maintenance'
                            ? 'bg-white text-gray-900 shadow-sm ring-1 ring-black/5'
                            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'
                            }`}
                    >
                        <HardDrive size={18} />
                        {t('settings.cleanupOptimize')} (Super Admin)
                    </button>
                )}
            </div>

            {/* Reseed Progress Overlay */}
            {isCleaning && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200 text-center">
                        <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                            <Database size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">{t('common.processing')}</h3>
                        <p className="text-gray-500 mb-6">{cleanupProgress}</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6">
                {/* --- CONFIGURATION TAB --- */}
                {activeTab === 'config' && (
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
                )}

                {activeTab === 'maintenance' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        {/* Super Administrator Danger Zone */}
                        {userProfile?.role === Role.SUPER_ADMIN && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                                <div className="p-4 md:p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                        <Database size={20} className="text-indigo-600" />
                                        Data Management (Super Admin)
                                    </h2>
                                </div>
                                <div className="p-4 md:p-6">
                                    <div className="space-y-6">
                                        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                            <div>
                                                <h3 className="font-semibold text-gray-900">{t('settings.reseed')}</h3>
                                                <p className="text-sm text-gray-500 mt-1 max-w-xl">
                                                    {t('settings.reseedDesc')}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    setInputModal({
                                                        isOpen: true,
                                                        title: t('settings.reseedConfirmTitle'),
                                                        message: t('settings.reseedConfirmMsg'),
                                                        expectedValue: "RESEED",
                                                        onConfirm: async () => {
                                                            try {
                                                                setIsCleaning(true);
                                                                setCleanupProgress(t('common.processing'));
                                                                await reseedData(setCleanupProgress, seedingOptions);
                                                                await refreshUsers();
                                                                onShowAlert(t('appStatus.success'), t('settings.reseedSuccess'), 'success');
                                                                fetchData();
                                                            } catch (e: any) {
                                                                console.error(e);
                                                                const errorMessage = e.message || t('common.unknown');
                                                                onShowAlert(t('appStatus.failure'), `${t('common.unknown')}: ${errorMessage}`, 'danger');
                                                            } finally {
                                                                setIsCleaning(false);
                                                            }
                                                        }
                                                    });
                                                }}
                                                disabled={isCleaning}
                                                className="whitespace-nowrap flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors shadow-sm disabled:opacity-50"
                                            >
                                                <RefreshCw className={isCleaning ? "animate-spin" : ""} size={18} />
                                                {t('settings.primaryReseed')}
                                            </button>
                                        </div>

                                        <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 space-y-4">
                                            <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                                                <Database size={14} /> {t('settings.seedingConfig')}
                                            </h4>

                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                <div className="md:col-span-2 lg:col-span-1">
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Target Location</label>
                                                    <select
                                                        value={seedingOptions.city}
                                                        onChange={(e) => {
                                                            const newCity = e.target.value as any;
                                                            // Auto-populate warehouse defaults based on city
                                                            const defaultWarehouse = CITY_DEFAULTS[newCity];

                                                            setSeedingOptions({
                                                                ...seedingOptions,
                                                                city: newCity,
                                                                warehouseLocation: defaultWarehouse
                                                            });
                                                        }}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 font-medium"
                                                    >
                                                        <option value="Dubai, UAE">Dubai, UAE</option>
                                                        <option value="Amman, Jordan">Amman, Jordan</option>
                                                        <option value="Doha, Qatar">Doha, Qatar</option>
                                                        <option value="Riyadh, KSA">Riyadh, KSA</option>
                                                    </select>
                                                </div>
                                                <div className="md:col-span-2 lg:col-span-2">
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Target Industry</label>
                                                    <select
                                                        value={seedingOptions.industry}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, industry: e.target.value as any })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 font-medium"
                                                    >
                                                        <option value="general">General Logistics (Mix)</option>
                                                        <option value="auto">Automotive (Car Parts Distribution)</option>
                                                        <option value="pharma">Pharmaceuticals (Meds Distribution)</option>
                                                        <option value="construction">Construction (Building Materials)</option>
                                                        <option value="qameh">Qameh AlBarakeh (Local Grains & Flour)</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Total Customers</label>
                                                    <input
                                                        type="number"
                                                        value={seedingOptions.numCustomers}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, numCustomers: parseInt(e.target.value) || 0 })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Total Products</label>
                                                    <input
                                                        type="number"
                                                        value={seedingOptions.numProducts}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, numProducts: parseInt(e.target.value) || 0 })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Total Employees</label>
                                                    <input
                                                        type="number"
                                                        value={seedingOptions.numEmployees}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, numEmployees: parseInt(e.target.value) || 0 })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">History Window (Days)</label>
                                                    <input
                                                        type="number"
                                                        value={seedingOptions.daysBack}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, daysBack: parseInt(e.target.value) || 0 })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Routes Per Employee/Day</label>
                                                    <input
                                                        type="number"
                                                        value={seedingOptions.routesPerEmployee}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, routesPerEmployee: parseInt(e.target.value) || 0 })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">{t('settings.customersPerRouteMax')}</label>
                                                    <input
                                                        type="number"
                                                        value={seedingOptions.customersPerRouteMax}
                                                        onChange={(e) => setSeedingOptions({ ...seedingOptions, customersPerRouteMax: parseInt(e.target.value) || 0 })}
                                                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
                                                <div className="md:col-span-2">
                                                    <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase flex items-center gap-1">
                                                        <MapPin size={12} /> Desired Central Distribution Point (Optional)
                                                    </label>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <input
                                                            type="text"
                                                            placeholder="Warehouse Name (e.g. My Hub)"
                                                            value={seedingOptions.warehouseLocation?.name || ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setSeedingOptions(prev => ({
                                                                    ...prev,
                                                                    warehouseLocation: val ? { ...prev.warehouseLocation!, name: val, geo: prev.warehouseLocation?.geo || '', lat: prev.warehouseLocation?.lat || 0, lng: prev.warehouseLocation?.lng || 0 } : undefined
                                                                }));
                                                            }}
                                                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200"
                                                        />
                                                        <input
                                                            type="text"
                                                            placeholder="Google Maps Link"
                                                            value={seedingOptions.warehouseLocation?.geo || ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                if (!val) {
                                                                    setSeedingOptions(prev => ({ ...prev, warehouseLocation: undefined }));
                                                                    return;
                                                                }
                                                                const coords = extractCoordinatesFromUrl(val);
                                                                if (coords) {
                                                                    setSeedingOptions(prev => ({
                                                                        ...prev,
                                                                        warehouseLocation: {
                                                                            name: prev.warehouseLocation?.name || 'Custom Hub',
                                                                            geo: val,
                                                                            lat: parseFloat(coords.lat),
                                                                            lng: parseFloat(coords.lng)
                                                                        }
                                                                    }));
                                                                } else {
                                                                    // Keeps typing but doesn't set valid coords yet
                                                                    setSeedingOptions(prev => ({
                                                                        ...prev,
                                                                        warehouseLocation: {
                                                                            name: prev.warehouseLocation?.name || 'Custom Hub',
                                                                            geo: val,
                                                                            lat: 0,
                                                                            lng: 0
                                                                        }
                                                                    }));
                                                                }
                                                            }}
                                                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-200 font-mono text-xs"
                                                        />
                                                    </div>

                                                </div>
                                            </div>


                                            <div className="flex justify-end pt-2">
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        if (!userProfile?.tenantId) return;
                                                        setLoading(true);
                                                        try {
                                                            await setDoc(doc(db, 'config', userProfile.tenantId), { seedingDefaults: seedingOptions }, { merge: true });
                                                            onShowAlert('Success', 'Seeding configuration saved for your tenant', 'success');
                                                        } catch (e) {
                                                            onShowAlert('Error', 'Failed to save seeding options', 'danger');
                                                        } finally {
                                                            setLoading(false);
                                                        }
                                                    }}
                                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors uppercase tracking-wider"
                                                >
                                                    <Save size={14} /> Save Seeding Defaults
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Storage Maintenance */}
                        {/* Storage Analyzer Card */}
                        <div ref={storageRef} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                    <HardDrive size={20} className="text-indigo-600" />
                                    {t('settings.storageAnalyzerTitle')}
                                </h2>
                            </div>
                            <div className="p-6">
                                <div className="flex flex-col md:flex-row gap-6 items-start justify-between">
                                    <div className="flex-1 w-full">
                                    </div>

                                    <button
                                        type="button"
                                        disabled={calculatingSize}
                                        onClick={() => {
                                            const calc = async () => {
                                                setCalculatingSize(true);
                                                setStorageSize(null);
                                                setStorageDetails(null);
                                                try {
                                                    // Use Cloud Function for fast server-side calculation
                                                    const { functions } = await import('../services/firebase');
                                                    const { httpsCallable } = await import('firebase/functions');

                                                    const getStatsFn = httpsCallable(functions, 'getStorageStats');
                                                    const result = await getStatsFn();
                                                    const data = result.data as any; // typed as StatsResponse

                                                    if (!data || !data.storage) throw new Error('Invalid response');

                                                    // Format Storage Stats
                                                    const totalMb = data.storage.totalBytes / (1024 * 1024);
                                                    const totalGb = totalMb / 1024;
                                                    const sizeStr = totalGb > 1 ? `${totalGb.toFixed(2)} GB` : `${totalMb.toFixed(2)} MB`;

                                                    // Build a detailed report string or component
                                                    // Since state is string, we'll format a nice text block or we can change state type later.
                                                    // For now, let's keep it simple string but elaborate.

                                                    const summary = `${sizeStr} • ${data.storage.totalFiles} Files`;
                                                    setStorageSize(summary);

                                                    const folderDetails = Object.entries(data.storage.folders).map(([name, stats]: [string, any]) => {
                                                        const sMb = stats.size / (1024 * 1024);
                                                        return `${name}: ${sMb.toFixed(1)} MB (${stats.count} files)`;
                                                    }).join('\n');

                                                    const dbDetails = Object.entries(data.firestore.collections).map(([name, stats]: [string, any]) => {
                                                        const kb = (stats.approxSize || 0) / 1024;
                                                        const sizeStr = kb > 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb.toFixed(2)} KB`;
                                                        return `DB/${name}: ${stats.count} docs (~ ${sizeStr})`;
                                                    }).join('\n');

                                                    const totalFsKb = (data.firestore.totalApproxBytes || 0) / 1024;
                                                    const totalFsStr = totalFsKb > 1024 ? `${(totalFsKb / 1024).toFixed(2)} MB` : `${totalFsKb.toFixed(2)} KB`;

                                                    setStorageDetails(`-- ${t('settings.storageFolders')} --\n${folderDetails || t('common.none')}\n\n-- ${t('settings.firestoreEstimated')} --\n${t('settings.totalDocs')} ${data.firestore.totalDocuments} (${totalFsStr})\n${dbDetails}`);

                                                } catch (e: any) {
                                                    console.error(e);
                                                    onShowAlert('Error', `Failed to calculate: ${e.message}`, 'danger');
                                                } finally {
                                                    setCalculatingSize(false);
                                                }
                                            };
                                            calc();
                                        }}
                                        className="h-11 px-6 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shrink-0 whitespace-nowrap"
                                    >
                                        {calculatingSize ? (
                                            <>
                                                <RefreshCw className="animate-spin" size={16} />
                                                <span>Scanning Cloud...</span>
                                            </>
                                        ) : (
                                            <>
                                                <RefreshCw size={16} />
                                                <span>{t('common.calculateUsage')}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                {storageDetails && (
                                    <pre className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200 text-xs font-mono text-gray-700 whitespace-pre-wrap leading-relaxed">
                                        {storageDetails}
                                    </pre>
                                )}
                            </div>
                        </div>

                        {/* Bulk Storage Cleanup Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                                    <Trash2 size={20} className="text-indigo-600" />
                                    {t('settings.bulkDelete')}
                                </h2>
                            </div>
                            <div className="p-6">
                                <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                                    <div className="max-w-2xl">
                                        <p className="text-sm text-gray-600 leading-relaxed mb-4 md:mb-0">
                                            {t('settings.bulkDeleteDesc')}
                                        </p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2 w-full md:w-auto">
                                        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-end">
                                            <input
                                                type="number"
                                                id="cleanYear"
                                                defaultValue={subMonths(new Date(), 1).getFullYear()}
                                                className="w-24 px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                                                placeholder="YYYY"
                                            />
                                            <select
                                                id="cleanMonth"
                                                defaultValue={(subMonths(new Date(), 1).getMonth() + 1).toString().padStart(2, '0')}
                                                className="w-32 px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-gray-50 outline-none focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
                                            >
                                                {Array.from({ length: 12 }, (_, i) => {
                                                    const monthNum = i + 1;
                                                    const monthStr = monthNum.toString().padStart(2, '0');
                                                    const date = new Date(2000, i, 1);
                                                    const name = date.toLocaleString('default', { month: 'long' });
                                                    return <option key={monthNum} value={monthStr}>{name}</option>;
                                                })}
                                            </select>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const y = (document.getElementById('cleanYear') as HTMLInputElement).value;
                                                    const m = (document.getElementById('cleanMonth') as HTMLSelectElement).value;
                                                    if (y && m) handleDateBasedCleanup(y, m);
                                                }}
                                                disabled={isCleaning}
                                                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                            >
                                                {isCleaning ? <RefreshCw className="animate-spin" size={16} /> : <Trash2 size={16} />}
                                                {t('settings.deleteFolder')}
                                            </button>
                                        </div>
                                        {cleanupProgress && (
                                            <div className="text-xs font-mono text-indigo-600 bg-indigo-50 p-2 rounded w-full text-right">
                                                {cleanupProgress}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Backup & Restore Section */}
                        {(userProfile?.role === Role.ADMINISTRATOR || userProfile?.role === Role.MANAGER) && (
                            <div ref={backupRef} className="scroll-mt-24 space-y-6">
                                <ExportData onShowAlert={onShowAlert} />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modals */}
            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                variant={confirmModal.variant as any || 'warning'}
                confirmLabel={confirmModal.confirmLabel || t('common.save')}
            />

            <InputModal
                isOpen={inputModal.isOpen}
                onClose={() => setInputModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={inputModal.onConfirm}
                title={inputModal.title}
                message={inputModal.message}
                expectedValue={inputModal.expectedValue}
                placeholder={`Type "${inputModal.expectedValue}" to confirm`}
                confirmLabel="Delete Everything"
            />
        </div >
    );
};

export default SystemSettings;
