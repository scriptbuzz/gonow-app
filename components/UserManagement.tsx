
import React, { useState, useMemo } from 'react';
import { User, Role, Route, Status, Customer } from '../types';
import { Plus, Trash2, Edit2, Shield, User as UserIcon, Eye, Mail, Phone, ChevronLeft, CheckCircle2, Clock, CircleDashed, ListTodo, Lock, Users, ChevronDown } from 'lucide-react';
import { format, isSameDay, isWithinInterval, addDays, startOfDay, isPast } from 'date-fns';
import { getInitials, formatName } from '../utils';
import { useTranslation } from 'react-i18next';
import { enUS, ar } from 'date-fns/locale';
import { PageHeader } from './PageHeader';

interface UserManagementProps {
    users: User[];
    currentUser: User;
    routes: Route[];
    customers: Customer[];
    onAddUser: () => void;
    onEditUser: (user: User) => void;
    onDeleteUser: (userId: string) => void;
    onRouteClick: (route: Route) => void;
    onAddRoute: (userId: string) => void;
}

const RoleBadge = ({ role }: { role: Role }) => {
    const { t } = useTranslation();
    switch (role) {
        case Role.ADMINISTRATOR:
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    <Shield size={10} /> {t('team.administrator')}
                </span>
            );
        case Role.MANAGER:
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                    <Shield size={10} /> {t('team.manager')}
                </span>
            );
        case Role.EMPLOYEE:
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    <UserIcon size={10} /> {t('team.employee')}
                </span>
            );
        case Role.VIEWER:
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                    <Eye size={10} /> {t('team.viewer')}
                </span>
            );
        case Role.PENDING:
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                    <CircleDashed size={10} /> {t('team.pending') || 'Pending'}
                </span>
            );
    }
};

const StatusIcon = ({ status }: { status: Status }) => {
    switch (status) {
        case Status.COMPLETED: return <CheckCircle2 size={16} className="text-green-600" />;
        case Status.PENDING: return <CircleDashed size={16} className="text-amber-600" />;
    }
};

const UserAvatar = ({ name, size = 'md' }: { name: string, size?: 'sm' | 'md' | 'lg' | 'xl' }) => {
    let dimensions = 'w-10 h-10 text-sm';
    if (size === 'sm') dimensions = 'w-8 h-8 text-xs';
    if (size === 'lg') dimensions = 'w-12 h-12 text-lg';
    if (size === 'xl') dimensions = 'w-20 h-20 text-2xl'; // New larger size for cards

    return (
        <div className={`${dimensions} rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold border-2 border-white shadow-sm shrink-0`}>
            {getInitials(name)}
        </div>
    );
};

const TAILWIND_COLORS: Record<string, { bg100: string, text700: string }> = {
    slate: { bg100: 'bg-slate-100', text700: 'text-slate-700' },
    red: { bg100: 'bg-red-100', text700: 'text-red-700' },
    orange: { bg100: 'bg-orange-100', text700: 'text-orange-700' },
    amber: { bg100: 'bg-amber-100', text700: 'text-amber-700' },
    yellow: { bg100: 'bg-yellow-100', text700: 'text-yellow-700' },
    lime: { bg100: 'bg-lime-100', text700: 'text-lime-700' },
    green: { bg100: 'bg-green-100', text700: 'text-green-700' },
    emerald: { bg100: 'bg-emerald-100', text700: 'text-emerald-700' },
    teal: { bg100: 'bg-teal-100', text700: 'text-teal-700' },
    cyan: { bg100: 'bg-cyan-100', text700: 'text-cyan-700' },
    sky: { bg100: 'bg-sky-100', text700: 'text-sky-700' },
    blue: { bg100: 'bg-blue-100', text700: 'text-blue-700' },
    indigo: { bg100: 'bg-indigo-100', text700: 'text-indigo-700' },
    violet: { bg100: 'bg-violet-100', text700: 'text-violet-700' },
    purple: { bg100: 'bg-purple-100', text700: 'text-purple-700' },
    fuchsia: { bg100: 'bg-fuchsia-100', text700: 'text-fuchsia-700' },
    pink: { bg100: 'bg-pink-100', text700: 'text-pink-700' },
    rose: { bg100: 'bg-rose-100', text700: 'text-rose-700' },
};

