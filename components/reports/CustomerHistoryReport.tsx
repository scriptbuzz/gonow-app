import React, { useMemo, useState } from 'react';
import { isAfter, format } from 'date-fns';
import { enUS, ar } from 'date-fns/locale';
import { Route, Customer } from '../../types';
import { useTranslation } from 'react-i18next';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { getInitials } from '../../utils';

type Props = {
    customers: Customer[];
    routes: Route[];
    startDate?: Date;
    endDate?: Date;
};

const CustomerHistoryReport: React.FC<Props> = ({ customers, routes, startDate, endDate }) => {
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'ar' ? ar : enUS;
    const [sortBy, setSortBy] = useState<'name' | 'date'>('date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');


    const customerHistory = useMemo(() => {
        const history = new Map<string, Date>();

        routes.forEach(route => {
            if (!route.destinations) return;
            route.destinations.forEach(dest => {
                if (dest.isCompleted && dest.completedAt) {
                    // Ensure we have a Date object
                    const completedDate = dest.completedAt instanceof Date ? dest.completedAt : (dest.completedAt as any).toDate ? (dest.completedAt as any).toDate() : new Date(dest.completedAt);

                    if (startDate && completedDate < startDate) return;
                    if (endDate && completedDate > endDate) return;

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
    }, [customers, routes, startDate, endDate]);

    const processedHistory = useMemo((): Record<string, (Customer & { lastVisit: Date | null })[]> => {
        let data = [...customerHistory];

        // Sort
        data.sort((a, b) => {
            let res = 0;
            if (sortBy === 'name') {
                const nameA = (a.name || '').trim();
                const nameB = (b.name || '').trim();
                res = nameA.localeCompare(nameB, i18n.language);
            } else {
                if (!a.lastVisit && !b.lastVisit) res = 0;
                else if (!a.lastVisit) res = -1;
                else if (!b.lastVisit) res = 1;
                else res = a.lastVisit.getTime() - b.lastVisit.getTime();
            }
            return sortOrder === 'asc' ? res : -res;
        });

        // Group
        return { 'All': data };
    }, [customerHistory, sortBy, sortOrder]);

    return (
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pb-4 border-b border-gray-100 gap-4">
                <h3 className="text-lg font-bold text-gray-900">{t('reporting.customerHistoryTitle')}</h3>
                <div className="relative no-print w-full md:w-auto">
                    <select
                        value={`${sortBy}-${sortOrder}`}
                        onChange={(e) => {
                            const [field, order] = e.target.value.split('-');
                            setSortBy(field as any);
                            setSortOrder(order as any);
                        }}
                        className="w-full md:w-auto appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:border-indigo-300 transition-colors min-w-[200px]"
                    >
                        <option value="date-desc">{t('reporting.date')} ({t('reporting.descending')})</option>
                        <option value="date-asc">{t('reporting.date')} ({t('reporting.ascending')})</option>
                        <option value="name-asc">{t('reporting.name')} (A-Z)</option>
                        <option value="name-desc">{t('reporting.name')} (Z-A)</option>
                    </select>
                    <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
                </div>
            </div>

            <div className="space-y-6">
                {Object.entries(processedHistory).map(([group, items]: [string, (Customer & { lastVisit: Date | null })[]]) => (
                    <div key={group} className="space-y-3">

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {items.map(item => (
                                <div key={item.id} className="p-4 rounded-2xl border border-gray-100 bg-white hover:border-indigo-100 hover:shadow-md hover:-translate-y-1 transition-all duration-300 group">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="font-bold text-gray-900 truncate pr-2 flex items-center gap-3" title={item.name}>
                                            <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xs shrink-0 border border-indigo-100 ring-2 ring-white shadow-sm group-hover:scale-110 transition-transform">
                                                {getInitials(item.name)}
                                            </div>
                                            <span className="truncate group-hover:text-indigo-600 transition-colors">{item.name}</span>
                                        </div>
                                        {item.lastVisit ? (
                                            <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full shrink-0 border border-emerald-100 shadow-sm">
                                                {format(item.lastVisit, 'MMM d, yyyy', { locale: dateLocale })}
                                            </span>
                                        ) : (
                                            <span className="text-[10px] font-bold px-2.5 py-1 bg-gray-100 text-gray-500 rounded-full shrink-0 border border-gray-200">
                                                {t('reporting.neverVisited')}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 space-y-1.5 pl-11">
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-1.5 h-1.5 rounded-full bg-gray-300 group-hover:bg-indigo-300 transition-colors"></span>
                                            {item.city || '-'}, {item.region || '-'}
                                        </div>
                                        {item.lastVisit && (
                                            <div className="text-indigo-400 font-medium">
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
