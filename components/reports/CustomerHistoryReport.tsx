import React, { useMemo, useState } from 'react';
import { isAfter, format } from 'date-fns';
import { enUS, ar } from 'date-fns/locale';
import { Route, Customer } from '../../types';
import { useTranslation } from 'react-i18next';

type Props = {
    customers: Customer[];
    routes: Route[];
    startDate?: Date;
    endDate?: Date;
};

const CustomerHistoryReport: React.FC<Props> = ({ customers, routes }) => {
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'ar' ? ar : enUS;
    const [sortBy, setSortBy] = useState<'name' | 'date'>('date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [groupBy, setGroupBy] = useState<'none' | 'region' | 'city'>('none');

    const customerHistory = useMemo(() => {
        const history = new Map<string, Date>();

        routes.forEach(route => {
            if (!route.destinations) return;
            route.destinations.forEach(dest => {
                if (dest.isCompleted && dest.completedAt) {
                    // Ensure we have a Date object
                    const completedDate = dest.completedAt instanceof Date ? dest.completedAt : (dest.completedAt as any).toDate ? (dest.completedAt as any).toDate() : new Date(dest.completedAt);

                    const currentLast = history.get(dest.customerId);
                    if (!currentLast || isAfter(completedDate, currentLast)) {
                        history.set(dest.customerId, completedDate);
                    }
                }
            });
        });

        return customers.map(cat => ({
            ...cat,
            lastVisit: history.get(cat.id) || null
        }));
    }, [customers, routes]);

    const processedHistory = useMemo((): Record<string, (Customer & { lastVisit: Date | null })[]> => {
        let data = [...customerHistory];

        // Sort
        data.sort((a, b) => {
            let res = 0;
            if (sortBy === 'name') {
                res = (a.name || '').localeCompare(b.name || '');
            } else {
                if (!a.lastVisit && !b.lastVisit) res = 0;
                else if (!a.lastVisit) res = -1;
                else if (!b.lastVisit) res = 1;
                else res = a.lastVisit.getTime() - b.lastVisit.getTime();
            }
            return sortOrder === 'asc' ? res : -res;
        });

        // Group
        if (groupBy === 'none') return { 'All': data };

        const groups: Record<string, typeof data> = {};
        data.forEach(item => {
            const key = (item as any)[groupBy] || 'Unknown';
            if (!groups[key]) groups[key] = [];
            groups[key].push(item);
        });
        return groups;
    }, [customerHistory, sortBy, sortOrder, groupBy]);

    return (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <h3 className="text-lg font-bold text-gray-900">{t('reporting.visitHistoryTitle')}</h3>

                <div className="flex flex-wrap gap-2 md:gap-3 no-print">
                    {/* Sort Controls */}
                    <div className="flex items-center gap-1 md:gap-2 bg-gray-50 p-1 rounded-lg border border-gray-200 flex-wrap">
                        <span className="text-[10px] md:text-xs text-gray-500 px-1 md:px-2">{t('reporting.sortBy')}</span>
                        <button
                            onClick={() => setSortBy('name')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${sortBy === 'name' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                        >
                            {t('reporting.name')}
                        </button>
                        <button
                            onClick={() => setSortBy('date')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${sortBy === 'date' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                        >
                            {t('reporting.date')}
                        </button>
                        <div className="w-px h-4 bg-gray-200 mx-1"></div>
                        <button
                            onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                            className="px-2 py-1 text-gray-600 hover:bg-gray-100 rounded-md"
                            title={sortOrder === 'asc' ? t('reporting.ascending') : t('reporting.descending')}
                        >
                            {sortOrder === 'asc' ? '↑' : '↓'}
                        </button>
                    </div>

                    {/* Group Controls */}
                    <div className="flex items-center gap-1 md:gap-2 bg-gray-50 p-1 rounded-lg border border-gray-200 flex-wrap">
                        <span className="text-[10px] md:text-xs text-gray-500 px-1 md:px-2">{t('reporting.groupBy')}</span>
                        <button
                            onClick={() => setGroupBy('none')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${groupBy === 'none' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                        >
                            {t('reporting.none')}
                        </button>
                        <button
                            onClick={() => setGroupBy('region')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${groupBy === 'region' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                        >
                            {t('reporting.region')}
                        </button>
                        <button
                            onClick={() => setGroupBy('city')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${groupBy === 'city' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                        >
                            {t('reporting.city')}
                        </button>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                {Object.entries(processedHistory).map(([group, items]: [string, (Customer & { lastVisit: Date | null })[]]) => (
                    <div key={group} className="space-y-3">
                        {groupBy !== 'none' && (
                            <h4 className="font-semibold text-gray-700 bg-gray-50 px-4 py-2 rounded-lg border border-gray-100">
                                {group} <span className="text-gray-400 font-normal text-sm">({items.length})</span>
                            </h4>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {items.map(item => (
                                <div key={item.id} className="p-3 rounded-lg border border-gray-100 hover:border-indigo-100 hover:shadow-sm transition-all bg-white group">
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="font-medium text-gray-900 truncate pr-2" title={item.name}>{item.name}</div>
                                        {item.lastVisit ? (
                                            <span className="text-[10px] font-medium px-2 py-0.5 bg-green-50 text-green-700 rounded-full shrink-0">
                                                {format(item.lastVisit, 'MMM d, yyyy', { locale: dateLocale })}
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-medium px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full shrink-0">
                                                {t('reporting.neverVisited')}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 space-y-1">
                                        <div className="flex items-center gap-1">
                                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300"></span>
                                            {item.city || '-'}, {item.region || '-'}
                                        </div>
                                        {item.lastVisit && (
                                            <div className="text-gray-400 text-[10px]">
                                                {format(item.lastVisit, 'HH:mm', { locale: dateLocale })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default CustomerHistoryReport;
