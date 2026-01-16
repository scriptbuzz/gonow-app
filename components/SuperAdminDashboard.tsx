import React, { useState, useEffect } from 'react';
import {
    LayoutDashboard,
    Users,
    Building2,
    CreditCard,
    Activity,
    Map as MapIcon,
    Search,
    ShieldCheck,
    AlertTriangle,
    CheckCircle,
    // Globe, // Unused
    Info,
    Ticket,
    Database,
    HardDrive,
    Trash2,
    RefreshCw,
    Save,
    MapPin
} from 'lucide-react';
import { AdminService, GlobalStats } from '../services/adminService';
import { Tenant, Role } from '../types';
import { useTranslation } from 'react-i18next';
import AppStatus from './AppStatus';
import ReportIssues from './app-status/ReportIssues';
import { reseedData, SeedingOptions, DEFAULT_SEEDING_OPTIONS, CITY_DEFAULTS } from '../services/clientSeedingService';
import { db, storage } from '../services/firebase';
import { collection, query, where, getDocs, writeBatch, doc, Timestamp, setDoc } from 'firebase/firestore';
import { ref, deleteObject, listAll, StorageReference } from 'firebase/storage';
import { subMonths } from 'date-fns';
import ConfirmationModal from './ConfirmationModal';
import InputModal from './InputModal';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';

// Leaflet imports removed


type Tab = 'OVERVIEW' | 'TENANTS' | 'SUBSCRIPTIONS' | 'HEALTH' | 'ISSUES' | 'DATA';

