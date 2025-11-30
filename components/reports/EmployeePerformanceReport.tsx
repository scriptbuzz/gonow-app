import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Todo, User } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { User as UserIcon, CheckCircle, Clock, TrendingUp, Filter } from 'lucide-react';

interface EmployeePerformanceReportProps {
    todos: Todo[];
    users: User[];
    startDate: Date;
    endDate: Date;
}

const EmployeePerformanceReport: React.FC<EmployeePerformanceReportProps> = ({
    todos,
    users,
    startDate,
    endDate,
}) => {
    const { t } = useTranslation();
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('all');

    const stats = useMemo(() => {
        // Filter tasks within date range
        const filteredTodos = todos.filter(todo => {
            const todoDate = new Date(todo.dueDate);
            return todoDate >= startDate && todoDate <= endDate;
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
        filteredTodos.forEach(todo => {
            if (todo.assigneeId && employeeStats[todo.assigneeId]) {
                employeeStats[todo.assigneeId].total += 1;
                if (todo.status === 'COMPLETED') {
                    employeeStats[todo.assigneeId].completed += 1;
                } else {
                    employeeStats[todo.assigneeId].pending += 1;
                }
            }
        });

        // Convert to array and sort by total deliveries descending
        let result = Object.entries(employeeStats)
            .map(([id, stat]) => ({ ...stat, id }))
            .filter(stat => stat.total > 0) // Only show employees with tasks
            .sort((a, b) => b.total - a.total);

        // Filter by selected employee if not 'all'
        if (selectedEmployeeId !== 'all') {
            result = result.filter(stat => stat.id === selectedEmployeeId);
        }

        return result;
    }, [todos, users, startDate, endDate, selectedEmployeeId]);

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white p-4 border border-gray-100 shadow-lg rounded-xl">
                    <p className="font-bold text-gray-900 mb-2">{label}</p>
                    <div className="space-y-1 text-sm">
                        <p className="text-indigo-600">
                            {t('reporting.totalDeliveries')}: <span className="font-semibold">{payload[0]?.payload.total}</span>
                        </p>
                        <p className="text-emerald-600">
                            {t('reporting.completedDeliveries')}: <span className="font-semibold">{payload[0]?.value}</span>
                        </p>
                        <p className="text-amber-500">
                            {t('reporting.pendingDeliveries')}: <span className="font-semibold">{payload[1]?.value}</span>
                        </p>
                        <p className="text-gray-500 pt-1 border-t border-gray-100 mt-1">
                            {t('reporting.completionRate')}: <span className="font-semibold">
                                {Math.round((payload[0]?.value / payload[0]?.payload.total) * 100)}%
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
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3">
                <div className="flex items-center gap-2 text-gray-700 font-medium shrink-0">
                    <Filter size={20} className="text-gray-400" />
                    <span>{t('reporting.selectEmployee')}:</span>
                </div>
                <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    className="flex-1 max-w-xs px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
                >
                    <option value="all">{t('reporting.allEmployees')}</option>
                    {users.map(user => (
                        <option key={user.id} value={user.id}>
                            {user.name || user.email}
                        </option>
                    ))}
                </select>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <UserIcon size={20} />
                        </div>
                        <h3 className="font-medium text-gray-700">{t('reporting.employee')}s</h3>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">{stats.length}</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                            <CheckCircle size={20} />
                        </div>
                        <h3 className="font-medium text-gray-700">{t('reporting.completedDeliveries')}</h3>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                        {stats.reduce((acc, curr) => acc + curr.completed, 0)}
                    </p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                            <Clock size={20} />
                        </div>
                        <h3 className="font-medium text-gray-700">{t('reporting.pendingDeliveries')}</h3>
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                        {stats.reduce((acc, curr) => acc + curr.pending, 0)}
                    </p>
                </div>
            </div>

            {/* Chart */}
            <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                    <TrendingUp size={20} className="text-gray-400" />
                    {t('reporting.employeePerformanceTitle')}
                </h3>

                <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={stats}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                            layout="vertical"
                        >
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" />
                            <YAxis dataKey="name" type="category" width={100} />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend />
                            <Bar dataKey="completed" name={t('reporting.completedDeliveries')} stackId="a" fill="#10b981" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="pending" name={t('reporting.pendingDeliveries')} stackId="a" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Detailed Table */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-500 font-medium">
                            <tr>
                                <th className="px-6 py-4">{t('reporting.employee')}</th>
                                <th className="px-6 py-4 text-center">{t('reporting.totalDeliveries')}</th>
                                <th className="px-6 py-4 text-center">{t('reporting.completedDeliveries')}</th>
                                <th className="px-6 py-4 text-center">{t('reporting.pendingDeliveries')}</th>
                                <th className="px-6 py-4 text-right">{t('reporting.completionRate')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {stats.map((stat) => (
                                <tr key={stat.name} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 font-medium text-gray-900">{stat.name}</td>
                                    <td className="px-6 py-4 text-center">{stat.total}</td>
                                    <td className="px-6 py-4 text-center text-emerald-600 font-medium">{stat.completed}</td>
                                    <td className="px-6 py-4 text-center text-amber-600 font-medium">{stat.pending}</td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-indigo-500 rounded-full"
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
                                        {t('filters.noTasks')}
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
