import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Customer, Route } from '../../types';
import { ArrowUpDown, ArrowUp, ArrowDown, Package, BarChart2, ChevronDown } from 'lucide-react';
import { getInitials } from '../../utils';
import { isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';

interface CustomerDeliveryVolumeReportProps {
    customers: Customer[];
    routes: Route[];
    startDate: Date;
    endDate: Date;
}

type SortField = 'name' | 'count';
type SortDirection = 'asc' | 'desc';

const CustomerDeliveryVolumeReport: React.FC<CustomerDeliveryVolumeReportProps> = ({
    customers,
    routes,
    startDate,
    endDate,
}) => {
    const { t, i18n } = useTranslation();
    const [sortField, setSortField] = useState<SortField>('count');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

    // Calculate delivery volume per customer
    const customerStats = useMemo(() => {
        const stats: Record<string, number> = {};

        // Initialize all customers with 0
        customers.forEach(cat => {
            stats[cat.id] = 0;
        });

        routes.forEach(route => {
            route.destinations.forEach(dest => {
                // Check if completed and within range
                if (dest.isCompleted && dest.completedAt) {
                    const val = dest.completedAt as any;
                    const completedDate = (val && typeof val.toDate === 'function') ? val.toDate() : new Date(val);
                    // Ensure we compare cleanly with start/end of days if needed, 
                    // but checking interval directly is usually safest.
                    if (isWithinInterval(completedDate, { start: startOfDay(startDate), end: endOfDay(endDate) })) {
                        if (stats[dest.customerId] !== undefined) {
                            stats[dest.customerId]++;
                        }
                    }
                }
            });
        });

        return customers.map(cat => ({
            id: cat.id,
            name: cat.name,
            region: cat.region || t('reporting.none'),
            city: cat.city || t('reporting.none'),
            count: stats[cat.id] || 0
        })).sort((a, b) => b.count - a.count); // Default sort by count desc, but still include 0s
        // Usually "How many deliveries customers received" implies activity. 
        // If a customer received 0, they might just clutter the report. 
        // Let's decide to show ALL customers or just active ones?
        // User request: "how may deliveries customers received"
        // Let's include 0s but maybe sort them to bottom by default.
        // Actually, purely active list is usually more useful for "Volume" reports.
        // But filters typically expect to see everyone. Let's keep all but sort by count desc.
    }, [customers, routes, startDate, endDate, t]);

    const sortedStats = useMemo(() => {
        return [...customerStats].sort((a, b) => {
            let comparison = 0;
            if (sortField === 'name') {
                comparison = (a.name || '').trim().localeCompare((b.name || '').trim(), i18n.language);
            } else if (sortField === 'count') {
                comparison = a.count - b.count;
            }

            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }, [customerStats, sortField, sortDirection]);

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortDirection('desc'); // Default to desc for new field
        }
    };

    const getSortIcon = (field: SortField) => {
        if (sortField !== field) return <ArrowUpDown size={14} className="text-gray-400" />;
        return sortDirection === 'asc' ? <ArrowUp size={14} className="text-brand" /> : <ArrowDown size={14} className="text-brand" />;
    };



    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-1"></div>

            {/* Top 10 Customers Chart */}
            <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-2 mb-6">
                    <BarChart2 className="text-brand" size={20} />
                    <h3 className="text-lg font-semibold text-gray-900">{t('reporting.chartTitle')}</h3>
                </div>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={customerStats.filter(s => s.count > 0).slice(0, 10)}
                            layout="vertical"
                            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                            <XAxis type="number" hide />
                            <YAxis
                                type="category"
                                dataKey="name"
                                width={120}
                                tick={{ fontSize: 12 }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                cursor={{ fill: '#f3f4f6' }}
                            />
                            <Bar
                                dataKey="count"
                                fill="#4f46e5" // Base color for bar, overridden by Cell below
                                radius={[0, 4, 4, 0]}
                                barSize={20}
                                name={t('reporting.totalDeliveries')}
                            >
                                {customerStats.filter(s => s.count > 0).slice(0, 10).map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index < 3 ? '#4f46e5' : '#a5b4fc'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between border-b border-gray-100 gap-4">
                <h3 className="text-lg font-semibold text-gray-900">{t('reporting.customerDeliveryVolumeTitle')}</h3>
                <div className="relative no-print w-full md:w-auto">
                    <select
                        value={`${sortField}-${sortDirection}`}
                        onChange={(e) => {
                            const [field, direction] = e.target.value.split('-');
                            setSortField(field as any);
                            setSortDirection(direction as any);
                        }}
                        className="w-full md:w-auto appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 focus:ring-2 focus:ring-brand/20 outline-none cursor-pointer hover:border-brand/40 transition-colors min-w-[200px]"
                    >
                        <option value="count-desc">{t('reporting.totalDeliveries')} ({t('reporting.descending')})</option>
                        <option value="count-asc">{t('reporting.totalDeliveries')} ({t('reporting.ascending')})</option>
                        <option value="name-asc">{t('reporting.name')} (A-Z)</option>
                        <option value="name-desc">{t('reporting.name')} (Z-A)</option>
                    </select>
                    <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
                </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                            <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => handleSort('name')}>
                                <div className="flex items-center gap-2">
                                    {t('reporting.name')}
                                    {getSortIcon('name')}
                                </div>
                            </th>
                            <th className="px-6 py-4">{t('reporting.city')}</th>
                            <th className="px-6 py-4">{t('reporting.region')}</th>
                            <th className="px-6 py-4 cursor-pointer hover:bg-gray-100 transition-colors text-right" onClick={() => handleSort('count')}>
                                <div className="flex items-center justify-end gap-2">
                                    {t('reporting.totalDeliveries')}
                                    {getSortIcon('count')}
                                </div>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {sortedStats.length > 0 ? (
                            sortedStats.map((stat) => (
                                <tr key={stat.id} className="hover:bg-gray-50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-xs shrink-0 border border-gray-200 ring-2 ring-white shadow-sm">
                                                {getInitials(stat.name)}
                                            </div>
                                            <span className="font-medium text-gray-900">{stat.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">{stat.city}</td>
                                    <td className="px-6 py-4 text-gray-500">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-600 border border-gray-200">
                                            {stat.region}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <span className={`font-bold text-base ${stat.count > 0 ? 'text-brand' : 'text-gray-400'}`}>
                                                {stat.count}
                                            </span>
                                            <Package size={16} className={`${stat.count > 0 ? 'text-brand/30' : 'text-gray-200'}`} />
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                                    {t('reporting.noVisited')}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden">
                {sortedStats.length > 0 ? (
                    <div className="divide-y divide-gray-100">
                        {sortedStats.map((stat) => (
                            <div key={stat.id} className="p-4 flex flex-col gap-3 hover:bg-gray-50/50 transition-colors">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <div className="font-bold text-gray-900 flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-xs shrink-0 border border-gray-200 ring-2 ring-white shadow-sm">
                                                {getInitials(stat.name)}
                                            </div>
                                            {stat.name}
                                        </div>
                                        <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                                            <span>{stat.city}</span>
                                            <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                                            <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full border border-gray-200">
                                                {stat.region}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 bg-brand/5 px-3 py-1.5 rounded-lg border border-brand/10">
                                        <span className={`font-bold text-lg ${stat.count > 0 ? 'text-brand' : 'text-gray-400'}`}>
                                            {stat.count}
                                        </span>
                                        <Package size={16} className="text-brand/40" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="p-12 text-center text-gray-500 bg-gray-50/50 rounded-lg border border-dashed border-gray-200 m-4">
                        {t('reporting.noVisited')}
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerDeliveryVolumeReport;
