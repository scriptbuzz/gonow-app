import React, { useMemo, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area, LineChart, Line, Legend
} from 'recharts';
import {
    TrendingUp, TrendingDown, Users, Package, CheckCircle2,
    Clock, MapPin, AlertCircle, Activity, ArrowRight,
    Truck, Calendar, LayoutDashboard, Search, Filter, RefreshCw, Wrench
} from 'lucide-react';
import { format, subDays, startOfDay, endOfDay, isSameDay } from 'date-fns';
import { Route, Status, Customer, User, Role, Vehicle } from '../types';
import { getRoutesLiteByDateRange } from '../services/RouteService';
import { VehicleService } from '../services/vehicleService';
import { PageHeader } from './PageHeader';
import LoadingScreen from './LoadingScreen';
import RefreshButton from './UI/RefreshButton';

interface LogisticsDashboardProps {
    users: User[];
    routes: Route[];
    customers: Customer[];
    onRouteClick: (route: Route) => void;
    onViewChange: (view: any) => void; // Using any to avoid importing AppView here or just import it
}

const COLORS = {
    primary: '#4f46e5', // indigo-600
    success: '#10b981', // emerald-500
    warning: '#f59e0b', // amber-500
    danger: '#ef4444',  // red-500
    info: '#0ea5e9',    // sky-500
    neutral: '#94a3b8', // slate-400
    vibrant: ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4']
};

const Aesthetics = {
    glass: "bg-white/80 backdrop-blur-md border border-white/20 shadow-xl",
    card: "bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 group",
    gradientBlue: "bg-gradient-to-br from-indigo-500 to-blue-600 text-white",
    gradientEmerald: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white",
    gradientAmber: "bg-gradient-to-br from-amber-500 to-orange-600 text-white",
    gradientRose: "bg-gradient-to-br from-rose-500 to-pink-600 text-white",
};

