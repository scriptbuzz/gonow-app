import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TaskCategory, Todo, User } from '../types'; // Import User type
import { Calendar, FileText, BarChart2, Users } from 'lucide-react'; // Import Users icon
import VisitStatusReport from './reports/VisitStatusReport';
import CustomerHistoryReport from './reports/CustomerHistoryReport';
import EmployeePerformanceReport from './reports/EmployeePerformanceReport'; // Import new report
import { startOfMonth, endOfMonth } from 'date-fns';

interface ReportingProps {
  categories: TaskCategory[];
  todos: Todo[];
  users: User[]; // Add users prop
}

type ReportType = 'VISIT_STATUS' | 'CUSTOMER_HISTORY' | 'EMPLOYEE_PERFORMANCE'; // Add new report type

const Reporting: React.FC<ReportingProps> = ({ categories, todos, users }) => { // Destructure users
  const { t } = useTranslation();
  const [currentReport, setCurrentReport] = useState<ReportType>('VISIT_STATUS');
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  });

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto animate-fade-in pb-24">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
          <BarChart2 className="text-indigo-600" />
          {t('reporting.title')}
        </h1>
      </div>

      {/* Report Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <button
          onClick={() => setCurrentReport('VISIT_STATUS')}
          className={`p-4 rounded-xl border text-left transition-all ${currentReport === 'VISIT_STATUS'
              ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-100'
              : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-md'
            }`}
        >
          <div className={`p-2 rounded-lg w-fit mb-3 ${currentReport === 'VISIT_STATUS' ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'
            }`}>
            <BarChart2 size={24} />
          </div>
          <h3 className={`font-bold mb-1 ${currentReport === 'VISIT_STATUS' ? 'text-indigo-900' : 'text-gray-900'}`}>
            {t('reporting.visitStatusTitle')}
          </h3>
          <p className="text-sm text-gray-500">
            {t('reporting.visitStatusDesc')}
          </p>
        </button>

        <button
          onClick={() => setCurrentReport('CUSTOMER_HISTORY')}
          className={`p-4 rounded-xl border text-left transition-all ${currentReport === 'CUSTOMER_HISTORY'
              ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-100'
              : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-md'
            }`}
        >
          <div className={`p-2 rounded-lg w-fit mb-3 ${currentReport === 'CUSTOMER_HISTORY' ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'
            }`}>
            <FileText size={24} />
          </div>
          <h3 className={`font-bold mb-1 ${currentReport === 'CUSTOMER_HISTORY' ? 'text-indigo-900' : 'text-gray-900'}`}>
            {t('reporting.customerHistoryTitle')}
          </h3>
          <p className="text-sm text-gray-500">
            {t('reporting.customerHistoryDesc')}
          </p>
        </button>

        <button
          onClick={() => setCurrentReport('EMPLOYEE_PERFORMANCE')}
          className={`p-4 rounded-xl border text-left transition-all ${currentReport === 'EMPLOYEE_PERFORMANCE'
              ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-100'
              : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-md'
            }`}
        >
          <div className={`p-2 rounded-lg w-fit mb-3 ${currentReport === 'EMPLOYEE_PERFORMANCE' ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'
            }`}>
            <Users size={24} />
          </div>
          <h3 className={`font-bold mb-1 ${currentReport === 'EMPLOYEE_PERFORMANCE' ? 'text-indigo-900' : 'text-gray-900'}`}>
            {t('reporting.employeePerformanceTitle')}
          </h3>
          <p className="text-sm text-gray-500">
            {t('reporting.employeePerformanceDesc')}
          </p>
        </button>
      </div>

      {/* Date Range Picker (Common for all reports) */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm mb-6 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-gray-700 font-medium">
          <Calendar size={20} className="text-gray-400" />
          <span>{t('filters.dateRange')}:</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateRange.start.toISOString().split('T')[0]}
            onChange={(e) => setDateRange(prev => ({ ...prev, start: new Date(e.target.value) }))}
            className="px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
          />
          <span className="text-gray-400">→</span>
          <input
            type="date"
            value={dateRange.end.toISOString().split('T')[0]}
            onChange={(e) => setDateRange(prev => ({ ...prev, end: new Date(e.target.value) }))}
            className="px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none"
          />
        </div>
      </div>

      {/* Report Content */}
      <div className="min-h-[400px]">
        {currentReport === 'VISIT_STATUS' && (
          <VisitStatusReport
            categories={categories}
            todos={todos}
            startDate={dateRange.start}
            endDate={dateRange.end}
          />
        )}
        {currentReport === 'CUSTOMER_HISTORY' && (
          <CustomerHistoryReport
            categories={categories}
            todos={todos}
            startDate={dateRange.start}
            endDate={dateRange.end}
          />
        )}
        {currentReport === 'EMPLOYEE_PERFORMANCE' && (
          <EmployeePerformanceReport
            todos={todos}
            users={users}
            startDate={dateRange.start}
            endDate={dateRange.end}
          />
        )}
      </div>
    </div>
  );
};

export default Reporting;
