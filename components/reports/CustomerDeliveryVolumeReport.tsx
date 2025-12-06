import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TaskCategory, Todo } from '../../types';
import { Download, ArrowUpDown, ArrowUp, ArrowDown, Package } from 'lucide-react';
import { isWithinInterval, startOfDay, endOfDay } from 'date-fns';

interface CustomerDeliveryVolumeReportProps {
    categories: TaskCategory[];
    todos: Todo[];
    startDate: Date;
    endDate: Date;
}

type SortField = 'name' | 'count';
type SortDirection = 'asc' | 'desc';

const CustomerDeliveryVolumeReport: React.FC<CustomerDeliveryVolumeReportProps> = ({
    categories,
    todos,
    startDate,
    endDate,
}) => {
    const { t } = useTranslation();
    const [sortField, setSortField] = useState<SortField>('count');
    const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

    // Calculate delivery volume per customer
    const customerStats = useMemo(() => {
        const stats: Record<string, number> = {};

        // Initialize all customers with 0
        categories.forEach(cat => {
            stats[cat.id] = 0;
        });

        todos.forEach(todo => {
            todo.destinations.forEach(dest => {
                // Check if completed and within range
                if (dest.isCompleted && dest.completedAt) {
                    const completedDate = new Date(dest.completedAt);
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

        return categories.map(cat => ({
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
    }, [categories, todos, startDate, endDate, t]);

    const sortedStats = useMemo(() => {
        return [...customerStats].sort((a, b) => {
            let comparison = 0;
            if (sortField === 'name') {
                comparison = a.name.localeCompare(b.name);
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
        return sortDirection === 'asc' ? <ArrowUp size={14} className="text-indigo-600" /> : <ArrowDown size={14} className="text-indigo-600" />;
    };

    const downloadCSV = () => {
        const header = [t('reporting.name'), t('reporting.city'), t('reporting.region'), t('reporting.totalDeliveries')];
        const rows = sortedStats.map(stat => [
            // Escape commas in strings
            `"${stat.name.replace(/"/g, '""')}"`,
            `"${stat.city.replace(/"/g, '""')}"`,
            `"${stat.region.replace(/"/g, '""')}"`,
            stat.count
        ]);

        const csvContent = [header, ...rows].map(e => e.join(",")).join("\n");
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `delivery-volume-report-${startDate.toISOString().split('T')[0]}-${endDate.toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-lg font-bold text-gray-900">{t('reporting.customerDeliveryVolumeTitle')}</h2>
                    <p className="text-sm text-gray-500">{t('reporting.customerDeliveryVolumeDesc')}</p>
                </div>

                <button
                    onClick={downloadCSV}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-sm font-medium transition-colors"
                >
                    <Download size={16} />
                    {t('reporting.exportCSV')}
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-100">
                        <tr>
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
                                        <span className="font-medium text-gray-900">{stat.name}</span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-500">{stat.city}</td>
                                    <td className="px-6 py-4 text-gray-500">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                            {stat.region}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <span className={`font-bold text-base ${stat.count > 0 ? 'text-indigo-600' : 'text-gray-400'}`}>
                                                {stat.count}
                                            </span>
                                            <Package size={16} className={`${stat.count > 0 ? 'text-indigo-200' : 'text-gray-200'}`} />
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
            <div className="p-4 border-t border-gray-100 bg-gray-50 text-xs text-gray-400 text-center">
                {t('reporting.generatedAt')}: {new Date().toLocaleString()}
            </div>
        </div>
    );
};

export default CustomerDeliveryVolumeReport;
