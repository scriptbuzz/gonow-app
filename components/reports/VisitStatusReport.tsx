import React, { useMemo } from 'react';
import { isBefore, isAfter } from 'date-fns';
import { Customer, Route } from '../../types';
import { CheckCircle, XCircle, Archive } from 'lucide-react';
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
      <div className="grid md:grid-cols-3 gap-4">
        <div className="p-4 bg-green-50 rounded-xl border border-green-100 shadow-sm">
          <div className="text-sm font-medium text-green-800">{t('reporting.visited')}</div>
          <div className="text-3xl font-bold mt-2 text-green-700">{visited.length}</div>
        </div>

        <div className="p-4 bg-red-50 rounded-xl border border-red-100 shadow-sm">
          <div className="text-sm font-medium text-red-800">{t('reporting.notVisited')}</div>
          <div className="text-3xl font-bold mt-2 text-red-700">{notVisited.length}</div>
        </div>

        <div className="p-4 bg-yellow-50 rounded-xl border border-yellow-100 shadow-sm">
          <div className="text-sm font-medium text-yellow-800">{t('reporting.noAssignments')}</div>
          <div className="text-3xl font-bold mt-2 text-yellow-700">{noAssignments.length}</div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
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

      <div className="space-y-8">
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
            </div>
          </div>

          <div className="p-6">
            <div className="divide-y divide-gray-100">
              {visited.map(c => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-gray-900 truncate">{c.name}</div>
                    <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate max-w-[200px]">{c.address}</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="truncate">{c.city}</span>
                    </div>
                  </div>
                  <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded shrink-0">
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
            </div>
          </div>

          <div className="p-6">
            <div className="divide-y divide-gray-100">
              {notVisited.map(c => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-gray-900 truncate">{c.name}</div>
                    <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate max-w-[200px]">{c.address}</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="truncate">{c.city}</span>
                    </div>
                  </div>
                  <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded shrink-0">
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
            </div>
          </div>

          <div className="p-6">
            <div className="divide-y divide-gray-100">
              {noAssignments.map(c => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 flex justify-between items-center hover:bg-gray-50/50 -mx-2 px-2 rounded-lg transition-colors gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-gray-900 truncate">{c.name}</div>
                    <div className="text-sm text-gray-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate max-w-[200px]">{c.address}</span>
                      <span className="text-gray-300 hidden sm:inline">•</span>
                      <span className="truncate">{c.city}</span>
                    </div>
                  </div>
                  <div className="text-xs font-medium px-2 py-1 bg-gray-100 text-gray-600 rounded shrink-0">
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
