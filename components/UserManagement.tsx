
import React, { useState, useMemo, useEffect } from 'react';
import { User, Role, Route, Status, Customer } from '../types';
import { Plus, Trash2, Edit2, Shield, User as UserIcon, Eye, Mail, Phone, ChevronLeft, CheckCircle2, CircleDashed, ListTodo, Lock, Users, ChevronDown, Filter, Loader2 } from 'lucide-react';
import { format, isSameDay, isWithinInterval, addDays, startOfDay, isPast } from 'date-fns';
import { getInitials, formatName } from '../utils';
import { useTranslation } from 'react-i18next';
import { enUS, ar } from 'date-fns/locale';
import { PageHeader } from './PageHeader';
import { UserService } from '../services/userService';
import { getRoutesByAssignee } from '../services/RouteService';
import { Toast } from './Toast';
import { SearchInput } from './SearchInput';

interface UserManagementProps {
    users: User[]; // Kept for interface compatibility or fallback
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
    users: initialUsers,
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

    // Internal Data State
    const [userList, setUserList] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [totalCount, setTotalCount] = useState(0);

    // Routes State (Detail View)
    const [userRoutes, setUserRoutes] = useState<Route[]>([]);
    const [isRoutesLoading, setIsRoutesLoading] = useState(false);

    // Pagination State
    const [lastVisible, setLastVisible] = useState<any>(null);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);

    // Detail View State
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [statusFilter, setStatusFilter] = useState<'ALL' | Status>('ALL');
    const [daysFilter, setDaysFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'OVERDUE'>('ALL');

    // List View Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState<string>('ALL');

    const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR || currentUser.role === Role.SUPER_ADMIN;

    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    // --- Data Fetching Logic ---
    // Combined with Search Debounce below to avoid double-fetching on mount

    const fetchTotalCount = async () => {
        if (!currentUser.tenantId) return;
        const count = await UserService.getTotalCount(currentUser.tenantId);
        setTotalCount(count);
    };

    const loadUsers = async (isLoadMore = false) => {
        try {
            if (!currentUser.tenantId) return;
            if (isLoadMore) setIsLoadingMore(true);
            else setIsLoading(true);

            // Search Mode
            if (searchTerm.trim().length > 0) {
                if (isLoadMore) {
                    setIsLoadingMore(false);
                    return;
                }
                const results = await UserService.searchUsers(currentUser.tenantId, searchTerm);
                setUserList(results);
                setHasMore(false);
            }
            // Standard Pagination Mode
            else {
                const cursor = isLoadMore ? lastVisible : null;
                const { users: newUsers, lastVisible: newLast } = await UserService.getPaginated(currentUser.tenantId, cursor);

                if (isLoadMore) {
                    setUserList(prev => [...prev, ...newUsers]);
                } else {
                    setUserList(newUsers);
                }

                setLastVisible(newLast);
                setHasMore(newUsers.length === 20); // standard page size
            }
        } catch (err) {
            console.error("Failed to load users", err);
            showToast('Error loading users. Please refresh in a few minutes while we update our systems.', 'error');
            if (err instanceof Error && err.message.includes('index')) {
                // Squelch strictly for index building noise if desired, but better to show
            }
            // But wait, there is no toast state in UserManagement for *general* errors, only delete confirmation?
            // Let's check imports. import { Toast } from './Toast';
            // But no local state for it?
            // Ah, we see `const [toast, setToast]` in CustomerManagement but NOT in UserManagement.
            // We need to add toast state to UserManagement first.
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    };

    // Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => {
            loadUsers();
            if (!searchTerm) fetchTotalCount();
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm, currentUser.tenantId]);

    const handleLoadMore = () => {
        if (!isLoadingMore && hasMore) {
            loadUsers(true);
        }
    };

    // Load Routes for Selected User
    useEffect(() => {
        if (selectedUser) {
            const loadUserRoutes = async () => {
                if (!currentUser?.tenantId) return;
                setIsRoutesLoading(true);
                try {
                    const r = await getRoutesByAssignee(selectedUser.id, currentUser.tenantId);
                    setUserRoutes(r);
                } catch (error) {
                    console.error("Failed to load user routes", error);
                } finally {
                    setIsRoutesLoading(false);
                }
            };
            loadUserRoutes();
        } else {
            setUserRoutes([]);
        }
    }, [selectedUser]);

    // Filter Users for "List View" (Client-side role filter on fetched results)
    const filteredUsers = useMemo(() => {
        return userList.filter(user => {
            if (roleFilter !== 'ALL' && user.role !== roleFilter) return false;
            return true;
        }).sort((a, b) => a.name.localeCompare(b.name));
    }, [userList, roleFilter]);

    // Filter tasks for the selected user (Detail View)
    const filteredTodos = useMemo(() => {
        if (!selectedUser) return [];

        const now = new Date();
        const todayStart = startOfDay(now);

        return userRoutes.filter(todo => {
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
    }, [selectedUser, userRoutes, statusFilter, daysFilter]);

    // --- Render Task List View for Selected User ---
    if (selectedUser) {
        return (
            <div className="page-container animate-fade-in">
                {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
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
                            className="flex items-center gap-2 bg-brand hover:bg-brand-hover text-white px-3 md:px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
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
                    {isRoutesLoading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                        </div>
                    ) : filteredTodos.length === 0 ? (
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
        <div className="page-container animate-fade-in pb-24 md:pb-6">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <PageHeader
                title={
                    <div className="flex items-center gap-3">
                        <Users className="w-8 h-8 text-brand" />
                        {t('team.title')}
                        {totalCount > 0 && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full font-medium">
                                {t('team.totalUsers')}: {totalCount}
                            </span>
                        )}
                    </div>
                }
                subtitle={t('team.subtitle')}
                actions={
                    isManager && (
                        <button
                            onClick={onAddUser}
                            className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors shadow-sm hover:shadow-md"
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
                            className="bg-brand hover:bg-brand-hover text-white p-2 rounded-lg flex items-center justify-center gap-2 text-sm font-medium w-full transition-colors shadow-sm"
                        >
                            <Plus size={18} />
                            {t('team.addMember')}
                        </button>
                    )
                }
            />

            <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm mb-6">
                <SearchInput
                    value={searchTerm}
                    onChange={setSearchTerm}
                    placeholder={t('team.searchPlaceholder', 'Search members...')}
                    className="flex-1 min-w-[200px]"
                />

                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide items-center">
                    <div className="flex items-center gap-2 px-3 border-r border-gray-100 pr-4 mr-2 h-full">
                        <Filter className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:inline">{t('filters.title', 'Filter')}</span>
                    </div>

                    <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
                    >
                        <option value="ALL">{t('team.allRoles', 'All Roles')}</option>
                        <option value={Role.ADMINISTRATOR}>{t('team.administrator')}</option>
                        <option value={Role.MANAGER}>{t('team.manager')}</option>
                        <option value={Role.EMPLOYEE}>{t('team.employee')}</option>
                        <option value={Role.VIEWER}>{t('team.viewer')}</option>
                    </select>

                    {(roleFilter !== 'ALL' || searchTerm !== '') && (
                        <button
                            onClick={() => {
                                setRoleFilter('ALL');
                                setSearchTerm('');
                            }}
                            className="text-xs text-gray-500 hover:text-red-600 font-medium px-2 py-1 rounded bg-gray-50 hover:bg-red-50 transition-colors whitespace-nowrap ml-2"
                        >
                            {t('filters.clear')}
                        </button>
                    )}
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                </div>
            ) : userList.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">{t('team.noUsers', 'No users found')}</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                    <th className="px-4 md:px-6 py-4">{t('team.form.name')}</th>
                                    <th className="px-4 md:px-6 py-4">{t('team.form.role')}</th>
                                    <th className="px-4 md:px-6 py-4">{t('team.form.email')}</th>
                                    <th className="px-4 md:px-6 py-4">{t('team.form.phone')}</th>
                                    <th className="px-4 md:px-6 py-4 text-right">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-4 md:px-6 py-3">
                                            <div className="flex items-center gap-3">
                                                <UserAvatar name={user.name} size="sm" />
                                                <div className="font-medium text-gray-900">{formatName(user.name)}</div>
                                            </div>
                                        </td>
                                        <td className="px-4 md:px-6 py-3">
                                            <RoleBadge role={user.role} />
                                        </td>
                                        <td className="px-4 md:px-6 py-3 text-sm text-gray-600">
                                            <div className="flex items-center gap-2">
                                                <Mail size={14} className="text-gray-400" />
                                                {user.email}
                                            </div>
                                        </td>
                                        <td className="px-4 md:px-6 py-3 text-sm text-gray-600">
                                            {user.phoneNumber ? (
                                                <div className="flex items-center gap-2">
                                                    <Phone size={14} className="text-gray-400" />
                                                    {user.phoneNumber}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400">-</span>
                                            )}
                                        </td>
                                        <td className="px-4 md:px-6 py-3 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                {isManager && (
                                                    <>
                                                        <button
                                                            onClick={() => setSelectedUser(user)}
                                                            className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                                            title={t('team.viewRoutes')}
                                                        >
                                                            <ListTodo size={16} />
                                                        </button>
                                                        <button
                                                            onClick={() => onEditUser(user)}
                                                            disabled={user.role === Role.ADMINISTRATOR && (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.SUPER_ADMIN)}
                                                            className={`p-2 rounded-lg transition-colors ${(user.role === Role.ADMINISTRATOR && (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.SUPER_ADMIN))
                                                                ? 'text-gray-300 cursor-not-allowed'
                                                                : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                                                                }`}
                                                            title={(user.role === Role.ADMINISTRATOR && (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.SUPER_ADMIN)) ? t('team.adminProtected') : t('common.edit')}
                                                        >
                                                            {(user.role === Role.ADMINISTRATOR && (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.SUPER_ADMIN)) ? <Lock size={16} /> : <Edit2 size={16} />}
                                                        </button>
                                                        <button
                                                            onClick={() => onDeleteUser(user.id)}
                                                            disabled={user.id === currentUser.id || (user.role === Role.ADMINISTRATOR && (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.SUPER_ADMIN))}
                                                            className={`p-2 rounded-lg transition-colors ${(user.id === currentUser.id || (user.role === Role.ADMINISTRATOR && (currentUser.role !== Role.ADMINISTRATOR && currentUser.role !== Role.SUPER_ADMIN)))
                                                                ? 'text-gray-300 cursor-not-allowed'
                                                                : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                                                                }`}
                                                            title={user.id === currentUser.id ? t('team.current') : t('common.delete')}
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Load More Button */}
            {hasMore && !isLoading && userList.length > 0 && (
                <div className="flex justify-center py-4">
                    <button
                        onClick={handleLoadMore}
                        disabled={isLoadingMore}
                        className="flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm disabled:opacity-50"
                    >
                        {isLoadingMore ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {t('common.loading', 'Loading...')}
                            </>
                        ) : (
                            <>
                                <ChevronDown className="w-4 h-4" />
                                {t('common.loadMore', 'Load More')}
                                <span className="text-xs font-normal opacity-70 ml-1">
                                    ({totalCount - userList.length} {t('common.remaining', 'remaining')})
                                </span>
                            </>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

export default UserManagement;
