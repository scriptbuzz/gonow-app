import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Filter, ChevronDown } from 'lucide-react';
import { startOfDay, endOfDay, startOfMonth, endOfMonth, subDays, subMonths, startOfYear, endOfYear, addDays } from 'date-fns';

interface DateRange {
    start: Date;
    end: Date;
}

interface DateRangeFilterProps {
    dateRange: DateRange;
    onChange: (range: DateRange) => void;
    defaultPreset?: string;
    className?: string;
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
    dateRange,
    onChange,
    defaultPreset = 'thisMonth',
    className = ''
}) => {
    const { t } = useTranslation();
    const [selectedPreset, setSelectedPreset] = useState<string>(defaultPreset);

    const handlePresetChange = (val: string) => {
        setSelectedPreset(val);
        if (!val || val === 'custom') return;

        const now = new Date();
        let start = now;
        let end = now;

        switch (val) {
            case 'today':
                start = startOfDay(now);
                end = endOfDay(now);
                break;
            case 'tomorrow':
                const tmrw = addDays(now, 1);
                start = startOfDay(tmrw);
                end = endOfDay(tmrw);
                break;
            case 'yesterday':
                const yest = subDays(now, 1);
                start = startOfDay(yest);
                end = endOfDay(yest);
                break;
            case 'last7Days':
                start = startOfDay(subDays(now, 6));
                end = endOfDay(now);
                break;
            case 'next7Days':
                start = startOfDay(now);
                end = endOfDay(addDays(now, 6));
                break;
            case 'last30Days':
                start = startOfDay(subDays(now, 29));
                end = endOfDay(now);
                break;
            case 'thisMonth':
                start = startOfMonth(now);
                end = endOfMonth(now);
                break;
            case 'lastMonth':
                const lastM = subMonths(now, 1);
                start = startOfMonth(lastM);
                end = endOfMonth(lastM);
                break;
            case 'thisYear':
                start = startOfYear(now);
                end = endOfYear(now);
                break;
            case 'lastYear':
                start = startOfDay(subMonths(now, 12));
                end = endOfDay(now);
                break;
        }
        onChange({ start, end });
    };

    return (
        <div className={`bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-all hover:shadow-md ${className}`}>
            {/* Preset Selector */}
            <div className="w-full sm:w-auto space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Filter size={10} /> {t('filters.dateRange', 'RANGE')}
                </label>
                <div className="relative">
                    <select
                        value={selectedPreset}
                        onChange={(e) => handlePresetChange(e.target.value)}
                        className="w-full sm:w-48 appearance-none pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none text-sm bg-white text-gray-700 font-bold cursor-pointer hover:border-indigo-300 transition-all shadow-sm"
                    >
                        <option value="" disabled>{t('filters.selectPeriod', 'Select Period')}...</option>
                        <option value="today">{t('filters.today')}</option>
                        <option value="tomorrow">{t('filters.tomorrow', 'Tomorrow')}</option>
                        <option value="yesterday">{t('filters.yesterday')}</option>
                        <option value="last7Days">{t('filters.last7Days')}</option>
                        <option value="next7Days">{t('filters.next7Days', 'Next 7 Days')}</option>
                        <option value="thisMonth">{t('filters.thisMonth')}</option>
                        <option value="lastMonth">{t('filters.lastMonth')}</option>
                        <option value="thisYear">{t('filters.thisYear', 'This Year')}</option>
                        <option value="lastYear">{t('filters.lastYear', 'Last 12 Months')}</option>
                        <option value="custom">{t('filters.custom', 'Custom Range')}</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                </div>
            </div>

            {/* Date Display / Picker */}
            <div className="flex-1 w-full sm:w-auto bg-gray-50 rounded-xl px-4 py-2 border border-dashed border-gray-200 flex items-center justify-between sm:justify-start gap-4">
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('reporting.start')}</span>
                    <input
                        type="date"
                        className="bg-transparent border-none p-0 text-sm font-semibold text-gray-700 outline-none focus:ring-0 cursor-pointer"
                        value={dateRange.start.toISOString().split('T')[0]}
                        onChange={(e) => {
                            const d = new Date(e.target.value);
                            if (!isNaN(d.getTime())) {
                                const newStart = startOfDay(d);
                                onChange({ ...dateRange, start: newStart });
                                setSelectedPreset('custom');
                            }
                        }}
                    />
                </div>
                <div className="h-8 w-px bg-gray-200"></div>
                <div className="flex flex-col text-right sm:text-left">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('reporting.end')}</span>
                    <input
                        type="date"
                        className="bg-transparent border-none p-0 text-sm font-semibold text-gray-700 outline-none focus:ring-0 cursor-pointer text-right sm:text-left"
                        value={dateRange.end.toISOString().split('T')[0]}
                        onChange={(e) => {
                            const d = new Date(e.target.value);
                            if (!isNaN(d.getTime())) {
                                const newEnd = endOfDay(d);
                                onChange({ ...dateRange, end: newEnd });
                                setSelectedPreset('custom');
                            }
                        }}
                    />
                </div>
            </div>
        </div>
    );
};
