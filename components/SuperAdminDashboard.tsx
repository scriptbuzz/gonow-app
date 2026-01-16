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
    Info
} from 'lucide-react';
import { AdminService, GlobalStats } from '../services/adminService';
import { Tenant, Role } from '../types';
import { useTranslation } from 'react-i18next';
import AppStatus from './AppStatus';

// Leaflet imports removed


type Tab = 'OVERVIEW' | 'TENANTS' | 'SUBSCRIPTIONS' | 'HEALTH';

const SuperAdminDashboard = () => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<Tab>('TENANTS');
    const [stats, setStats] = useState<GlobalStats | null>(null);
    const [tenants, setTenants] = useState<Tenant[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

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
            </div>

            {/* Content Area */}
            <div className="p-6 flex-1 overflow-y-auto">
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
            </div>
        </div>
    );
};

export default SuperAdminDashboard;