const SuperAdminDashboard = () => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<Tab>('TENANTS');
    const [stats, setStats] = useState<GlobalStats | null>(null);
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Data Management State
    const [seedingOptions, setSeedingOptions] = useState<SeedingOptions>(DEFAULT_SEEDING_OPTIONS);
    const [isCleaning, setIsCleaning] = useState(false);
    const [cleanupProgress, setCleanupProgress] = useState('');
    const [storageSize, setStorageSize] = useState<string | null>(null);
    const [storageDetails, setStorageDetails] = useState<string | null>(null);
    const [calculatingSize, setCalculatingSize] = useState(false);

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

    // Parse Google Maps Link for Coordinates
    const extractCoordinatesFromUrl = (url: string) => {
        let lat = null;
        let lng = null;
        const standardRegex = /(@|q=|place\/)(-?\d+\.\d+),(-?\d+\.\d+)/;
        const standardMatch = url.match(standardRegex);
        if (standardMatch) {
            lat = standardMatch[2];
            lng = standardMatch[3];
        } else {
            const embedRegex = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/;
            const embedMatch = url.match(embedRegex);
            if (embedMatch) {
                lat = embedMatch[1];
                lng = embedMatch[2];
            }
        }
        if (lat && lng) return { lat, lng };
        return null;
    };

    const onShowAlert = (title: string, message: string, variant: 'success' | 'danger' | 'warning' | 'info' = 'info') => {
        // Simple alert fallback if not passed as prop, or we can use the modal
        setConfirmModal({
            isOpen: true,
            title,
            message,
            variant,
            confirmLabel: 'OK',
            onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
        });
    };

    // New: Date-Based Storage Cleanup
    const handleDateBasedCleanup = async (year: string, month: string) => {
        const folderPath = `tenants/${userProfile?.tenantId}/proofs/year=${year}/month=${parseInt(month)}`;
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
            const deleteFolderRecursively = async (folderRef: StorageReference) => {
                const list = await listAll(folderRef);
                const deleteFilePromises = list.items.map(fileRef => deleteObject(fileRef));
                await Promise.all(deleteFilePromises);
                let count = list.items.length;
                for (const subFolder of list.prefixes) {
                    count += await deleteFolderRecursively(subFolder);
                }
                return count;
            };

            const deletedCount = await deleteFolderRecursively(folderRef);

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
                    const deletedPathSignature = `proofs%2F${year}%2F${month}`;

                    for (const dest of destinations) {
                        if (dest.photos && dest.photos.length > 0) {
                            const originalLen = dest.photos.length;
                            dest.photos = dest.photos.filter((url: string) => !url.includes(deletedPathSignature));
                            if (dest.photos.length !== originalLen) taskModified = true;
                        }
                    }

                    if (taskModified) {
                        batch.update(doc(db, 'routes', docSnap.id), { destinations: destinations });
                        tasksUpdated++;
                        hasUpdates = true;
                    }
                });
                if (hasUpdates) await batch.commit();
            }

            setCleanupProgress(t('settings.cleanupSuccess', { count: deletedCount, tasks: tasksUpdated }));
            onShowAlert('Storage Cleanup', t('settings.cleanupSuccess', { count: deletedCount, tasks: tasksUpdated }), 'success');

        } catch (error: any) {
            console.error("Date cleanup error", error);
            setCleanupProgress(`${t('settings.cleanupFailPrefix')} ${error}`);
            onShowAlert(t('common.unknown'), t('settings.cleanupError'), 'danger');
        } finally {
            setIsCleaning(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [globalStats, tenantList] = await Promise.all([
                AdminService.getGlobalStats(),
                AdminService.getAllTenants()
            ]);
            setStats(globalStats);
            setTenants(tenantList);
        } catch (error) {
            console.error("Failed to load admin data", error);
        } finally {
            setLoading(false);
        }
    };

    const filteredTenants = tenants.filter(tenant =>
        tenant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tenant.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Placeholder Subscription Data Generator
    const getSubscriptionStatus = (tenantId: string) => {
        // Deterministic mock based on ID char
        const plans = ['Basic', 'Professional', 'Enterprise'];
        const status = ['Active', 'Active', 'Active', 'Past Due']; // mostly active
        const index = tenantId.charCodeAt(0) % 3;
        const statusIndex = tenantId.charCodeAt(1) % 4;
        return {
            plan: plans[index],
            status: status[statusIndex],
            renewalDate: new Date(Date.now() + (Math.random() * 1000 * 60 * 60 * 24 * 30)).toLocaleDateString()
        };
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-full">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-[85vh] bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b px-6 py-4 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                        <ShieldCheck className="text-indigo-600" />
                        SaaS Admin Console
                    </h1>
                    <p className="text-slate-500 text-sm">Global System Overview & Management</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={loadData} className="px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg">
                        Refresh Data
                    </button>
                    {/* Future: Add System Actions like "Maintenance Mode" */}
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white border-b px-6 flex gap-6">
                <button
                    onClick={() => setActiveTab('OVERVIEW')}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'OVERVIEW' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    <LayoutDashboard size={18} /> Overview
                </button>
                <button
                    onClick={() => setActiveTab('TENANTS')}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'TENANTS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    <Building2 size={18} /> Tenants ({tenants.length})
                </button>
                <button
                    onClick={() => setActiveTab('SUBSCRIPTIONS')}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'SUBSCRIPTIONS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    <CreditCard size={18} /> Subscriptions
                </button>
                <button
                    onClick={() => setActiveTab('HEALTH')}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'HEALTH' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    <Activity size={18} /> System Health
                </button>
                <button
                    onClick={() => setActiveTab('ISSUES')}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'ISSUES' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    <Ticket size={18} /> Global Issue Tracker
                </button>
                <button
                    onClick={() => setActiveTab('DATA')}
                    className={`py-4 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'DATA' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    <Database size={18} /> Data Management
                </button>
            </div>

            {/* Content Area */}
            <div className="p-6 flex-1 overflow-y-auto">
                {activeTab === 'ISSUES' && (
                    <div className="space-y-6">
                        <ReportIssues onConfirm={() => { }} tenants={tenants} />
                    </div>
                )}
                {activeTab === 'OVERVIEW' && stats && (
                    <div className="space-y-6">
                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white p-6 rounded-xl border shadow-sm">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">Total Tenants</p>
                                        <h3 className="text-3xl font-bold text-slate-900 mt-2">{stats.totalTenants}</h3>
                                    </div>
                                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                                        <Building2 size={24} />
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border shadow-sm">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">Total Users</p>
                                        <h3 className="text-3xl font-bold text-slate-900 mt-2">{stats.totalUsers}</h3>
                                    </div>
                                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                                        <Users size={24} />
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border shadow-sm">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">Active Routes</p>
                                        <h3 className="text-3xl font-bold text-slate-900 mt-2">{stats.activeRoutes}</h3>
                                    </div>
                                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                                        <MapIcon size={24} />
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border shadow-sm">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">System Issues</p>
                                        <h3 className="text-3xl font-bold text-slate-900 mt-2">{stats.activeSystemIssues}</h3>
                                    </div>
                                    <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                                        <AlertTriangle size={24} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Global Map Placeholder */}
                        {/* Global Map Removed as requested */}
                    </div>
                )}

                {activeTab === 'TENANTS' && (
                    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                        <div className="p-4 border-b flex items-center gap-4">
                            <div className="relative flex-1 max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search tenants..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10 w-full p-2 border rounded-lg bg-slate-50 focus:bg-white transition-colors"
                                />
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-600 font-medium border-b">
                                    <tr>
                                        <th className="px-6 py-3">Tenant Name</th>
                                        <th className="px-6 py-3">ID</th>
                                        <th className="px-6 py-3">Created Date</th>
                                        <th className="px-6 py-3">Created By</th>
                                        <th className="px-6 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {filteredTenants.map(tenant => (
                                        <tr key={tenant.id} className="hover:bg-slate-50/50">
                                            <td className="px-6 py-4 font-medium text-slate-900">{tenant.name}</td>
                                            <td className="px-6 py-4 font-mono text-slate-500 text-xs">{tenant.id}</td>
                                            <td className="px-6 py-4 text-slate-600">{new Date(tenant.createdAt).toLocaleDateString()}</td>
                                            <td className="px-6 py-4 text-slate-600 font-mono text-xs">{tenant.createdBy}</td>
                                            <td className="px-6 py-4 text-right">
                                                <button className="text-indigo-600 hover:text-indigo-800 font-medium text-xs">Manage</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'SUBSCRIPTIONS' && (
                    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                        <div className="p-4 border-b bg-yellow-50/50">
                            <p className="text-sm text-yellow-700 flex items-center gap-2">
                                <Info size={16} />
                                This view shows current subscription tiers and statuses. Billing integration pending.
                            </p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 text-slate-600 font-medium border-b">
                                    <tr>
                                        <th className="px-6 py-3">Tenant</th>
                                        <th className="px-6 py-3">Plan Type</th>
                                        <th className="px-6 py-3">Status</th>
                                        <th className="px-6 py-3">Next Renewal</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {tenants.map(tenant => {
                                        const sub = getSubscriptionStatus(tenant.id);
                                        return (
                                            <tr key={tenant.id} className="hover:bg-slate-50/50">
                                                <td className="px-6 py-4 font-medium text-slate-900">{tenant.name}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold
                                                        ${sub.plan === 'Enterprise' ? 'bg-purple-100 text-purple-700' :
                                                            sub.plan === 'Professional' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}
                                                    `}>
                                                        {sub.plan}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`flex items-center gap-1 text-xs font-medium
                                                        ${sub.status === 'Active' ? 'text-emerald-600' : 'text-red-600'}
                                                    `}>
                                                        {sub.status === 'Active' ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                                                        {sub.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-slate-600">{sub.renewalDate}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'HEALTH' && (
                    <div className="space-y-6">
                        {/* We reuse the AppStatus component but it might need to be wrapped or adjusted if it relies on context strictly */}
                        {/* For now, we'll render it as is, since Super Admin context enables global view within it */}
                        <div className="bg-white rounded-xl border shadow-sm p-6">
                            <h3 className="text-lg font-bold text-slate-900 mb-4">System Health & Logs</h3>
                            <AppStatus onConfirm={() => { }} tenants={tenants} />
                        </div>
                    </div>
                )}


                {activeTab === 'DATA' && (
                    <div className="space-y-6">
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

                        {/* Reseed Section */}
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
                                                            // Refresh dashboard data too
                                                            loadData();
                                                            onShowAlert(t('appStatus.success'), t('settings.reseedSuccess'), 'success');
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

                        {/* Storage Analyzer Card */}
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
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
                                                    const { functions } = await import('../services/firebase');
                                                    const { httpsCallable } = await import('firebase/functions');

                                                    const getStatsFn = httpsCallable(functions, 'getStorageStats');
                                                    const result = await getStatsFn();
                                                    const data = result.data as any;

                                                    if (!data || !data.storage) throw new Error('Invalid response');

                                                    const totalMb = data.storage.totalBytes / (1024 * 1024);
                                                    const totalGb = totalMb / 1024;
                                                    const sizeStr = totalGb > 1 ? `${totalGb.toFixed(2)} GB` : `${totalMb.toFixed(2)} MB`;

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
                confirmLabel={confirmModal.confirmLabel || 'Confirm'}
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
export default SuperAdminDashboard;