const LogisticsDashboard: React.FC<LogisticsDashboardProps> = ({ users, routes: initialRoutes, customers, onRouteClick, onViewChange }) => {
    const { t, i18n } = useTranslation();
    const isArabic = i18n.language === 'ar';
    const [localRoutes, setLocalRoutes] = useState<Route[]>(initialRoutes);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const start = startOfDay(subDays(new Date(), 7));
            const end = endOfDay(new Date());

            // Fetch Routes and Vehicles in parallel
            const [fetchedRoutes, fetchedVehicles] = await Promise.all([
                getRoutesLiteByDateRange(start, end),
                VehicleService.getAll()
            ]);

            setLocalRoutes(fetchedRoutes);
            setVehicles(fetchedVehicles);
            setLastUpdated(new Date());
        } catch (error) {
            console.error("Dashboard data fetch failed:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // Auto-refresh data every 5 minutes
    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 300000);
        return () => clearInterval(interval);
    }, []);

    // Stats Calculations
    const stats = useMemo(() => {
        const today = new Date();
        const todayRoutes = localRoutes.filter(r => isSameDay(new Date(r.dueDate), today));
        const completedToday = todayRoutes.filter(r => r.status === Status.COMPLETED).length;

        // Total Stops Today
        const totalStopsToday = todayRoutes.reduce((sum, r) => sum + (r.destinations?.length || 0), 0);
        const completedStopsToday = todayRoutes.reduce((sum, r) =>
            sum + (r.destinations?.filter(d => d.isCompleted).length || 0), 0
        );

        const activeDrivers = users.filter(u =>
            (u.role === Role.EMPLOYEE || u.role === Role.MANAGER) &&
            localRoutes.some(r => r.assignedTo === u.id && isSameDay(new Date(r.dueDate), today))
        ).length;

        const totalVehicles = vehicles.length;
        const activeVehicles = vehicles.filter(v => v.status === 'ACTIVE').length;
        const maintenanceVehicles = vehicles.filter(v => v.status === 'MAINTENANCE').length;
        const fleetAvailability = totalVehicles > 0 ? (activeVehicles / totalVehicles) * 100 : 0;
        const completionRate = totalStopsToday > 0 ? (completedStopsToday / totalStopsToday) * 100 : 0;

        return {
            todayRoutes: todayRoutes.length,
            completedToday,
            totalStopsToday,
            completedStopsToday,
            activeDrivers,
            completionRate: Math.round(completionRate),
            totalVehicles,
            activeVehicles,
            maintenanceVehicles,
            fleetAvailability: Math.round(fleetAvailability)
        };
    }, [localRoutes, users, vehicles]);

    // Volume Chart Data (Last 7 Days)
    const volumeData = useMemo(() => {
        return Array.from({ length: 7 }).map((_, i) => {
            const date = subDays(new Date(), 6 - i);
            const dayRoutes = localRoutes.filter(r => isSameDay(new Date(r.dueDate), date));
            const stops = dayRoutes.reduce((sum, r) => sum + (r.destinations?.length || 0), 0);
            const completed = dayRoutes.reduce((sum, r) => sum + (r.destinations?.filter(d => d.isCompleted).length || 0), 0);

            return {
                name: format(date, 'EEE'),
                total: stops,
                completed: completed,
            };
        });
    }, [localRoutes]);

    // Fleet Distribution Data
    const fleetStatusData = useMemo(() => {
        return [
            { name: t('status.active', 'Active'), value: stats.activeVehicles, color: COLORS.success },
            { name: t('status.maintenance', 'Maintenance'), value: stats.maintenanceVehicles, color: COLORS.warning },
            { name: t('status.inactive', 'Inactive'), value: stats.totalVehicles - stats.activeVehicles - stats.maintenanceVehicles, color: COLORS.neutral },
        ].filter(d => d.value > 0);
    }, [stats, t]);

    // Status Distribution Data
    const statusData = useMemo(() => {
        return [
            { name: 'Completed', value: stats.completedStopsToday, color: COLORS.success },
            { name: 'Pending', value: stats.totalStopsToday - stats.completedStopsToday, color: COLORS.warning },
        ].filter(d => d.value > 0);
    }, [stats]);

    // Recent Activity (Last 5 completed destinations)
    const recentActivity = useMemo(() => {
        const allDests = localRoutes.flatMap(r =>
            (r.destinations || []).map(d => ({
                ...d,
                routeTitle: r.title,
                routeId: r.id,
                assigneeId: r.assignedTo
            }))
        ).filter(d => d.isCompleted && d.completedAt)
            .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime());

        return allDests.slice(0, 6);
    }, [localRoutes]);

    if (isLoading && localRoutes.length === 0) return <LoadingScreen />;

    return (
        <div className="min-h-screen bg-[#f8fafc] pb-20 overflow-x-hidden w-full">
            <div className="max-w-[1800px] 2xl:max-w-[2200px] 3xl:max-w-[2600px] mx-auto px-4 md:px-12 pt-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <span className="p-2 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-xl text-white shadow-lg shadow-indigo-200">
                                <LayoutDashboard size={20} className="animate-pulse" />
                            </span>
                            <h1 className="text-2xl font-black text-slate-900 tracking-tight">{t('dashboard.title')}</h1>
                        </div>
                        <p className="text-slate-500 font-medium ml-11">{t('dashboard.subtitle')}</p>
                    </div>

                    <div className="flex items-center gap-3 ml-11 md:ml-0">
                        <div className="bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-sm font-bold text-slate-600">
                                {t('dashboard.liveStatus')}: <span className="text-slate-400 font-normal">{t('dashboard.updated')} {format(lastUpdated, 'HH:mm')}</span>
                            </span>
                        </div>
                        <RefreshButton
                            onClick={fetchData}
                            isLoading={isLoading}
                            variant="outline"
                            className="shadow-sm bg-white"
                        />
                    </div>
                </div>

                {/* Global KPIs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 gap-6 mb-10">
                    <div className={Aesthetics.card}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform duration-300">
                                <Truck size={24} />
                            </div>
                            <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full uppercase">{t('dashboard.today')}</span>
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-400">{t('dashboard.scheduledRoutes')}</p>
                            <h3 className="stat-value text-slate-900">{stats.todayRoutes}</h3>
                        </div>
                        <div className="mt-4 flex items-center gap-2 text-xs font-bold text-emerald-600">
                            <TrendingUp size={14} />
                            <span>{t('dashboard.optimalLoad')}</span>
                        </div>
                    </div>

                    <div className={Aesthetics.card}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform duration-300">
                                <CheckCircle2 size={24} />
                            </div>
                            <div className="flex flex-col items-end">
                                <span className="text-2xl font-black text-emerald-600 leading-none">{stats.completionRate}%</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase mt-1">{t('dashboard.completion')}</span>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-400">{t('dashboard.successfulStops')}</p>
                            <h3 className="stat-value text-slate-900">{stats.completedStopsToday} <span className="text-lg text-slate-300 font-medium">/ {stats.totalStopsToday}</span></h3>
                        </div>
                        <div className="mt-4 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${stats.completionRate}%` }} />
                        </div>
                    </div>

                    <div className={Aesthetics.card}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl group-hover:scale-110 transition-transform duration-300">
                                <Users size={24} />
                            </div>
                            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full uppercase">{t('dashboard.onField')}</span>
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-slate-400">{t('dashboard.activeDrivers')}</p>
                            <h3 className="stat-value text-slate-900">{stats.activeDrivers}</h3>
                        </div>
                        <div className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-400">
                            <Activity size={14} className="animate-pulse text-amber-500" />
                            <span>{t('dashboard.driversSyncing')}</span>
                        </div>
                    </div>

                    <div className={`${Aesthetics.card} ${Aesthetics.gradientBlue} !border-0`}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-white/20 text-white rounded-2xl">
                                <Truck size={24} />
                            </div>
                            <span className="text-[10px] font-bold bg-white/20 px-2 py-1 rounded-full uppercase">{t('fleet.availability', 'Fleet Status')}</span>
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-white/70">{t('fleet.activeFleet', 'Active Fleet Units')}</p>
                            <h3 className="stat-value text-white">{stats.activeVehicles} <span className="text-lg text-white/50 font-medium">/ {stats.totalVehicles}</span></h3>
                        </div>
                        <div className="mt-4 flex items-center justify-between">
                            <div className="text-xs font-bold text-white/80">
                                {stats.fleetAvailability}% {t('dashboard.operational', 'Operational')}
                            </div>
                            {stats.maintenanceVehicles > 0 && (
                                <div className="flex items-center gap-1 text-[9px] font-black bg-white/20 px-2 py-0.5 rounded-md">
                                    <Wrench size={10} />
                                    <span>{stats.maintenanceVehicles} IN SHOP</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Charts Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-8 mb-10">

                    {/* Timeline Chart */}
                    <div className={`${Aesthetics.card} lg:col-span-2 2xl:col-span-3 min-h-[450px] flex flex-col`}>
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h3 className="section-title tracking-tight">{t('dashboard.weeklyThroughput')}</h3>
                                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('dashboard.historicalVolume')}</p>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-bold">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-indigo-500" />
                                    <span>{t('dashboard.totalStops')}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                    <span>{t('dashboard.success')}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 w-full min-h-[350px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={volumeData}>
                                    <defs>
                                        <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.2} />
                                            <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORS.success} stopOpacity={0.2} />
                                            <stop offset="95%" stopColor={COLORS.success} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 700 }}
                                    />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Area type="monotone" dataKey="total" stroke={COLORS.primary} strokeWidth={4} fillOpacity={1} fill="url(#colorTotal)" />
                                    <Area type="monotone" dataKey="completed" stroke={COLORS.success} strokeWidth={4} fillOpacity={1} fill="url(#colorSuccess)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Today's Mix */}
                    <div className={`${Aesthetics.card} lg:col-span-1 2xl:col-span-1 min-h-[450px] flex flex-col items-center justify-center`}>
                        <div className="w-full text-left mb-6">
                            <h3 className="section-title tracking-tight">{t('dashboard.todaysPulse')}</h3>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('dashboard.liveDeliverySplit')}</p>
                        </div>

                        <div className="flex-1 w-full relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={statusData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={80}
                                        outerRadius={110}
                                        paddingAngle={8}
                                        dataKey="value"
                                    >
                                        {statusData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>

                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-4xl font-black text-slate-900 leading-none">{stats.totalStopsToday}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{t('dashboard.stopsTotal')}</span>
                            </div>
                        </div>

                        <div className="w-full mt-6 space-y-3">
                            {statusData.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl">
                                    <div className="flex items-center gap-3">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                                        <span className="text-xs font-bold text-slate-600">{item.name}</span>
                                    </div>
                                    <span className="text-xs font-black text-slate-900">{item.value}</span>
                                </div>
                            ))}
                        </div>

                        {/* Fleet Pulse Divider */}
                        <div className="w-full h-px bg-slate-100 my-8" />

                        <div className="w-full text-left mb-6">
                            <h3 className="section-title tracking-tight">{t('dashboard.fleetPulse', 'Fleet Pulse')}</h3>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('dashboard.fleetStatus', 'Fleet Status Distribution')}</p>
                        </div>

                        <div className="w-full h-[200px] relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={fleetStatusData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={85}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {fleetStatusData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-2xl font-black text-slate-900 leading-none">{stats.totalVehicles}</span>
                                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{t('fleet.vehicles', 'Vehicles')}</span>
                            </div>
                        </div>

                        <div className="w-full mt-6 grid grid-cols-2 gap-2">
                            {fleetStatusData.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                                        <span className="text-[10px] font-bold text-slate-600">{item.name}</span>
                                    </div>
                                    <span className="text-[10px] font-black text-slate-900">{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Bottom Section: Recent Activity & Drivers */}
                <div className="grid grid-cols-1 lg:grid-cols-2 2xl:gap-10 gap-8">

                    {/* Recent Completions */}
                    <div className={Aesthetics.card}>
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h3 className={`section-title tracking-tight ${isArabic ? 'text-2xl' : ''}`}>{t('dashboard.recentFinishLine')}</h3>
                                <p className={`font-bold uppercase tracking-wider ${isArabic ? 'text-sm text-slate-500' : 'text-xs text-slate-400'}`}>{t('dashboard.latestDeliveries')}</p>
                            </div>
                            <RefreshButton
                                onClick={fetchData}
                                isLoading={isLoading}
                                variant="ghost"
                                className="text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                            />
                        </div>

                        <div className="space-y-4">
                            {recentActivity.length === 0 ? (
                                <div className="py-20 text-center">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <AlertCircle className="text-slate-300" />
                                    </div>
                                    <p className="text-slate-400 font-bold text-sm uppercase">{t('dashboard.noRecentActivity')}</p>
                                </div>
                            ) : (
                                recentActivity.map((activity, idx) => {
                                    const customer = customers.find(c => c.id === activity.customerId);
                                    const driver = users.find(u => u.id === activity.assigneeId);

                                    return (
                                        <div key={idx} className="flex items-center gap-4 p-3 2xl:p-4 hover:bg-indigo-50/50 rounded-2xl transition-colors group/item">
                                            <div className="relative shrink-0">
                                                <div className="w-12 h-12 2xl:w-14 2xl:h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-black 2xl:text-xl shadow-lg shadow-emerald-100 group-hover/item:scale-110 transition-transform duration-300">
                                                    {customer?.name.charAt(0)}
                                                </div>
                                                <div className="absolute -bottom-1 -right-1 w-5 h-5 2xl:w-6 2xl:h-6 rounded-full bg-white border-2 border-white shadow-sm flex items-center justify-center overflow-hidden">
                                                    <div className="w-full h-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[7px] 2xl:text-[9px] font-black">
                                                        {driver?.name.split(' ').map(n => n.charAt(0)).join('')}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <h4 className={`font-bold text-slate-900 truncate ${isArabic ? 'text-base' : 'text-sm'}`}>{customer?.name}</h4>
                                                <p className={`font-bold uppercase truncate ${isArabic ? 'text-xs text-slate-500' : 'text-[10px] text-slate-400'}`}>{activity.routeTitle}</p>
                                            </div>

                                            <div className="text-right shrink-0">
                                                <div className="text-[10px] font-black text-slate-900">{activity.completedAt ? format(new Date(activity.completedAt), 'HH:mm') : '--:--'}</div>
                                                <div className="text-[8px] font-bold text-emerald-500 uppercase">{t('dashboard.success')}</div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <button
                            onClick={() => onViewChange('REPORTS')}
                            className="w-full mt-6 py-4 flex items-center justify-center gap-2 text-xs font-black text-indigo-600 bg-indigo-50 rounded-2xl hover:bg-indigo-100 transition-all group"
                        >
                            {t('dashboard.viewAllHistory')}
                            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    </div>

                    {/* Active Drivers Overview */}
                    <div className={Aesthetics.card}>
                        <div className="flex items-center justify-between mb-8">
                            <div>
                                <h3 className="section-title tracking-tight">{t('dashboard.activePilots')}</h3>
                                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{t('dashboard.resourceAllocation')}</p>
                            </div>
                            <div className="p-2 bg-gradient-to-br from-indigo-50 to-blue-50 text-indigo-600 rounded-xl shadow-sm">
                                <Users size={18} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            {users.filter(u => (u.role === Role.EMPLOYEE || u.role === Role.MANAGER) && u.role !== Role.ADMINISTRATOR).slice(0, 6).map((user, idx) => {
                                const userRoutes = localRoutes.filter(r => r.assignedTo === user.id && isSameDay(new Date(r.dueDate), new Date()));
                                const hasActiveRoute = userRoutes.length > 0;

                                return (
                                    <div key={idx} className={`p-4 rounded-3xl border transition-all ${hasActiveRoute ? 'bg-white border-indigo-100 shadow-bold' : 'bg-slate-50/50 border-slate-100 opacity-60'}`}>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 h-12 2xl:w-14 2xl:h-14 rounded-2xl flex items-center justify-center font-bold text-lg 2xl:text-xl transition-all duration-300 ${hasActiveRoute ? 'bg-gradient-to-br from-indigo-600 to-blue-700 text-white shadow-lg shadow-indigo-200 scale-105' : 'bg-slate-200 text-slate-500'}`}>
                                                    {user.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-black text-slate-900">{user.name}</h4>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <div className={`w-1.5 h-1.5 rounded-full ${hasActiveRoute ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{hasActiveRoute ? t('dashboard.onRoute') : t('dashboard.stationary')}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {hasActiveRoute && (
                                                <div className="flex items-center gap-4">
                                                    <div className="text-right">
                                                        <div className="text-xs font-black text-slate-900">{userRoutes[0].destinations?.filter(d => d.isCompleted).length} / {userRoutes[0].destinations?.length}</div>
                                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('dashboard.stops')}</div>
                                                    </div>
                                                    <div className="w-1.5 h-8 bg-slate-100 rounded-full overflow-hidden">
                                                        <div className="w-full bg-indigo-500 rounded-full" style={{ height: `${(userRoutes[0].destinations?.filter(d => d.isCompleted).length / userRoutes[0].destinations?.length) * 100}%` }} />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <button
                            onClick={() => onViewChange('TEAM')}
                            className="w-full mt-6 py-4 flex items-center justify-center gap-2 text-xs font-black text-slate-600 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-all group"
                        >
                            {t('dashboard.fullTeamView')}
                            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </button>
                    </div>

                </div>

            </div>
        </div>
    );
};

export default LogisticsDashboard;
