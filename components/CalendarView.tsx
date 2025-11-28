
import React, { useMemo } from 'react';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  isSameMonth,
  isSameDay,
  startOfDay
} from 'date-fns';
import { Todo, Status, ViewMode, TaskCategory, User } from '../types';
import { CheckCircle2, Clock, CircleDashed } from 'lucide-react';
import { getInitials } from '../utils';

interface CalendarViewProps {
  currentDate: Date;
  todos: Todo[];
  categories: TaskCategory[];
  users: User[];
  viewMode: ViewMode;
  onTaskClick: (task: Todo) => void;
}

const getStatusColor = (status: Status) => {
  switch (status) {
    case Status.COMPLETED: return 'bg-green-100 text-green-700 border-green-200';
    case Status.PENDING: return 'bg-amber-100 text-amber-700 border-amber-200';
  }
};

const StatusIcon = ({ status, size = 14 }: { status: Status; size?: number }) => {
  switch (status) {
    case Status.COMPLETED: return <CheckCircle2 size={size} />;
    case Status.PENDING: return <CircleDashed size={size} />;
  }
};

const CalendarView: React.FC<CalendarViewProps> = ({ currentDate, todos, categories, users, viewMode, onTaskClick }) => {

  // Generate calendar days based on view mode
  const calendarDays = useMemo(() => {
    if (viewMode === ViewMode.MONTH) {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const start = startOfWeek(monthStart);
      const end = endOfWeek(monthEnd);
      return eachDayOfInterval({ start, end });
    } else if (viewMode === ViewMode.WEEK) {
      const start = startOfWeek(currentDate);
      const end = endOfWeek(currentDate);
      return eachDayOfInterval({ start, end });
    } else {
      // Day view - return single day explicitly
      return [startOfDay(currentDate)];
    }
  }, [currentDate, viewMode]);

  // Get todos for a specific day
  const getTodosForDay = (date: Date) => {
    return todos.filter(todo => isSameDay(todo.dueDate, date));
  };

  // Get primary customer for display (first one in route)
  const getPrimaryCustomer = (todo: Todo) => {
    if (!todo.destinations || todo.destinations.length === 0) return null;
    const firstDest = todo.destinations[0];
    return categories.find(c => c.id === firstDest.customerId);
  };

  const getAssignee = (assigneeId: string) => {
    return users.find(u => u.id === assigneeId);
  };

  // --- Renderers ---

  const renderMonthView = () => (
    <div className="overflow-x-auto pb-2">
      <div className="min-w-[600px] grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-gray-50 p-2 text-xs font-semibold text-gray-500 text-center uppercase tracking-wider">
            {day}
          </div>
        ))}
        {calendarDays.map((day, idx) => {
          const dayTodos = getTodosForDay(day);
          const isToday = isSameDay(day, new Date());
          const isCurrentMonth = isSameMonth(day, currentDate);

          return (
            <div
              key={day.toString()}
              className={`min-h-[100px] md:min-h-[120px] bg-white p-1 md:p-2 transition-colors hover:bg-gray-50 flex flex-col gap-1
                ${!isCurrentMonth ? 'bg-gray-50/50 text-gray-400' : ''}
              `}
            >
              <div className={`text-xs md:text-sm font-medium w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-full mb-1
                ${isToday ? 'bg-indigo-600 text-white' : 'text-gray-700'}
              `}>
                {format(day, 'd')}
              </div>

              <div className="flex-1 flex flex-col gap-1 overflow-y-auto max-h-[60px] md:max-h-[80px] no-scrollbar">
                {dayTodos.map(todo => {
                  const primaryCustomer = getPrimaryCustomer(todo);
                  const catColor = primaryCustomer?.color;
                  const assignee = getAssignee(todo.assigneeId);

                  return (
                    <button
                      key={todo.id}
                      onClick={() => onTaskClick(todo)}
                      className={`text-[10px] md:text-xs px-1.5 py-1 rounded border flex items-center gap-1.5 text-left truncate w-full ${getStatusColor(todo.status)} relative overflow-hidden`}
                    >
                      {catColor && (
                        <div className={`absolute start-0 top-0 bottom-0 w-1 bg-${catColor}-500`} />
                      )}
                      <span className={`shrink-0 ${catColor ? 'ps-1' : ''}`}><StatusIcon status={todo.status} size={10} /></span>
                      <span className="truncate font-medium flex-1">{todo.title}</span>
                      {assignee && (
                        <div className="shrink-0 w-4 h-4 rounded-full bg-indigo-200 text-indigo-800 flex items-center justify-center text-[8px] font-bold border border-white" title={assignee.name}>
                          {getInitials(assignee.name)}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderWeekView = () => (
    <div className="overflow-x-auto pb-2 h-full">
      <div className="min-w-[800px] grid grid-cols-7 gap-4 h-full min-h-[500px]">
        {calendarDays.map((day) => {
          const dayTodos = getTodosForDay(day);
          const isToday = isSameDay(day, new Date());

          return (
            <div key={day.toString()} className="flex flex-col gap-2 h-full">
              <div className={`p-3 rounded-xl text-center border ${isToday ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-200'}`}>
                <div className="text-xs opacity-75 uppercase tracking-wide mb-1">{format(day, 'EEE')}</div>
                <div className="text-xl font-bold">{format(day, 'd')}</div>
              </div>

              <div className="flex-1 bg-gray-50 rounded-xl border border-gray-100 p-2 space-y-2 overflow-y-auto">
                {dayTodos.length === 0 && (
                  <div className="h-full flex items-center justify-center text-gray-300 text-xs italic">
                    No tasks
                  </div>
                )}
                {dayTodos.map(todo => {
                  const primaryCustomer = getPrimaryCustomer(todo);
                  const catColor = primaryCustomer?.color;
                  const assignee = getAssignee(todo.assigneeId);

                  return (
                    <div
                      key={todo.id}
                      onClick={() => onTaskClick(todo)}
                      className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm cursor-pointer hover:shadow-md transition-shadow group relative overflow-hidden"
                    >
                      {catColor && (
                        <div className={`absolute top-0 end-0 w-0 h-0 border-t-[24px] border-s-[24px] border-t-${catColor}-500 border-s-transparent`} />
                      )}
                      <div className="flex justify-between items-start mb-2 pe-4">
                        <div className={`p-1 rounded-md ${getStatusColor(todo.status)}`}>
                          <StatusIcon status={todo.status} size={12} />
                        </div>
                        {assignee && (
                          <div className="flex items-center gap-1 bg-gray-50 px-1.5 py-0.5 rounded-full border border-gray-100">
                            <div className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[8px] font-bold">
                              {getInitials(assignee.name)}
                            </div>
                            <span className="text-[10px] text-gray-600 truncate max-w-[60px]">{assignee.name.split(' ')[0]}</span>
                          </div>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold text-gray-800 mb-1 group-hover:text-indigo-600 transition-colors">{todo.title}</h4>
                      <p className="text-xs text-gray-500 line-clamp-2">{todo.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderDayView = () => {
    const day = calendarDays[0];
    if (!day) return null;
    const dayTodos = getTodosForDay(day);

    return (
      <div className="max-w-3xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-indigo-50 p-4 md:p-6 border-b border-indigo-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-indigo-900">{format(day, 'EEEE')}</h2>
            <p className="text-sm md:text-base text-indigo-600">{format(day, 'MMMM d, yyyy')}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl md:text-3xl font-bold text-indigo-900">{dayTodos.length}</div>
            <div className="text-[10px] md:text-xs font-medium text-indigo-600 uppercase tracking-wide">Tasks</div>
          </div>
        </div>

        <div className="divide-y divide-gray-100 bg-white min-h-[400px]">
          {dayTodos.length === 0 ? (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center h-full pt-24">
              <Clock className="mb-3 opacity-20" size={48} />
              <p>No tasks scheduled for this day.</p>
            </div>
          ) : (
            dayTodos.map(todo => {
              const primaryCustomer = getPrimaryCustomer(todo);
              const catColor = primaryCustomer?.color;
              const assignee = getAssignee(todo.assigneeId);

              return (
                <div
                  key={todo.id}
                  onClick={() => onTaskClick(todo)}
                  className="p-4 md:p-5 hover:bg-gray-50 transition-colors cursor-pointer flex items-center gap-3 md:gap-4 group relative overflow-hidden"
                >
                  {catColor && (
                    <div className={`absolute start-0 top-0 bottom-0 w-1.5 bg-${catColor}-500`} />
                  )}
                  <div className={`shrink-0 p-2 rounded-full ${getStatusColor(todo.status)}`}>
                    <StatusIcon status={todo.status} size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-0.5">
                      <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate max-w-full">{todo.title}</h3>
                      {primaryCustomer && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase bg-${primaryCustomer.color}-100 text-${primaryCustomer.color}-700 whitespace-nowrap`}>
                          {primaryCustomer.name}
                          {todo.destinations.length > 1 && ` +${todo.destinations.length - 1}`}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{todo.description}</p>
                  </div>

                  {assignee && (
                    <div className="hidden md:flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100 shrink-0">
                      <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold">
                        {getInitials(assignee.name)}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-gray-700">{assignee.name}</span>
                        <span className="text-[10px] text-gray-400 leading-none">{assignee.role}</span>
                      </div>
                    </div>
                  )}

                  <div className="hidden md:block text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded shrink-0">
                    {format(todo.dueDate, 'MMM d')}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in h-full" key={viewMode}>
      {viewMode === ViewMode.MONTH && renderMonthView()}
      {viewMode === ViewMode.WEEK && renderWeekView()}
      {viewMode === ViewMode.DAY && renderDayView()}
    </div>
  );
};

export default CalendarView;
