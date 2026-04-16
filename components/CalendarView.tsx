
import React, { useMemo, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  startOfMonth,
  endOfMonth,
  isSameMonth,
  isSameDay,
  startOfDay,
  subDays
} from 'date-fns';
import { Route, Status, ViewMode, Customer, User } from '../types';
import { CheckCircle2, Clock, CircleDashed, Image } from 'lucide-react';
import { getInitials } from '../utils';
import { getRoutesByDateRange, getRoutesLiteByDateRange } from '../services/RouteService';
import { CustomerService } from '../services/customerService';
import LoadingSpinner from './UI/LoadingSpinner';
import RefreshButton from './UI/RefreshButton';

interface CalendarViewProps {
  currentDate: Date;
  customers?: Customer[]; // internal state or passed prop fallback
  users: User[];
  viewMode: ViewMode;
  onRouteClick: (route: Route) => void;
  // Filters
  filterStatus?: 'ALL' | Status;
  filterStartDate?: Date | null;
  filterEndDate?: Date | null;
  currentUser?: User | null;
  onViewChange?: (view: ViewMode) => void;
  onDateChange?: (date: Date) => void;
}

const getStatusColor = (status: Status) => {
  switch (status) {
    case Status.COMPLETED: return 'bg-emerald-50 text-emerald-700 border border-emerald-100';
    case Status.PENDING: return 'bg-amber-50 text-amber-700 border border-amber-100';
  }
};

const StatusIcon = ({ status, size = 14 }: { status: Status; size?: number }) => {
  switch (status) {
    case Status.COMPLETED: return <CheckCircle2 size={size} />;
    case Status.PENDING: return <CircleDashed size={size} />;
  }
};