const UserManagement: React.FC<UserManagementProps> = ({
    users,
    currentUser,
    routes,
    customers,
    onAddUser,
    onEditUser,
    onDeleteUser,
    onRouteClick,
    onAddRoute
}) => {
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'ar' ? ar : enUS;
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [statusFilter, setStatusFilter] = useState<'ALL' | Status>('ALL');
    const [daysFilter, setDaysFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'OVERDUE'>('ALL');

    const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR;

    // Filter tasks for the selected user
    const filteredTodos = useMemo(() => {
        if (!selectedUser) return [];

        const now = new Date();
        const todayStart = startOfDay(now);

        return routes.filter(todo => {
            if (todo.assignedTo !== selectedUser.id) return false;

            // Status Filter
            if (statusFilter !== 'ALL' && todo.status !== statusFilter) return false;

            // Days Filter
            if (daysFilter === 'TODAY') {
                return isSameDay(todayStart, todo.dueDate);
            }
            if (daysFilter === 'WEEK') {
                return isWithinInterval(todo.dueDate, { start: todayStart, end: addDays(todayStart, 7) });
            }
            if (daysFilter === 'OVERDUE') {
                return isPast(todo.dueDate) && !isSameDay(todayStart, todo.dueDate) && todo.status !== Status.COMPLETED;
            }

            return true;
        }).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    }, [selectedUser, routes, statusFilter, daysFilter]);

    // --- Render Task List View for Selected User ---
    if (selectedUser) {
        return (
            <div className="p-4 md:p-6 max-w-5xl mx-auto animate-fade-in">
                <div className="flex flex-col md:flex-row items-center justify-between mb-6 md:mb-8 gap-4">
                    <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
                        <div className="flex items-center gap-4 self-start md:self-auto">
                            <button
                                onClick={() => setSelectedUser(null)}
                                className="p-2 hover:bg-white hover:shadow rounded-lg transition-all text-gray-600"
                            >
                                <ChevronLeft size={24} />
                            </button>
                        </div>
                        <UserAvatar name={selectedUser.name} size="lg" />
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-gray-900">{formatName(selectedUser.name)}</h2>
                            <div className="flex items-center justify-center md:justify-start gap-2 text-sm text-gray-500">
                                <RoleBadge role={selectedUser.role} />
                                <span>•</span>
                                <span>{filteredTodos.length} {t('team.routesFound')}</span>
                            </div>
                        </div>
                    </div>

                    {isManager && (
                        <button
                            onClick={() => onAddRoute(selectedUser.id)}
                            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 md:px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
                        >
                            <Plus size={18} />
                            <span className="hidden md:inline">{t('routes.createNew')}</span>
                        </button>
                    )}
                </div>

                {/* Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm transition-all">
                    <div className="space-y-1 w-full md:w-auto overflow-visible">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">{t('filters.status')}</label>
                        <div className="relative">
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value as any)}
                                className="appearance-none block w-full md:w-44 pl-4 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-200 bg-white cursor-pointer hover:border-indigo-300 transition-all font-medium text-gray-700"
                            >
                                <option value="ALL">{t('filters.allStatuses')}</option>
                                <option value={Status.PENDING}>{t('filters.pending')}</option>
                                <option value={Status.COMPLETED}>{t('filters.completed')}</option>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                    </div>

                    <div className="space-y-1 w-full md:w-auto overflow-visible">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1">{t('filters.timeframe')}</label>
                        <div className="relative">
                            <select
                                value={daysFilter}
                                onChange={(e) => setDaysFilter(e.target.value as any)}
                                className="appearance-none block w-full md:w-44 pl-4 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-200 bg-white cursor-pointer hover:border-indigo-300 transition-all font-medium text-gray-700"
                            >
                                <option value="ALL">{t('filters.allTime')}</option>
                                <option value="TODAY">{t('filters.dueToday')}</option>
                                <option value="WEEK">{t('filters.dueThisWeek')}</option>
                                <option value="OVERDUE">{t('filters.overdue')}</option>
                            </select>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                    </div>
                </div>

                {/* Task List */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                    {filteredTodos.length === 0 ? (
                        <div className="p-8 md:p-12 text-center text-gray-400 flex flex-col items-center">
                            <ListTodo size={48} className="mb-4 opacity-20" />
                            <p className="font-medium">{t('filters.noRoutes')}</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {filteredTodos.map(todo => {
                                // Find primary customer from destinations
                                const primaryCustomerId = todo.destinations?.[0]?.customerId;
                                const category = customers.find(c => c.id === primaryCustomerId);
                                const isOverdue = isPast(todo.dueDate) && !isSameDay(new Date(), todo.dueDate) && todo.status !== Status.COMPLETED;
                                const stopCount = todo.destinations?.length || 0;

                                return (
                                    <div
                                        key={todo.id}
                                        onClick={() => onRouteClick(todo)}
                                        className="p-4 hover:bg-gray-50 transition-colors cursor-pointer flex items-center gap-4 group"
                                    >
                                        <div className="shrink-0">
                                            <StatusIcon status={todo.status} />
                                        </div>

                                        <div className="flex-1 min-w-0 lg:flex lg:items-center lg:gap-4">
                                            <div className="lg:w-1/3">
                                                <div className="flex flex-wrap items-center gap-2 mb-1 lg:mb-0">
                                                    <span className={`font-medium text-gray-900 truncate ${todo.status === Status.COMPLETED ? 'line-through text-gray-400' : ''}`}>
                                                        {todo.title}
                                                    </span>
                                                    {category && (
                                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase ${TAILWIND_COLORS[category.color]?.bg100 || 'bg-gray-100'} ${TAILWIND_COLORS[category.color]?.text700 || 'text-gray-700'} break-words text-left h-auto`}>
                                                            {category.name} {stopCount > 1 ? `+${stopCount - 1}` : ''}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="lg:flex-1">
                                                <p className="text-sm text-gray-500 truncate lg:whitespace-normal lg:line-clamp-2">{todo.description}</p>
                                            </div>
                                        </div>

                                        <div className="shrink-0 text-center md:w-24">
                                            <div className={`text-sm font-medium ${isOverdue ? 'text-red-600' : 'text-gray-600'}`}>
                                                {format(todo.dueDate, 'MMM d', { locale: dateLocale })}
                                            </div>
                                            {isOverdue && <div className="text-[10px] font-bold text-red-500 uppercase">{t('filters.overdue')}</div>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // --- Render User Grid (Premium Card Layout) ---
    return (
        <div className="p-4 md:p-6 max-w-7xl mx-auto animate-fade-in pb-24 md:pb-6">
            <PageHeader
                title={
                    <div className="flex items-center gap-3">
                        <Users className="w-8 h-8 text-indigo-600" />
                        {t('team.title')}
                    </div>
                }
                subtitle={t('team.subtitle')}
                actions={
                    isManager && (
                        <button
                            onClick={onAddUser}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors shadow-sm hover:shadow-md"
                        >
                            <Plus size={18} />
                            {t('team.addMember')}
                        </button>
                    )
                }
                mobileActions={
                    isManager && (
                        <button
                            onClick={onAddUser}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg flex items-center justify-center gap-2 text-sm font-medium w-full transition-colors shadow-sm"
                        >
                            <Plus size={18} />
                            {t('team.addMember')}
                        </button>
                    )
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {users.map((user) => (
                    <div
                        key={user.id}
                        className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group relative flex flex-col"
                    >
                        {/* Decorative Header Background */}
                        <div className="h-24 bg-gradient-to-br from-indigo-50 to-purple-50 w-full relative">
                            {/* Role Badge Positioned Top Right */}
                            <div className="absolute top-4 right-4">
                                <RoleBadge role={user.role} />
                            </div>
                        </div>

                        <div className="px-6 pb-6 flex-1 flex flex-col items-center -mt-12 text-center relative z-10">
                            {/* Avatar with Ring */}
                            <div className="ring-4 ring-white rounded-full shadow-sm mb-4 bg-white">
                                <UserAvatar name={user.name} size="xl" />
                            </div>

                            <h3 className="text-lg font-bold text-gray-900 mb-1">{formatName(user.name)}</h3>

                            {/* Contact Info */}
                            <div className="w-full space-y-3 mt-4 mb-2">
                                <div className="flex items-center justify-center gap-2 text-sm text-gray-600 bg-gray-50 py-2 px-3 rounded-lg border border-gray-100">
                                    <Mail size={14} className="text-indigo-400 shrink-0" />
                                    <span className="truncate">{user.email}</span>
                                </div>
                                {user.phoneNumber && (
                                    <div className="flex items-center justify-center gap-2 text-sm text-gray-600 bg-gray-50 py-2 px-3 rounded-lg border border-gray-100">
                                        <Phone size={14} className="text-green-500 shrink-0" />
                                        <span>{user.phoneNumber}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Actions Footer */}
                        {isManager && (
                            <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex justify-center gap-2">
                                <button
                                    onClick={() => setSelectedUser(user)}
                                    className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                                >
                                    <ListTodo size={16} />
                                    {t('team.viewRoutes')}
                                </button>
                                <button
                                    onClick={() => onEditUser(user)}
                                    // Allow editing if target is NOT Admin OR if current user IS Admin
                                    disabled={user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR}
                                    className={`p-2 rounded-lg transition-all border border-transparent ${(user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR)
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'text-gray-600 hover:bg-white hover:text-indigo-600 hover:shadow-sm hover:border-gray-200'
                                        }`}
                                    title={(user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR) ? t('team.adminProtected') : t('common.edit')}
                                >
                                    {(user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR) ? <Lock size={16} /> : <Edit2 size={16} />}
                                </button>
                                <button
                                    onClick={() => onDeleteUser(user.id)}
                                    // Prevent self-delete. Prevent Admin delete if not Admin.
                                    disabled={user.id === currentUser.id || (user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR)}
                                    className={`p-2 rounded-lg transition-all border border-transparent ${(user.id === currentUser.id || (user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR))
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'text-gray-600 hover:bg-white hover:text-red-600 hover:shadow-sm hover:border-gray-200'
                                        }`}
                                    title={
                                        user.id === currentUser.id
                                            ? t('team.current')
                                            : ((user.role === Role.ADMINISTRATOR && currentUser.role !== Role.ADMINISTRATOR) ? t('team.adminProtected') : t('common.delete'))
                                    }
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        )}
                    </div>
                ))}

                {/* Add New Member Card Placeholder (Optional Visual Cue) */}
                {isManager && (
                    <button
                        onClick={onAddUser}
                        className="rounded-2xl border-2 border-dashed border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/30 flex flex-col items-center justify-center p-6 text-gray-400 hover:text-indigo-600 transition-all min-h-[300px] group"
                    >
                        <div className="w-16 h-16 rounded-full bg-gray-50 group-hover:bg-indigo-100 flex items-center justify-center mb-4 transition-colors">
                            <Plus size={32} />
                        </div>
                        <span className="font-medium text-lg">{t('team.addMember')}</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default UserManagement;
