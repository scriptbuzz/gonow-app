import React from 'react';
import { Menu, Plus, HelpCircle, ChevronLeft, ChevronRight, Filter, Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { Locale } from 'date-fns';
import { ViewMode, Status } from '../../types';
import { AppView } from '../../hooks/useAppState';
import LanguageSwitcher from '../LanguageSwitcher';

interface AppHeaderProps {
    t: (key: string, defaultValue?: string) => string;
    currentView: AppView;
    viewMode: ViewMode;
    currentDate: Date;
    dateLocale: Locale;
    isFilterOpen: boolean;
    statusFilter: 'ALL' | Status;
    filterStartDate: Date | null;
    filterEndDate: Date | null;
    setIsMobileMenuOpen: (open: boolean) => void;
    handleCreateRouteClick: (assigneeId?: string) => void;
    setIsHelpOpen: (open: boolean) => void;
    handlePrev: () => void;
    handleNext: () => void;
    setCurrentDate: (date: Date) => void;
    setViewMode: (mode: ViewMode) => void;
    setStatusFilter: (status: 'ALL' | Status) => void;
    setFilterStartDate: (date: Date | null) => void;
    setFilterEndDate: (date: Date | null) => void;
    setIsFilterOpen: (open: boolean) => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
    t,
    currentView,
    viewMode,
    currentDate,
    dateLocale,
    isFilterOpen,
    statusFilter,
    filterStartDate,
    filterEndDate,
    setIsMobileMenuOpen,
    handleCreateRouteClick,
    setIsHelpOpen,
    handlePrev,
    handleNext,
    setCurrentDate,
    setViewMode,
    setStatusFilter,
    setFilterStartDate,
    setFilterEndDate,
    setIsFilterOpen
}) => {
    return (
        <header className="bg-white border-b border-gray-200 h-auto min-h-[64px] flex flex-col md:flex-row items-center justify-between px-4 md:px-6 py-2 md:py-0 shrink-0 gap-2 md:gap-0">
            <div className="flex items-center justify-between w-full md:w-auto gap-4">
                <div className="flex items-center gap-2">
                    <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                        <Menu size={24} />
                    </button>
                    <h1 className="text-lg md:text-xl font-bold text-gray-800 truncate">
                        {currentView === 'CALENDAR' ? (
                            viewMode === ViewMode.DAY
                                ? format(currentDate, 'MMM d', { locale: dateLocale })
                                : format(currentDate, 'MMMM yyyy', { locale: dateLocale })
                        ) : currentView === 'TEAM' ? t('nav.team', 'Team')
                            : currentView === 'CUSTOMERS' ? t('nav.customers', 'Customers')
                                : currentView === 'ABOUT' ? t('nav.about', 'About')
                                    : currentView === 'APP_STATUS' ? t('nav.appStatus', 'System Status')
                                        : currentView === 'SETTINGS' ? t('nav.settings', 'Settings')
                                            : currentView === 'PRODUCTS' ? t('products.title', 'Product Catalog')
                                                : currentView === 'WAREHOUSE' ? t('warehouse.title', 'Warehouse')
                                                    : currentView === 'ROUTE_EDITOR' ? t('nav.routes', 'Routes')
                                                        : t('nav.reports', 'Reports')}
                    </h1>
                </div>

                {/* Mobile New Task Button (Icon Only) */}
                {currentView === 'CALENDAR' && (
                    <button
                        onClick={() => handleCreateRouteClick()}
                        className="md:hidden bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white p-2 rounded-lg shadow-md hover:shadow-lg transition-all"
                    >
                        <Plus size={20} />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-2 md:gap-4 w-full md:w-auto justify-end md:justify-end overflow-x-auto md:overflow-visible pb-1 md:pb-0 [&::-webkit-scrollbar]:hidden">
                <button
                    onClick={() => setIsHelpOpen(true)}
                    className="p-2.5 md:p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors shrink-0"
                    title={t('help.title', 'Help')}
                >
                    <HelpCircle size={20} className="md:w-5 md:h-5" />
                </button>
                <LanguageSwitcher />
                {currentView === 'CALENDAR' && (
                    <>
                        <div className="flex items-center gap-0.5 md:gap-1 bg-gray-100 rounded-lg p-0.5 md:p-1">
                            <button onClick={handlePrev} className="p-0.5 md:p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronLeft size={14} className="md:w-4 md:h-4" /></button>
                            <button onClick={() => setCurrentDate(new Date())} className="text-[10px] md:text-xs font-medium px-1.5 md:px-2 text-gray-600 hover:text-indigo-600">{t('view.today', 'Today')}</button>
                            <button onClick={handleNext} className="p-0.5 md:p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronRight size={14} className="md:w-4 md:h-4" /></button>
                        </div>

                        <div className="flex bg-gray-100 p-0.5 md:p-1 rounded-lg overflow-x-auto">
                            {[ViewMode.MONTH, ViewMode.WEEK, ViewMode.DAY].map((mode) => (
                                <button
                                    key={mode}
                                    onClick={() => setViewMode(mode)}
                                    className={`px-1.5 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs font-medium rounded-md transition-all capitalize ${viewMode === mode ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    {t(`view.${mode.toLowerCase()}`)}
                                </button>
                            ))}
                        </div>

                        {/* Filters Toggle */}
                        <div className="relative ms-2 hidden md:block">
                            <button
                                onClick={() => setIsFilterOpen(!isFilterOpen)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${isFilterOpen || statusFilter !== 'ALL' || filterStartDate || filterEndDate
                                    ? 'bg-indigo-50 text-indigo-600'
                                    : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                                    }`}
                            >
                                <Filter size={16} />
                                <span>{t('filters.title', 'Filters')}</span>
                                {(statusFilter !== 'ALL' || filterStartDate || filterEndDate) && (
                                    <span className="flex h-2 w-2 rounded-full bg-indigo-600"></span>
                                )}
                            </button>

                            {isFilterOpen && (
                                <>
                                    <div className="fixed inset-0 z-10" onClick={() => setIsFilterOpen(false)} />
                                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 p-4 z-20 flex flex-col gap-3 animate-scale-in origin-top-right">
                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-gray-500 uppercase">{t('filters.status', 'Status')}</label>
                                            <select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Status)}
                                                className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100"
                                            >
                                                <option value="ALL">{t('filters.allStatuses', 'All Statuses')}</option>
                                                <option value={Status.PENDING}>{t('filters.pending', 'Pending')}</option>
                                                <option value={Status.COMPLETED}>{t('filters.completed', 'Completed')}</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1">
                                            <label className="text-xs font-medium text-gray-500 uppercase">{t('filters.dateRange', 'Date Range')}</label>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">{t('filters.from', 'From')}</span>
                                                    <div className="relative">
                                                        <input
                                                            type="date"
                                                            value={filterStartDate ? format(filterStartDate, 'yyyy-MM-dd') : ''}
                                                            onChange={(e) => setFilterStartDate(e.target.value ? new Date(e.target.value) : null)}
                                                            className="w-full text-sm pl-10 pr-3 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer bg-white"
                                                        />
                                                        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                                    </div>
                                                </div>
                                                <div className="space-y-1">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">{t('filters.to', 'To')}</span>
                                                    <div className="relative">
                                                        <input
                                                            type="date"
                                                            value={filterEndDate ? format(filterEndDate, 'yyyy-MM-dd') : ''}
                                                            onChange={(e) => setFilterEndDate(e.target.value ? new Date(e.target.value) : null)}
                                                            className="w-full text-sm pl-10 pr-3 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer bg-white"
                                                        />
                                                        <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {(statusFilter !== 'ALL' || filterStartDate || filterEndDate) && (
                                            <button
                                                onClick={() => { setStatusFilter('ALL'); setFilterStartDate(null); setFilterEndDate(null); }}
                                                className="text-xs text-red-500 hover:text-red-600 font-medium py-1 text-center border-t border-gray-50 mt-1"
                                            >
                                                {t('filters.clear', 'Clear Filters')}
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </>
                )}

                {currentView === 'CALENDAR' && (
                    <button
                        onClick={() => handleCreateRouteClick()}
                        className="hidden md:flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-200 hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                        <Plus size={18} />
                        <span>{t('routes.createShort', 'Delivery Route')}</span>
                    </button>
                )}
            </div>
        </header>
    );
};
