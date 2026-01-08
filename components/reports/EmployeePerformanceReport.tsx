import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Route, User } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { User as UserIcon, CheckCircle, Clock, TrendingUp, Filter } from 'lucide-react';
import { getInitials } from '../../utils';

interface EmployeePerformanceReportProps {
    routes: Route[];
    users: User[];
    startDate: Date;
    endDate: Date;
}

const EmployeePerformanceReport: React.FC<EmployeePerformanceReportProps> = ({
    routes,
    users,
    startDate,
    endDate,
}) => {
    const { t } = useTranslation();
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('all');

    const stats = useMemo(() => {
        // Filter routes within date range
        const filteredRoutes = routes.filter(route => {
            const routeDate = new Date(route.dueDate);
            return routeDate >= startDate && routeDate <= endDate;
        });

        // Initialize stats for all employees
        const employeeStats: Record<string, {
            name: string;
            total: number;
            completed: number;
            pending: number;
        }> = {};

        users.forEach(user => {
            employeeStats[user.id] = {
                name: user.name || user.email,
                total: 0,
                completed: 0,
                pending: 0
            };
        });

        // Aggregate stats
        filteredRoutes.forEach(route => {
            if (route.assignedTo && employeeStats[route.assignedTo]) {
                employeeStats[route.assignedTo].total += 1;
                if (route.status === 'COMPLETED') {
                    employeeStats[route.assignedTo].completed += 1;
                } else {
                    employeeStats[route.assignedTo].pending += 1;
                }
            }
        });

        // Convert to array and sort by total deliveries descending
        let result = Object.entries(employeeStats)
            .map(([id, stat]) => ({ ...stat, id }))
            .filter(stat => stat.total > 0) // Only show employees with routes
            .sort((a, b) => b.total - a.total);

        // Filter by selected employee if not 'all'
        if (selectedEmployeeId !== 'all') {
            result = result.filter(stat => stat.id === selectedEmployeeId);
        }

        return result;
    }, [routes, users, startDate, endDate, selectedEmployeeId]);

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            const completionRate = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;

            return (
                <div className="bg-white p-4 border border-gray-100 shadow-lg rounded-xl">
                    <p className="font-bold text-gray-900 mb-2">{label}</p>
                    <div className="space-y-1 text-sm">
                        <p className="text-brand">
                            {t('reporting.totalDeliveries')}: <span className="font-semibold">{data.total}</span>
                        </p>
                        <p className="text-emerald-600">
                            {t('reporting.completedDeliveries')}: <span className="font-semibold">{data.completed}</span>
                        </p>
                        <p className="text-amber-500">
                            {t('reporting.pendingDeliveries')}: <span className="font-semibold">{data.pending}</span>
                        </p>
                        <p className="text-gray-500 pt-1 border-t border-gray-100 mt-1">
                            {t('reporting.completionRate')}: <span className="font-semibold">
                                {completionRate}%
                            </span>
                        </p>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Employee Filter */}
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 no-print transition-all hover:shadow-md">
                <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest shrink-0">
                    <Filter size={16} />
                    <span>{t('reporting.selectEmployee', 'EMPLOYEE')}:</span>
                </div>
                <div className="relative flex-1 max-w-xs">
                    <select
                        value={selectedEmployeeId}
                        onChange={(e) => setSelectedEmployeeId(e.target.value)}
                        className="w-full appearance-none px-4 py-2.5 rounded-xl border border-gray-200 focus:border-brand-hover focus:ring-2 focus:ring-brand/20 outline-none bg-white text-sm font-medium text-gray-700 cursor-pointer hover:border-brand/40 transition-all"
                    >
                        <option value="all">{t('reporting.allEmployees')}</option>
                        {users.map(user => (
                            <option key={user.id} value={user.id}>
                                {user.name || user.email}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4 mb-3">
                        <div className="p-3 bg-brand/5 text-brand border border-brand/10 rounded-2xl group-hover:scale-110 transition-transform">
                            <UserIcon size={24} />
                        </div>
                        <h3 className="font-bold text-gray-600 text-sm uppercase tracking-wider">{t('reporting.employees')}</h3>
                    </div>
                    <p className="text-2xl md:text-3xl font-bold text-gray-900 ml-1">{stats.length}</p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4 mb-3">
                        <div className="p-3 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-2xl group-hover:scale-110 transition-transform">
                            <CheckCircle size={24} />
                        </div>
                        <h3 className="font-bold text-gray-600 text-sm uppercase tracking-wider">{t('reporting.completedDeliveries')}</h3>
                    </div>
                    <p className="text-2xl md:text-3xl font-bold text-gray-900 ml-1">
                        {stats.reduce((acc, curr) => acc + curr.completed, 0)}
                    </p>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="flex items-center gap-4 mb-3">
                        <div className="p-3 bg-amber-50 text-amber-600 border border-amber-100 rounded-2xl group-hover:scale-110 transition-transform">
                            <Clock size={24} />
                        </div>
                        <h3 className="font-bold text-gray-600 text-sm uppercase tracking-wider">{t('reporting.pendingDeliveries')}</h3>
                    </div>
                    <p className="text-2xl md:text-3xl font-bold text-gray-900 ml-1">
                        {stats.reduce((acc, curr) => acc + curr.pending, 0)}
                    </p>
                </div>
            </div>

            {/* Chart */}
            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                    <TrendingUp size={20} className="text-gray-400" />
                    {t('reporting.employeePerformanceTitle')}
                </h3>

                <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={stats}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                        >
                            <defs>
                                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.6} />
                                </linearGradient>
                                <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.6} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="name"
                                tick={{ fill: '#64748b', fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748b', fontSize: 12 }}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                            <Legend wrapperStyle={{ paddingTop: '20px' }} />

                            <Bar
                                dataKey="completed"
                                name={t('reporting.completedDeliveries')}
                                stackId="a"
                                fill="url(#colorCompleted)"
                                radius={[0, 0, 4, 4]}
                                barSize={50}
                            />
                            <Bar
                                dataKey="pending"
                                name={t('reporting.pendingDeliveries')}
                                stackId="a"
                                fill="url(#colorPending)"
                                radius={[4, 4, 0, 0]}
                                barSize={50}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Detailed Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50/50">
                            <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                <th className="px-6 py-4 text-left">{t('reporting.employee')}</th>
                                <th className="px-6 py-4 text-center">{t('reporting.totalDeliveries')}</th>
                                <th className="px-6 py-4 text-center">{t('reporting.completedDeliveries')}</th>
                                <th className="px-6 py-4 text-center">{t('reporting.pendingDeliveries')}</th>
                                <th className="px-6 py-4 text-right">{t('reporting.completionRate')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {stats.map((stat) => (
                                <tr key={stat.name} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 font-medium text-gray-900 flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs shrink-0 border border-indigo-200 ring-2 ring-white shadow-sm">
                                            {getInitials(stat.name)}
                                        </div>
                                        {stat.name}
                                    </td>
                                    <td className="px-6 py-4 text-center">{stat.total}</td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                                            {stat.completed}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-100">
                                            {stat.pending}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-brand rounded-full"
                                                    style={{ width: `${(stat.completed / stat.total) * 100}% ` }}
                                                />
                                            </div>
                                            <span className="font-medium text-gray-700">
                                                {Math.round((stat.completed / stat.total) * 100)}%
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {stats.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                                        {t('filters.noRoutes')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default EmployeePerformanceReport;
