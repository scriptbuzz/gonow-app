
import React, { useState, useMemo } from 'react';
import { User, Role, Todo, Status, TaskCategory } from '../types';
import { Plus, Trash2, Edit2, Shield, User as UserIcon, Eye, Mail, Phone, ChevronLeft, CheckCircle2, Clock, CircleDashed, ListTodo } from 'lucide-react';
import { format, isSameDay, isWithinInterval, addDays, startOfDay, isPast } from 'date-fns';
import { getInitials, formatName } from '../utils';
import { useTranslation } from 'react-i18next';

interface UserManagementProps {
  users: User[];
  currentUser: User;
  todos: Todo[];
  categories: TaskCategory[];
  onAddUser: () => void;
  onEditUser: (user: User) => void;
  onDeleteUser: (userId: string) => void;
  onTaskClick: (task: Todo) => void;
  onAddTask: (userId: string) => void;
}

const RoleBadge = ({ role }: { role: Role }) => {
  const { t } = useTranslation();
  switch (role) {
    case Role.ADMINISTRATOR:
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

const UserAvatar = ({ name, size = 'md' }: { name: string, size?: 'sm' | 'md' | 'lg' }) => {
  const dimensions = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-lg' : 'w-10 h-10 text-sm';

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
  todos,
  categories,
  onAddUser,
  onEditUser,
  onDeleteUser,
  onTaskClick,
  onAddTask
}) => {
  const { t } = useTranslation();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | Status>('ALL');
  const [daysFilter, setDaysFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'OVERDUE'>('ALL');

  const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR;

  // Filter tasks for the selected user
  const filteredTodos = useMemo(() => {
    if (!selectedUser) return [];

    const now = new Date();
    const todayStart = startOfDay(now);

    return todos.filter(todo => {
      if (todo.assigneeId !== selectedUser.id) return false;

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
  }, [selectedUser, todos, statusFilter, daysFilter]);

  // --- Render Task List View for Selected User ---
  if (selectedUser) {
    return (
      <div className="p-4 md:p-6 max-w-5xl mx-auto animate-fade-in">
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSelectedUser(null)}
              className="p-2 hover:bg-white hover:shadow rounded-lg transition-all text-gray-600"
            >
              <ChevronLeft size={24} />
            </button>
            <UserAvatar name={selectedUser.name} size="lg" />
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-gray-900">{formatName(selectedUser.name)}</h2>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <RoleBadge role={selectedUser.role} />
                <span>•</span>
                <span>{filteredTodos.length} {t('team.tasksFound')}</span>
              </div>
            </div>
          </div>

          {isManager && (
            <button
              onClick={() => onAddTask(selectedUser.id)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 md:px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
            >
              <Plus size={18} />
              <span className="hidden md:inline">{t('tasks.newTask')}</span>
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
          <div className="space-y-1 w-full md:w-auto">
            <label className="text-xs font-medium text-gray-500 uppercase">{t('filters.status')}</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="block w-full md:w-40 p-2 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="ALL">{t('filters.allStatuses')}</option>
              <option value={Status.PENDING}>{t('filters.pending')}</option>
              <option value={Status.COMPLETED}>{t('filters.completed')}</option>
            </select>
          </div>

          <div className="space-y-1 w-full md:w-auto">
            <label className="text-xs font-medium text-gray-500 uppercase">{t('filters.timeframe')}</label>
            <select
              value={daysFilter}
              onChange={(e) => setDaysFilter(e.target.value as any)}
              className="block w-full md:w-40 p-2 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="ALL">{t('filters.allTime')}</option>
              <option value="TODAY">{t('filters.dueToday')}</option>
              <option value="WEEK">{t('filters.dueThisWeek')}</option>
              <option value="OVERDUE">{t('filters.overdue')}</option>
            </select>
          </div>
        </div>

        {/* Task List */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {filteredTodos.length === 0 ? (
            <div className="p-8 md:p-12 text-center text-gray-400 flex flex-col items-center">
              <ListTodo size={48} className="mb-4 opacity-20" />
              <p className="font-medium">{t('filters.noTasks')}</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredTodos.map(todo => {
                // Find primary customer from destinations
                const primaryCustomerId = todo.destinations?.[0]?.customerId;
                const category = categories.find(c => c.id === primaryCustomerId);
                const isOverdue = isPast(todo.dueDate) && !isSameDay(new Date(), todo.dueDate) && todo.status !== Status.COMPLETED;
                const stopCount = todo.destinations?.length || 0;

                return (
                  <div
                    key={todo.id}
                    onClick={() => onTaskClick(todo)}
                    className="p-4 hover:bg-gray-50 transition-colors cursor-pointer flex items-center gap-4 group"
                  >
                    <div className="shrink-0">
                      <StatusIcon status={todo.status} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`font-medium text-gray-900 truncate ${todo.status === Status.COMPLETED ? 'line-through text-gray-400' : ''}`}>
                          {todo.title}
                        </span>
                        {category && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase ${TAILWIND_COLORS[category.color]?.bg100 || 'bg-gray-100'} ${TAILWIND_COLORS[category.color]?.text700 || 'text-gray-700'} whitespace-nowrap`}>
                            {category.name} {stopCount > 1 ? `+${stopCount - 1}` : ''}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">{todo.description}</p>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className={`text-sm font-medium ${isOverdue ? 'text-red-600' : 'text-gray-600'}`}>
                        {format(todo.dueDate, 'MMM d')}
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

  // --- Render User Grid (Default) ---
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto animate-fade-in">
      <div className="flex justify-between items-center mb-6 md:mb-8">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">{t('team.title')}</h2>
          <p className="text-sm md:text-base text-gray-500">{t('team.subtitle')}</p>
        </div>
        {isManager && (
          <button
            onClick={onAddUser}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-3 md:px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
          >
            <Plus size={18} />
            <span className="hidden md:inline">{t('team.addMember')}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {users.map((user) => (
          <div key={user.id} className="bg-white rounded-xl border border-gray-200 p-3 md:p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <UserAvatar name={user.name} size="md" />
                <div>
                  <h3 className="font-semibold text-gray-900 leading-tight">{formatName(user.name)}</h3>
                  <div className="mt-0.5"><RoleBadge role={user.role} /></div>
                </div>
              </div>
            </div>

            <div className="space-y-1 text-sm text-gray-600 py-1">
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-gray-400 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              {user.phoneNumber && (
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-gray-400 shrink-0" />
                  <span>{user.phoneNumber}</span>
                </div>
              )}
            </div>

            {isManager && (
              <div className="pt-3 border-t border-gray-50 mt-auto space-y-2">
                <button
                  onClick={() => setSelectedUser(user)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-md transition-colors"
                >
                  <ListTodo size={14} /> {t('team.viewTasks')}
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => onEditUser(user)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-1 text-xs text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-md transition-colors"
                  >
                    <Edit2 size={12} /> {t('common.edit')}
                  </button>
                  <button
                    onClick={() => onDeleteUser(user.id)}
                    disabled={user.id === currentUser.id}
                    className={`flex-1 flex items-center justify-center gap-2 px-3 py-1 text-xs rounded-md transition-colors ${user.id === currentUser.id
                      ? 'text-gray-300 cursor-not-allowed bg-gray-50'
                      : 'text-red-600 bg-red-50 hover:bg-red-100'
                      }`}
                  >
                    <Trash2 size={12} /> {user.id === currentUser.id ? t('team.current') : t('common.delete')}
                  </button>
                </div>
              </div>
            )}

            {!isManager && (
              <div className="pt-3 border-t border-gray-50 mt-auto text-xs text-gray-400 text-center">
                {t('team.viewOnly')}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserManagement;
