import React, { useMemo, useState } from 'react';
import { startOfDay, endOfDay, isBefore, isAfter, format, addDays } from 'date-fns';
import { TaskCategory, Todo } from '../types';
import { CheckCircle, XCircle, Archive } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS = ['#22c55e', '#ef4444', '#eab308']; // Green, Red, Yellow-500

type Props = {
  categories: TaskCategory[];
  todos: Todo[];
};

const Reporting: React.FC<Props> = ({ categories, todos }) => {
  const { t } = useTranslation();
  const [startDate, setStartDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState<string>(format(addDays(new Date(), 6), 'yyyy-MM-dd'));

  const start = startDate ? startOfDay(new Date(startDate)) : null;
  const end = endDate ? endOfDay(new Date(endDate)) : null;

  const { visited, notVisited, noAssignments } = useMemo(() => {
    // initialize counters
    const map = new Map<string, { assigned: number; completed: number }>();
    categories.forEach(c => map.set(c.id, { assigned: 0, completed: 0 }));

    // filter todos by date range
    const todosInRange = todos.filter(t => {
      if (start && isBefore(t.dueDate, start)) return false;
      if (end && isAfter(t.dueDate, end)) return false;
      return true;
    });

    todosInRange.forEach(t => {
      (t.destinations || []).forEach(d => {
        const entry = map.get(d.customerId);
        if (!entry) return; // unknown customer
        entry.assigned += 1;
        if (d.isCompleted) entry.completed += 1;
      });
    });

    const visited: TaskCategory[] = [];
    const notVisited: TaskCategory[] = [];
    const noAssignments: TaskCategory[] = [];

    categories.forEach(c => {
      const e = map.get(c.id) || { assigned: 0, completed: 0 };
      if (e.assigned === 0) noAssignments.push(c);
      else if (e.completed > 0) visited.push(c);
      else notVisited.push(c);
    });

    return { visited, notVisited, noAssignments };
  }, [categories, todos, startDate, endDate]);

  const downloadCSV = (filename: string, rows: TaskCategory[]) => {
    if (!rows || rows.length === 0) {
      alert('No rows to export');
      return;
    }

    const header = ['Name', 'Address', 'City', 'Region', 'ContactName', 'Phone1', 'Phone2', 'GeoLocation'];
    const csvRows = [header.join(',')];

    rows.forEach(c => {
      const vals = [c.name || '', c.address || '', c.city || '', c.region || '', c.contactName || '', c.phone1 || '', c.phone2 || '', c.geoLocation || ''];
      const escaped = vals.map(v => `"${String(v).replace(/"/g, '""')}"`);
      csvRows.push(escaped.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // --- Customer Visit History Logic ---
  const customerHistory = useMemo(() => {
    const history = new Map<string, Date>();

    todos.forEach(todo => {
      if (!todo.destinations) return;
      todo.destinations.forEach(dest => {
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

    return categories.map(cat => ({
      ...cat,
      lastVisit: history.get(cat.id) || null
    }));
  }, [categories, todos]);

  const [sortBy, setSortBy] = useState<'name' | 'date'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [groupBy, setGroupBy] = useState<'none' | 'region' | 'city'>('none');

  const processedHistory = useMemo(() => {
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
    <div className="max-w-5xl mx-auto w-full">
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold mb-3">{t('reporting.title')}</h2>
        <div className="flex flex-wrap gap-2 items-center mb-4">
          <label className="text-sm text-gray-600">{t('reporting.start')}</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2 py-1 rounded-lg border border-gray-200" />
          <label className="text-sm text-gray-600">{t('reporting.end')}</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2 py-1 rounded-lg border border-gray-200" />
          <button onClick={() => { setStartDate(''); setEndDate(''); }} className="ms-2 text-sm px-3 py-1 rounded-lg border border-gray-200 bg-gray-50">{t('reporting.clear')}</button>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="p-3 bg-green-50 rounded-lg border border-green-100">
            <div className="text-sm text-green-600">{t('reporting.visited')}</div>
            <div className="text-2xl font-bold mt-2 text-green-700">{visited.length}</div>
          </div>

          <div className="p-3 bg-red-50 rounded-lg border border-red-100">
            <div className="text-sm text-red-600">{t('reporting.notVisited')}</div>
            <div className="text-2xl font-bold mt-2 text-red-700">{notVisited.length}</div>
          </div>

          <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-100">
            <div className="text-sm text-yellow-600">{t('reporting.noAssignments')}</div>
            <div className="text-2xl font-bold mt-2 text-yellow-700">{noAssignments.length}</div>
          </div>
        </div>

        {/* Chart Section */}
        <div className="mt-8 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4">{t('reporting.chartTitle')}</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: t('reporting.visited'), value: visited.length },
                    { name: t('reporting.notVisited'), value: notVisited.length },
                    { name: t('reporting.noAssignments'), value: noAssignments.length },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {
                    [visited.length, notVisited.length, noAssignments.length].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))
                  }
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mt-8 space-y-8">
          {/* Visited Section */}
          <section className="bg-white rounded-xl border border-green-200 shadow-sm overflow-hidden">
            <div className="bg-green-50/50 px-6 py-4 border-b border-green-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg text-green-600">
                  <CheckCircle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{t('reporting.visitedTitle')}</h3>
                  <p className="text-sm text-gray-500">{t('reporting.visitedSubtitle')}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-bold">
                  {visited.length}
                </span>
                <button
                  onClick={() => downloadCSV('visited-customers.csv', visited)}
                  className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 font-medium transition-colors"
                >
                  {t('reporting.exportCSV')}
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="divide-y divide-gray-100">
                {visited.map(c => (
                  <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors">
                    <div>
                      <div className="font-medium text-gray-900">{c.name}</div>
                      <div className="text-sm text-gray-500 flex items-center gap-2">
                        <span>{c.address}</span>
                        <span className="text-gray-300">•</span>
                        <span>{c.city}</span>
                      </div>
                    </div>
                    <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded">
                      {c.region}
                    </div>
                  </div>
                ))}
                {visited.length === 0 && (
                  <div className="text-center py-8 text-gray-500 bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
                    {t('reporting.noVisited')}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Not Visited Section */}
          <section className="bg-white rounded-xl border border-red-200 shadow-sm overflow-hidden">
            <div className="bg-red-50/50 px-6 py-4 border-b border-red-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg text-red-600">
                  <XCircle size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{t('reporting.notVisitedTitle')}</h3>
                  <p className="text-sm text-gray-500">{t('reporting.notVisitedSubtitle')}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-bold">
                  {notVisited.length}
                </span>
                <button
                  onClick={() => downloadCSV('not-visited-customers.csv', notVisited)}
                  className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 font-medium transition-colors"
                >
                  {t('reporting.exportCSV')}
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="divide-y divide-gray-100">
                {notVisited.map(c => (
                  <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors">
                    <div>
                      <div className="font-medium text-gray-900">{c.name}</div>
                      <div className="text-sm text-gray-500 flex items-center gap-2">
                        <span>{c.address}</span>
                        <span className="text-gray-300">•</span>
                        <span>{c.city}</span>
                      </div>
                    </div>
                    <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded">
                      {c.region}
                    </div>
                  </div>
                ))}
                {notVisited.length === 0 && (
                  <div className="text-center py-8 text-gray-500 bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
                    {t('reporting.noNotVisited')}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* No Assignments Section */}
          <section className="bg-white rounded-xl border border-yellow-200 shadow-sm overflow-hidden">
            <div className="bg-yellow-50/50 px-6 py-4 border-b border-yellow-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-100 rounded-lg text-yellow-600">
                  <Archive size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{t('reporting.noAssignmentsTitle')}</h3>
                  <p className="text-sm text-gray-500">{t('reporting.noAssignmentsSubtitle')}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-bold">
                  {noAssignments.length}
                </span>
                <button
                  onClick={() => downloadCSV('no-assignments-customers.csv', noAssignments)}
                  className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 font-medium transition-colors"
                >
                  {t('reporting.exportCSV')}
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="divide-y divide-gray-100">
                {noAssignments.map(c => (
                  <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors">
                    <div>
                      <div className="font-medium text-gray-900">{c.name}</div>
                      <div className="text-sm text-gray-500 flex items-center gap-2">
                        <span>{c.address}</span>
                        <span className="text-gray-300">•</span>
                        <span>{c.city}</span>
                      </div>
                    </div>
                    <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded">
                      {c.region}
                    </div>
                  </div>
                ))}
                {noAssignments.length === 0 && (
                  <div className="text-center py-8 text-gray-500 bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
                    {t('reporting.allAssigned')}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Customer Visit History Section */}
        <div className="mt-8 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <h3 className="text-lg font-bold text-gray-900">{t('reporting.visitHistoryTitle')}</h3>

            <div className="flex flex-wrap gap-3">
              {/* Sort Controls */}
              <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-lg border border-gray-200">
                <span className="text-xs text-gray-500 px-2">{t('reporting.sortBy')}</span>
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
              <div className="flex items-center gap-2 bg-gray-50 p-1 rounded-lg border border-gray-200">
                <span className="text-xs text-gray-500 px-2">{t('reporting.groupBy')}</span>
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
            {Object.entries(processedHistory).map(([group, items]) => (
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
                            {format(item.lastVisit, 'MMM d, yyyy')}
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
                            {format(item.lastVisit, 'HH:mm')}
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
      </div>
    </div>
  );
};

export default Reporting;
