import React, { useMemo } from 'react';
import { isBefore, isAfter } from 'date-fns';
import { Customer, Route } from '../../types';
import { CheckCircle, XCircle, Archive } from 'lucide-react';
import { getInitials } from '../../utils';
import { useTranslation } from 'react-i18next';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const COLORS = ['#22c55e', '#ef4444', '#eab308']; // Green, Red, Yellow-500

type Props = {
  customers: Customer[];
  routes: Route[];
  startDate: Date;
  endDate: Date;
};

const VisitStatusReport: React.FC<Props> = ({ customers, routes, startDate, endDate }) => {
  const { t } = useTranslation();

  const { visited, notVisited, noAssignments } = useMemo(() => {
    // initialize counters
    const map = new Map<string, { assigned: number; completed: number }>();
    customers.forEach(c => map.set(c.id, { assigned: 0, completed: 0 }));

    // filter routes by date range
    const routesInRange = routes.filter(r => {
      if (startDate && isBefore(r.dueDate, startDate)) return false;
      if (endDate && isAfter(r.dueDate, endDate)) return false;
      return true;
    });

    routesInRange.forEach(r => {
      (r.destinations || []).forEach(d => {
        const entry = map.get(d.customerId);
        if (!entry) return; // unknown customer
        entry.assigned += 1;
        if (d.isCompleted) entry.completed += 1;
      });
    });

    const visited: Customer[] = [];
    const notVisited: Customer[] = [];
    const noAssignments: Customer[] = [];

    customers.forEach(c => {
      const e = map.get(c.id) || { assigned: 0, completed: 0 };
      if (e.assigned === 0) noAssignments.push(c);
      else if (e.completed > 0) visited.push(c);
      else notVisited.push(c);
    });

    return { visited, notVisited, noAssignments };
  }, [customers, routes, startDate, endDate]);

  return (
    <div className="space-y-8">
      <div className="hidden"></div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900 mb-4">{t('reporting.chartTitle')}</h3>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ bottom: 10 }}>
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
              <Legend verticalAlign="bottom" height={80} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-8">
        {/* Visited Section */}
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-white px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                <CheckCircle size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{t('reporting.visitedTitle')}</h3>
                <p className="text-xs text-gray-500">{t('reporting.visitedSubtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end md:self-auto">
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-100">
                {visited.length}
              </span>
            </div>
          </div>

          <div className="p-6">
            <div className="divide-y divide-gray-100">
              {visited.map(c => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-emerald-50/30 -mx-2 px-4 rounded-xl transition-all duration-300 gap-3 group border border-transparent hover:border-emerald-100 hover:shadow-sm hover:-translate-y-0.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs shrink-0 border border-emerald-200 ring-2 ring-white shadow-sm group-hover:scale-105 transition-transform">
                    {getInitials(c.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 truncate group-hover:text-emerald-700 transition-colors">{c.name}</div>
                    <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate max-w-[200px]">{c.address}</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="truncate">{c.city}</span>
                    </div>
                  </div>
                  <div className="text-[10px] font-bold px-2.5 py-1 bg-white border border-gray-100 text-gray-500 rounded-full shrink-0 shadow-sm">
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
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-white px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                <XCircle size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{t('reporting.notVisitedTitle')}</h3>
                <p className="text-xs text-gray-500">{t('reporting.notVisitedSubtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end md:self-auto">
              <span className="px-3 py-1 bg-rose-50 text-rose-700 rounded-full text-xs font-bold border border-rose-100">
                {notVisited.length}
              </span>
            </div>
          </div>

          <div className="p-6">
            <div className="divide-y divide-gray-100">
              {notVisited.map(c => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-rose-50/30 -mx-2 px-4 rounded-xl transition-all duration-300 gap-3 group border border-transparent hover:border-rose-100 hover:shadow-sm hover:-translate-y-0.5">
                  <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-700 font-bold text-xs shrink-0 border border-rose-200 ring-2 ring-white shadow-sm group-hover:scale-105 transition-transform">
                    {getInitials(c.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 truncate group-hover:text-rose-700 transition-colors">{c.name}</div>
                    <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate max-w-[200px]">{c.address}</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="truncate">{c.city}</span>
                    </div>
                  </div>
                  <div className="text-[10px] font-bold px-2.5 py-1 bg-white border border-gray-100 text-gray-500 rounded-full shrink-0 shadow-sm">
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
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-white px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
                <Archive size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{t('reporting.noAssignmentsTitle')}</h3>
                <p className="text-xs text-gray-500">{t('reporting.noAssignmentsSubtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-bold border border-amber-100">
                {noAssignments.length}
              </span>
            </div>
          </div>

          <div className="p-6">
            <div className="divide-y divide-gray-100">
              {noAssignments.map(c => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-amber-50/30 -mx-2 px-4 rounded-xl transition-all duration-300 gap-3 group border border-transparent hover:border-amber-100 hover:shadow-sm hover:-translate-y-0.5">
                  <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold text-xs shrink-0 border border-amber-200 ring-2 ring-white shadow-sm group-hover:scale-105 transition-transform">
                    {getInitials(c.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-gray-900 truncate group-hover:text-amber-700 transition-colors">{c.name}</div>
                    <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate max-w-[200px]">{c.address}</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="truncate">{c.city}</span>
                    </div>
                  </div>
                  <div className="text-[10px] font-bold px-2.5 py-1 bg-white border border-gray-100 text-gray-500 rounded-full shrink-0 shadow-sm">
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
    </div>
  );
};

export default VisitStatusReport;
