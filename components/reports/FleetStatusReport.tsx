import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Vehicle, MaintenanceRecord } from '../../types';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Truck, AlertTriangle, Wrench, DollarSign, Activity } from 'lucide-react';

interface FleetStatusReportProps {
    vehicles: Vehicle[];
    maintenanceRecords: MaintenanceRecord[];
    startDate: Date;
    endDate: Date;
}

const FleetStatusReport: React.FC<FleetStatusReportProps> = ({ vehicles, maintenanceRecords, startDate, endDate }) => {
    const { t } = useTranslation();

    const stats = useMemo(() => {
        // Filter maintenance records by date
        const filteredRecords = maintenanceRecords.filter(r => r.date >= startDate && r.date <= endDate);

        console.log(`[FleetReport] Total Records: ${maintenanceRecords.length}, Filtered: ${filteredRecords.length}`);
        console.log(`[FleetReport] Range: ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}`);

        // Status Counts
        const activeCount = vehicles.filter(v => v.status === 'ACTIVE').length;
        const maintenanceCount = vehicles.filter(v => v.status === 'MAINTENANCE').length;
        const inactiveCount = vehicles.filter(v => v.status === 'INACTIVE').length;

        // Total Maintenance Cost
        const totalCost = filteredRecords.reduce((sum, r) => sum + (Number(r.cost) || 0), 0);

        // Cost by Type
        const costByType: Record<string, number> = {};
        filteredRecords.forEach(r => {
            const cost = Number(r.cost) || 0;
            costByType[r.type] = (costByType[r.type] || 0) + cost;
        });
        const costByTypeData = Object.entries(costByType)
            .map(([name, value]) => ({ name: t(`fleet.maintenance.types.${name}`, name), value }))
            .sort((a, b) => b.value - a.value);

        // Top Mileage
        const topMileage = [...vehicles]
            .sort((a, b) => (b.mileage || 0) - (a.mileage || 0))
            .slice(0, 5)
            .map(v => ({ name: v.name, value: v.mileage || 0 }));

        return {
            totalVehicles: vehicles.length,
            activeCount,
            maintenanceCount,
            inactiveCount,
            totalCost,
            costByTypeData,
            topMileage,
            statusData: [
                { name: t('status.active', 'Active'), value: activeCount, color: '#10b981' },
                { name: t('status.maintenance', 'Maintenance'), value: maintenanceCount, color: '#f59e0b' },
                { name: t('status.inactive', 'Inactive'), value: inactiveCount, color: '#64748b' }
            ].filter(d => d.value > 0)
        };
    }, [vehicles, maintenanceRecords, startDate, endDate, t]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Truck size={20} /></div>
                        <span className="text-gray-500 font-medium text-sm uppercase tracking-wider">{t('fleet.totalVehicles', 'Total Vehicles')}</span>
                    </div>
                    <div className="text-3xl font-bold text-gray-900">{stats.totalVehicles}</div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Activity size={20} /></div>
                        <span className="text-gray-500 font-medium text-sm uppercase tracking-wider">{t('status.active', 'Active')}</span>
                    </div>
                    <div className="text-3xl font-bold text-gray-900">{stats.activeCount}</div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Wrench size={20} /></div>
                        <span className="text-gray-500 font-medium text-sm uppercase tracking-wider">{t('status.maintenance', 'In Service')}</span>
                    </div>
                    <div className="text-3xl font-bold text-gray-900">{stats.maintenanceCount}</div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-rose-50 text-rose-600 rounded-lg"><DollarSign size={20} /></div>
                        <span className="text-gray-500 font-medium text-sm uppercase tracking-wider">{t('fleet.totalCost', 'Maintenance Cost')}</span>
                    </div>
                    <div className="text-3xl font-bold text-gray-900">{formatCurrency(stats.totalCost)}</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Status Distribution Chart */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm min-h-[400px]">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <AlertTriangle size={20} className="text-gray-400" />
                        {t('fleet.statusDistribution', 'Fleet Status Overview')}
                    </h3>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stats.statusData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {stats.statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: number) => [value, t('common.count', 'Count')]} />
                                <Legend verticalAlign="bottom" height={36} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Maintenance Cost by Type */}
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm min-h-[400px]">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <DollarSign size={20} className="text-gray-400" />
                        {t('fleet.costsByType', 'Maintenance Costs by Type')}
                    </h3>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stats.costByTypeData} layout="vertical" margin={{ left: 40, right: 40 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(value: number) => [formatCurrency(value), 'Cost']} />
                                <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* High Mileage Vehicles */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                    <Activity size={20} className="text-gray-400" />
                    {t('fleet.highMileage', 'Highest Mileage Vehicles')}
                </h3>
                <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.topMileage} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                            <Tooltip formatter={(value: number) => [`${value.toLocaleString()} km`, 'Mileage']} />
                            <Bar dataKey="value" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={40} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default FleetStatusReport;