const CalendarView: React.FC<CalendarViewProps> = ({
  currentDate,
  users,
  viewMode,
  onRouteClick,
  filterStatus = 'ALL',
  filterStartDate,
  filterEndDate,
  currentUser,
  onViewChange,
  onDateChange
}) => {
  const { t } = useTranslation();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]); // internal state
  const [isLoading, setIsLoading] = useState(false);
  const [dayViewLimit, setDayViewLimit] = useState(20); // Pagination for Day View
  const MAX_MONTH_ITEMS = 3; // Max items per day in Month View

  // Reset pagination when date changes
  useEffect(() => {
    setDayViewLimit(20);
  }, [currentDate, viewMode]);

  // Generate calendar days based on view mode
  const calendarDays = useMemo(() => {
    if (viewMode === ViewMode.MONTH) {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const start = startOfWeek(monthStart);
      const end = endOfWeek(monthEnd);
      return eachDayOfInterval({ start, end });
    } else if (viewMode === ViewMode.WEEK) {
      // Show rolling 7 days ending today (favors latest data over blank future)
      const end = startOfDay(currentDate);
      const start = subDays(end, 6);
      return eachDayOfInterval({ start, end });
    } else {
      // Day view - return single day explicitly
      return [startOfDay(currentDate)];
    }
  }, [currentDate, viewMode]);

  // Center on today when view changes or component mounts
  useEffect(() => {
    // Small delay to ensure rendering is complete
    const timer = setTimeout(() => {
      const todayEl = document.getElementById('calendar-today');
      if (todayEl) {
        todayEl.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest'
        });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [viewMode, currentDate]);

  // Fetch Routes when date or view mode changes
  useEffect(() => {
    const fetchRoutes = async () => {
      setIsLoading(true);
      try {
        let start = startOfMonth(currentDate);
        let end = endOfMonth(currentDate);

        if (viewMode === ViewMode.WEEK) {
          // Rolling 7 days window to match calendarDays
          end = startOfDay(currentDate);
          start = subDays(end, 6);
        } else if (viewMode === ViewMode.DAY) {
          start = startOfDay(currentDate);
          // Get full day
          const d = new Date(currentDate);
          d.setHours(23, 59, 59, 999);
          end = d;
        }

        let fetchedRoutes: Route[] = [];

        if (viewMode === ViewMode.MONTH) {
          // Optimize Month View: Use Lite version
          fetchedRoutes = await getRoutesLiteByDateRange(start, end);
        } else {
          // Week/Day: Fetch full details
          fetchedRoutes = await getRoutesByDateRange(start, end);
        }

        // Extract and fetch unique customers
        const customerIds = new Set<string>();
        fetchedRoutes.forEach(r => {
          if (r.destinations) {
            r.destinations.forEach(d => {
              if (d.customerId) customerIds.add(d.customerId);
            });
          }
        });

        if (customerIds.size > 0) {
          const ids = Array.from(customerIds);
          const fetchedCustomers = await CustomerService.getByIds(ids);
          setCustomers(fetchedCustomers);
        } else {
          setCustomers([]);
        }

        // Update routes AFTER customers are loaded to ensure formatting is available immediately
        setRoutes(fetchedRoutes);
      } catch (error) {
        console.error("Failed to load routes", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRoutes();
  }, [currentDate, viewMode]);

  const handleRefresh = () => {
    // Re-trigger the same logic
    const refreshData = async () => {
      setIsLoading(true);
      try {
        let start = startOfMonth(currentDate);
        let end = endOfMonth(currentDate);

        if (viewMode === ViewMode.WEEK) {
          end = startOfDay(currentDate);
          start = subDays(end, 6);
        } else if (viewMode === ViewMode.DAY) {
          start = startOfDay(currentDate);
          const d = new Date(currentDate);
          d.setHours(23, 59, 59, 999);
          end = d;
        }

        const fetchedRoutes = viewMode === ViewMode.MONTH
          ? await getRoutesLiteByDateRange(start, end)
          : await getRoutesByDateRange(start, end);

        const customerIds = new Set<string>();
        fetchedRoutes.forEach(r => {
          r.destinations?.forEach(d => {
            if (d.customerId) customerIds.add(d.customerId);
          });
        });

        if (customerIds.size > 0) {
          const fetchedCustomers = await CustomerService.getByIds(Array.from(customerIds));
          setCustomers(fetchedCustomers);
        }
        setRoutes(fetchedRoutes);
      } catch (error) {
        console.error("Manual refresh failed", error);
      } finally {
        setIsLoading(false);
      }
    };
    refreshData();
  };

  // Apply filters to routes
  const filteredRoutes = useMemo(() => {
    let result = routes;

    // 1. Role-based filter (Employee sees only their own routes)
    if (currentUser?.role === 'EMPLOYEE') {
      result = result.filter(r => r.assignedTo === currentUser.id);
    }

    // 2. Status filter
    if (filterStatus !== 'ALL') {
      result = result.filter(r => r.status === filterStatus);
    }

    // 3. Date Range filter (Optional: Refine visibility within the fetched view)
    // Note: routes are already fetched for the current view (Month/Week).
    // This filter allows user to "drill down" to a specific sub-range.
    if (filterStartDate) {
      const start = startOfDay(filterStartDate);
      result = result.filter(r => r.dueDate >= start); // Firestore Date or JS Date?
      // RouteService converts to JS Date, so safe comparison
    }
    if (filterEndDate) {
      const end = startOfDay(filterEndDate);
      // to include the end date fully, we might want endOfDay or just check date part
      // Simple compare:
      result = result.filter(r => r.dueDate <= end || isSameDay(r.dueDate, end));
    }

    return result;
  }, [routes, currentUser, filterStatus, filterStartDate, filterEndDate]);

  // Get routes for a specific day using FILTERED routes
  const getRoutesForDay = (date: Date) => {
    return filteredRoutes
      .filter(route => isSameDay(route.dueDate, date))
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      });
  };

  // Get primary customer for display (first one in route)
  const getPrimaryCustomer = (route: Route) => {
    if (!route.destinations || route.destinations.length === 0) return null;
    const firstDest = route.destinations[0];
    return customers.find(c => c.id === firstDest.customerId);
  };

  const getAssignee = (assigneeId: string) => {
    return users.find(u => u.id === assigneeId);
  };

  // --- Renderers ---

  // --- Color Map for Tailwind Safelist ---
  const TAILWIND_COLORS: Record<string, { bg500: string, borderT500: string, bg100: string, text700: string }> = {
    slate: { bg500: 'bg-slate-500', borderT500: 'border-t-slate-500', bg100: 'bg-slate-100', text700: 'text-slate-700' },
    red: { bg500: 'bg-red-500', borderT500: 'border-t-red-500', bg100: 'bg-red-100', text700: 'text-red-700' },
    orange: { bg500: 'bg-orange-500', borderT500: 'border-t-orange-500', bg100: 'bg-orange-100', text700: 'text-orange-700' },
    amber: { bg500: 'bg-amber-500', borderT500: 'border-t-amber-500', bg100: 'bg-amber-100', text700: 'text-amber-700' },
    yellow: { bg500: 'bg-yellow-500', borderT500: 'border-t-yellow-500', bg100: 'bg-yellow-100', text700: 'text-yellow-700' },
    lime: { bg500: 'bg-lime-500', borderT500: 'border-t-lime-500', bg100: 'bg-lime-100', text700: 'text-lime-700' },
    green: { bg500: 'bg-green-500', borderT500: 'border-t-green-500', bg100: 'bg-green-100', text700: 'text-green-700' },
    emerald: { bg500: 'bg-emerald-500', borderT500: 'border-t-emerald-500', bg100: 'bg-emerald-100', text700: 'text-emerald-700' },
    teal: { bg500: 'bg-teal-500', borderT500: 'border-t-teal-500', bg100: 'bg-teal-100', text700: 'text-teal-700' },
    cyan: { bg500: 'bg-cyan-500', borderT500: 'border-t-cyan-500', bg100: 'bg-cyan-100', text700: 'text-cyan-700' },
    sky: { bg500: 'bg-sky-500', borderT500: 'border-t-sky-500', bg100: 'bg-sky-100', text700: 'text-sky-700' },
    blue: { bg500: 'bg-blue-500', borderT500: 'border-t-blue-500', bg100: 'bg-blue-100', text700: 'text-blue-700' },
    indigo: { bg500: 'bg-indigo-500', borderT500: 'border-t-indigo-500', bg100: 'bg-indigo-100', text700: 'text-indigo-700' },
    violet: { bg500: 'bg-violet-500', borderT500: 'border-t-violet-500', bg100: 'bg-violet-100', text700: 'text-violet-700' },
    purple: { bg500: 'bg-purple-500', borderT500: 'border-t-purple-500', bg100: 'bg-purple-100', text700: 'text-purple-700' },
    fuchsia: { bg500: 'bg-fuchsia-500', borderT500: 'border-t-fuchsia-500', bg100: 'bg-fuchsia-100', text700: 'text-fuchsia-700' },
    pink: { bg500: 'bg-pink-500', borderT500: 'border-t-pink-500', bg100: 'bg-pink-100', text700: 'text-pink-700' },
    rose: { bg500: 'bg-rose-500', borderT500: 'border-t-rose-500', bg100: 'bg-rose-100', text700: 'text-rose-700' },
  };

  const getTailwindColor = (colorName?: string) => {
    if (!colorName || !TAILWIND_COLORS[colorName]) return TAILWIND_COLORS['indigo']; // Default
    return TAILWIND_COLORS[colorName];
  };

  const renderMonthView = () => (
    <div className="overflow-x-auto pb-2">
      <div className="flex justify-end mb-4 px-1">
        <RefreshButton
          onClick={handleRefresh}
          isLoading={isLoading}
          variant="outline"
          size="sm"
        />
      </div>
      <div className="min-w-[600px] grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="bg-gray-50 p-2 text-xs font-semibold text-gray-500 text-center uppercase tracking-wider">
            {day}
          </div>
        ))}
        {calendarDays.map((day, idx) => {
          const dayRoutes = getRoutesForDay(day);
          const isToday = isSameDay(day, new Date());
          const isCurrentMonth = isSameMonth(day, currentDate);

          return (
            <div
              key={day.toString()}
              id={isToday ? 'calendar-today' : undefined}
              className={`h-[120px] md:h-[140px] bg-white p-1 md:p-2 transition-colors hover:bg-gray-50 flex flex-col gap-1 overflow-hidden
                ${!isCurrentMonth ? 'bg-gray-50/50 text-gray-400' : ''}
              `}
            >
              <div className={`text-xs md:text-sm font-medium w-6 h-6 md:w-7 md:h-7 flex items-center justify-center rounded-full mb-1
                ${isToday ? 'bg-indigo-600 text-white' : 'text-gray-700'}
              `}>
                {format(day, 'd')}
              </div>

              <div className="flex-1 flex flex-col gap-1 overflow-y-auto no-scrollbar min-h-0">
                {dayRoutes.slice(0, MAX_MONTH_ITEMS).map(route => {
                  const primaryCustomer = getPrimaryCustomer(route);
                  const catColor = primaryCustomer?.color;
                  const colors = getTailwindColor(catColor);
                  const assignee = getAssignee(route.assignedTo);

                  // Simplify display: "#ID Driver"
                  let displayTitle = route.title;
                  const routeMatch = route.title.match(/(?:Route|Rt) ?#(\d+(?:\.\d+)?)/);
                  if (routeMatch) {
                    const id = routeMatch[1];
                    let driverName = '';
                    if (assignee) {
                      const parts = assignee.name.split(' ');
                      if (parts.length > 1) {
                        driverName = `${parts[0].charAt(0)}.${parts[parts.length - 1]}`;
                      } else {
                        driverName = assignee.name;
                      }
                    }
                    displayTitle = `#${id} ${driverName}`;
                  }

                  return (
                    <button
                      key={route.id}
                      onClick={() => onRouteClick(route)}
                      className={`text-[10px] md:text-xs px-1.5 py-1 rounded border flex items-center gap-1.5 text-left truncate w-full ${getStatusColor(route.status)} relative overflow-hidden`}
                    >
                      {catColor && (
                        <div className={`absolute start-0 top-0 bottom-0 w-1 ${colors.bg500}`} />
                      )}
                      <span className={`shrink-0 ${catColor ? 'ps-1' : ''}`}><StatusIcon status={route.status} size={10} /></span>
                      <span className="truncate flex-1">{displayTitle}</span>
                      {/* Photo Indicator */}
                      {route.destinations?.some(d => d.photos && d.photos.length > 0) && (
                        <Image size={10} className="text-gray-400 shrink-0" strokeWidth={2.5} />
                      )}
                      {assignee && (
                        <div className="shrink-0 w-4 h-4 rounded-full bg-indigo-200 text-indigo-800 flex items-center justify-center text-[8px] font-bold border border-white" title={assignee.name}>
                          {getInitials(assignee.name)}
                        </div>
                      )}
                    </button>
                  );
                })}
                {dayRoutes.length > MAX_MONTH_ITEMS && (
                  <button
                    className="text-[10px] text-indigo-600 font-medium hover:underline text-left px-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      // Switch to Day View on this day
                      if (onDateChange) onDateChange(day);
                      if (onViewChange) onViewChange(ViewMode.DAY);
                    }}
                  >
                    +{dayRoutes.length - MAX_MONTH_ITEMS} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* --- Responsiveness: Stacked on Mobile, Kanban Grid on Desktop --- */
  const renderWeekView = () => (
    <div className="h-[calc(100vh-140px)] flex flex-col lg:flex-row gap-4 overflow-hidden">
      {/* Scrollable Container for Mobile (stack) */}
      <div className="lg:hidden flex-1 overflow-y-auto space-y-4 pb-20">
        <div className="flex justify-end px-1 mb-2">
          <RefreshButton
            onClick={handleRefresh}
            isLoading={isLoading}
            variant="outline"
            size="sm"
          />
        </div>
        {calendarDays.map((day) => {
          const dayRoutes = getRoutesForDay(day);
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={day.toString()}
              id={isToday ? 'calendar-today' : undefined}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden"
            >
              {/* Mobile Header per day */}
              <div className={`p-3 flex items-center justify-between border-b border-gray-100 ${isToday ? 'bg-indigo-50' : 'bg-gray-50'}`}>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-gray-900">{format(day, 'EEEE, d MMM')}</span>
                  {isToday && <span className="bg-indigo-600 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">TODAY</span>}
                </div>
                <span className="text-xs text-gray-500 font-medium">{dayRoutes.length} routes</span>
              </div>

              {/* Mobile List Content */}
              <div className="p-2 space-y-2">
                {dayRoutes.length === 0 && (
                  <div className="text-center py-4 text-gray-400 text-xs italic">
                    No routes
                  </div>
                )}
                {/* Only show first 5 on mobile stack by default to save memory, or all? Let's show all for now but compact */}
                {dayRoutes.map(route => {
                  const primaryCustomer = getPrimaryCustomer(route);
                  const catColor = primaryCustomer?.color;
                  const colors = getTailwindColor(catColor);

                  return (
                    <div
                      key={route.id}
                      onClick={() => onRouteClick(route)}
                      className="bg-white p-2 rounded border border-gray-100 shadow-sm flex items-center gap-3 relative overflow-hidden"
                    >
                      {catColor && <div className={`absolute start-0 top-0 bottom-0 w-1 ${colors.bg500}`} />}
                      <div className="shrink-0"><StatusIcon status={route.status} size={14} /></div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate text-gray-900">{route.title}</div>
                        <div className="text-xs text-gray-500 flex items-center gap-2">
                          {primaryCustomer && <span className="truncate">{primaryCustomer.name}</span>}
                          {users.find(u => u.id === route.createdBy)?.name && (
                            <span className="text-[10px] bg-gray-100 px-1 rounded truncate max-w-[80px]">
                              {users.find(u => u.id === route.createdBy)?.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Kanban Grid for Desktop */}
      <div className="hidden lg:grid lg:grid-cols-7 gap-3 h-full min-w-0 flex-1">
        {calendarDays.map((day) => {
          const dayRoutes = getRoutesForDay(day);
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={day.toString()}
              id={isToday ? 'calendar-today' : undefined}
              className="flex flex-col h-full bg-gray-50/50 rounded-xl border border-gray-200 overflow-hidden"
            >
              {/* Sticky Header */}
              <div className={`p-2 text-center border-b ${isToday ? 'bg-brand text-white' : 'bg-white text-gray-700'} shrink-0`}>
                <div className="text-[10px] opacity-80 uppercase tracking-wider">{format(day, 'EEE')}</div>
                <div className="text-lg font-bold leading-none mt-0.5">{format(day, 'd')}</div>
              </div>

              {/* Scrollable Column Body */}
              <div className="flex-1 overflow-y-auto p-1.5 space-y-1.5 scrollbar-thin scrollbar-thumb-gray-300">
                {dayRoutes.length === 0 && (
                  <div className="h-20 flex items-center justify-center text-gray-300 text-[10px] italic">No routes</div>
                )}

                {dayRoutes.map(route => {
                  const primaryCustomer = getPrimaryCustomer(route);
                  const catColor = primaryCustomer?.color;
                  const colors = getTailwindColor(catColor);
                  const assignee = getAssignee(route.assignedTo);

                  // Simplify display: "#ID"
                  let displayTitle = route.title;
                  const routeMatch = route.title.match(/(?:Route|Rt) ?#(\d+)/);
                  if (routeMatch) displayTitle = `#${routeMatch[1]}`;

                  return (
                    <div
                      key={route.id}
                      onClick={() => onRouteClick(route)}
                      className="bg-white p-2 rounded-lg border border-gray-100 shadow-sm cursor-pointer hover:shadow-md hover:border-indigo-200 transition-all group relative overflow-hidden"
                    >
                      {catColor && (
                        <div className={`absolute top-0 end-0 w-2 h-2 rounded-bl bg-${catColor}-500`} />
                      )}
                      {catColor && (
                        <div className={`absolute start-0 top-0 bottom-0 w-0.5 ${colors.bg500}`} />
                      )}

                      <div className="flex items-center gap-1.5 mb-1">
                        <StatusIcon status={route.status} size={10} />
                        <span className="text-xs font-semibold text-gray-800 truncate flex-1">{displayTitle}</span>
                      </div>

                      <div className="text-[10px] text-gray-500 truncate space-y-0.5">
                        {primaryCustomer && (
                          <div className="flex items-center gap-1 text-gray-600 font-medium">
                            <span className="truncate">{primaryCustomer.name}</span>
                            {route.destinations.length > 1 && <span className="text-gray-400">+{route.destinations.length - 1}</span>}
                          </div>
                        )}
                        {/* Driver / Creator */}
                        <div className="flex items-center justify-between mt-1 text-[9px] text-gray-400">
                          <span>{assignee ? assignee.name.split(' ')[0] : 'Unassigned'}</span>
                          {route.destinations?.some(d => d.photos?.length) && <Image size={8} />}
                        </div>
                      </div>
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
    const dayRoutes = getRoutesForDay(day);

    return (
      <div className="max-w-7xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-indigo-50 p-4 md:p-6 border-b border-indigo-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-indigo-900">{format(day, 'EEEE')}</h2>
            <p className="text-sm md:text-base text-indigo-600">{format(day, 'MMMM d, yyyy')}</p>
          </div>
          <div className="flex items-center gap-3">
            <RefreshButton
              onClick={handleRefresh}
              isLoading={isLoading}
              variant="outline"
            />
            <div className="text-right">
              <div className="text-xl md:text-3xl font-bold text-indigo-900">{dayRoutes.length}</div>
              <div className="text-[10px] md:text-xs font-medium text-indigo-600 uppercase tracking-wide">Routes</div>
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-100 bg-white min-h-[400px]">
          {dayRoutes.length === 0 ? (
            <div className="p-12 text-center text-gray-400 flex flex-col items-center justify-center h-full pt-24">
              <Clock className="mb-3 opacity-20" size={48} />
              <p>No routes scheduled for this day.</p>
            </div>
          ) : (
            dayRoutes.slice(0, dayViewLimit).map(route => {
              const primaryCustomer = getPrimaryCustomer(route);
              const catColor = primaryCustomer?.color;
              const colors = getTailwindColor(catColor);
              const assignee = getAssignee(route.assignedTo);

              return (
                <div
                  key={route.id}
                  onClick={() => onRouteClick(route)}
                  className="p-3 hover:bg-gray-50 transition-colors cursor-pointer flex items-center gap-4 group relative overflow-hidden"
                >
                  {catColor && (
                    <div className={`absolute start-0 top-0 bottom-0 w-1 ${colors.bg500}`} />
                  )}
                  <div className={`shrink-0 p-1.5 rounded-full bg-gray-100 text-gray-500`}>
                    <StatusIcon status={route.status} size={16} />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex items-center gap-2">
                      {/* Title */}
                      <h3 className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 transition-colors truncate flex items-center gap-1">
                        <span className="truncate">{route.title}</span>
                        {route.destinations?.some(d => d.photos && d.photos.length > 0) && (
                          <Image size={14} className="text-gray-400 shrink-0" />
                        )}
                      </h3>

                      {/* Mobile/Tablet Inline Customer */}
                      {primaryCustomer && (
                        <span className={`lg:hidden text-[10px] font-medium px-2 py-1 rounded-lg bg-gray-50 border border-gray-100 ${colors.text700} text-left whitespace-nowrap overflow-hidden text-ellipsis max-w-[150px]`}>
                          {primaryCustomer.name}
                          {route.destinations.length > 1 && ` +${route.destinations.length - 1}`}
                        </span>
                      )}
                    </div>

                    {/* Desktop Description */}
                    {route.description && (
                      <p className="hidden lg:block text-xs text-gray-500 mt-0.5 truncate pr-4">
                        {route.description}
                      </p>
                    )}
                  </div>

                  {/* Desktop Dedicated Customer Column */}
                  {primaryCustomer && (
                    <div className="hidden lg:flex w-48 shrink-0 items-center">
                      <span className={`text-[10px] font-medium px-2 py-1 rounded-lg bg-gray-50 border border-gray-100 ${colors.text700} text-left whitespace-nowrap overflow-hidden text-ellipsis w-full`}>
                        {primaryCustomer.name}
                        {route.destinations.length > 1 && ` +${route.destinations.length - 1}`}
                      </span>
                    </div>
                  )}
                  {!primaryCustomer && <div className="hidden lg:block w-48 shrink-0" />}

                  {/* Driver Column */}
                  <div className="hidden md:flex items-center gap-2 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100 shrink-0 md:w-60 lg:w-72 overflow-hidden">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-brand flex items-center justify-center text-[10px] font-bold shrink-0">
                      {assignee ? getInitials(assignee.name) : '?'}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-medium text-gray-700 truncate">
                        {assignee ? assignee.name : t('common.unassigned', 'Unassigned')}
                      </span>
                      <span className="text-[10px] text-gray-400 leading-none truncate">
                        {t('routes.driver', 'Driver')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          {!isLoading && dayRoutes.length > dayViewLimit && (
            <button
              onClick={() => setDayViewLimit(prev => prev + 20)}
              className="w-full py-4 text-sm font-medium text-brand hover:bg-gray-50 transition-colors border-t border-gray-100 flex items-center justify-center gap-2"
            >
              <span>{t('common.loadMore', 'Load More')} ({dayRoutes.length - dayViewLimit} {t('common.remaining', 'remaining')})</span>
              <CircleDashed size={14} className="animate-spin" /> {/* Just an icon reuse */}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade-in h-full relative" key={viewMode}>
      {isLoading && (
        <div className="absolute inset-0 bg-white/60 z-50 flex items-center justify-center backdrop-blur-[1px] transition-all duration-200">
          <div className="flex flex-col items-center gap-3">
            <LoadingSpinner size="lg" color="text-indigo-600" />
            <span className="text-sm font-medium text-indigo-600 animate-pulse">{t('common.loading', 'Loading scheduled routes...')}</span>
          </div>
        </div>
      )}
      {viewMode === ViewMode.MONTH && renderMonthView()}
      {viewMode === ViewMode.WEEK && renderWeekView()}
      {viewMode === ViewMode.DAY && renderDayView()}
    </div>
  );
};

export default CalendarView;
