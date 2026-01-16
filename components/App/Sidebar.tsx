import React from 'react';
import {
    X, Calendar as CalendarIcon, Users, Building2, Package, BarChart, ChevronDown, Activity, Settings, Info, LogOut, Truck, ShieldCheck
} from 'lucide-react';
import { User, Role } from '../../types';
import { getInitials, formatName } from '../../utils';
import { AppView } from '../../hooks/useAppState';

interface SidebarProps {
    t: (key: string, defaultValue?: string) => string;
    version: string;
    currentUser: User | null;
    currentView: string;
    setCurrentView: (view: any) => void;
    isReportsMenuOpen: boolean;
    setIsReportsMenuOpen: (open: boolean) => void;
    setIsMobileMenuOpen: (open: boolean) => void;
    isManager: boolean;
    handleLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
    t,
    version,
    currentUser,
    currentView,
    setCurrentView,
    isReportsMenuOpen,
    setIsReportsMenuOpen,
    setIsMobileMenuOpen,
    isManager,
    handleLogout
}) => {
    return (
        <div className="flex flex-col h-full">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <div className="flex items-center gap-3 text-brand font-bold text-xl">
                    <img src="/logo.png" alt="GoNow Logo" className="w-8 h-8 object-contain" />
                    <div className="flex flex-col">
                        <span>{t('appTitle', 'GoNow')}</span>
                        <span className="text-[10px] text-gray-400 font-normal">v{version}</span>
                    </div>
                </div>
                <button className="md:hidden text-gray-500" onClick={() => setIsMobileMenuOpen(false)}>
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1 p-4 space-y-8 overflow-y-auto">
                {/* User Profile Snippet */}
                <div className="flex items-center gap-3 px-2 py-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center text-brand font-bold text-sm border border-brand/20 shrink-0">
                        {currentUser && getInitials(currentUser.name)}
                    </div>
                    <div className="overflow-hidden">
                        <div className="text-sm font-bold truncate">{currentUser && formatName(currentUser.name)}</div>
                        <div className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">
                            {currentUser?.role}
                            {currentUser?.organizationName && (
                                <span className="ml-1 text-gray-400 normal-case border-l border-gray-300 pl-1">
                                    {currentUser.organizationName}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Navigation */}
                <div className="space-y-1">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">{t('nav.title', 'Menu')}</p>
                    <button
                        onClick={() => { setCurrentView('DASHBOARD'); setIsMobileMenuOpen(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'DASHBOARD' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <Activity size={18} />
                        {t('nav.dashboard', 'Command Center')}
                    </button>

                    <button
                        onClick={() => { setCurrentView('CALENDAR'); setIsMobileMenuOpen(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CALENDAR' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <CalendarIcon size={18} />
                        {t('nav.calendar', 'Calendar')}
                    </button>

                    {(isManager || currentUser?.role === Role.EMPLOYEE) && (
                        <button
                            onClick={() => { setCurrentView('CUSTOMERS'); setIsMobileMenuOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CUSTOMERS' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Building2 size={18} />
                            {t('nav.customers', 'Route Management')}
                        </button>
                    )}

                    {isManager && (
                        <button
                            onClick={() => { setCurrentView('TEAM'); setIsMobileMenuOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'TEAM' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Users size={18} />
                            {t('nav.team', 'Team Management')}
                        </button>
                    )}

                    {isManager && (
                        <button
                            onClick={() => { setCurrentView('PRODUCTS'); setIsMobileMenuOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'PRODUCTS' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Package size={18} />
                            {t('nav.products', 'Product Management')}
                        </button>
                    )}

                    {isManager && (
                        <button
                            onClick={() => { setCurrentView('FLEET'); setIsMobileMenuOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'FLEET' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Truck size={18} />
                            {t('nav.fleet', 'Fleet')}
                        </button>
                    )}

                    {isManager && (
                        <div className="space-y-1">
                            <button
                                onClick={() => setIsReportsMenuOpen(!isReportsMenuOpen)}
                                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'REPORTS' || currentView === 'WAREHOUSE' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                            >
                                <div className="flex items-center gap-3">
                                    <BarChart size={18} />
                                    <span>{t('nav.reports', 'Reports')}</span>
                                </div>
                                <ChevronDown size={16} className={`transition-transform duration-200 ${isReportsMenuOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isReportsMenuOpen && (
                                <div className="pl-9 space-y-1 animate-fadeIn">
                                    <button
                                        onClick={() => { setCurrentView('REPORTS'); setIsMobileMenuOpen(false); }}
                                        className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'REPORTS' ? 'bg-brand/20 text-brand' : 'text-gray-500 hover:bg-gray-50'}`}
                                    >
                                        <span>{t('nav.reportsDelivery', 'Delivery Performance')}</span>
                                    </button>
                                    <button
                                        onClick={() => { setCurrentView('WAREHOUSE'); setIsMobileMenuOpen(false); }}
                                        className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'WAREHOUSE' ? 'bg-brand/20 text-brand' : 'text-gray-500 hover:bg-gray-50'}`}
                                    >
                                        <span>{t('nav.reportsWarehouse', 'Inventory & Picking')}</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        onClick={() => { setCurrentView('APP_STATUS'); setIsMobileMenuOpen(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'APP_STATUS' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <Activity size={18} />
                        {t('nav.appStatus', 'System Status')}
                    </button>

                    {isManager && (
                        <button
                            onClick={() => { setCurrentView('SETTINGS'); setIsMobileMenuOpen(false); }}
                            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'SETTINGS' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <Settings size={18} />
                            {t('nav.settings', 'Settings')}
                        </button>
                    )}

                    <button
                        onClick={() => { setCurrentView('ABOUT'); setIsMobileMenuOpen(false); }}
                        className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'ABOUT' ? 'bg-brand/10 text-brand' : 'text-gray-600 hover:bg-gray-50'}`}
                    >
                        <Info size={18} />
                        {t('nav.about', 'About')}
                    </button>
                </div>
            </div>

            {currentUser?.role === Role.SUPER_ADMIN && (
                <button
                    onClick={() => setCurrentView('SUPER_ADMIN_DASHBOARD')}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${currentView === 'SUPER_ADMIN_DASHBOARD'
                        ? 'bg-indigo-50 text-indigo-700 border-r-4 border-indigo-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                        }`}
                >
                    <ShieldCheck size={20} />
                    SaaS Admin Console
                </button>
            )}

            <div className="pt-4 mt-4 border-t border-gray-100">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-500 cursor-pointer hover:bg-red-50 rounded-lg transition-colors"
                >
                    <LogOut size={16} />
                    <span>{t('login.signOut', 'Sign Out')}</span>
                </button>
            </div>
        </div>
    );
};
