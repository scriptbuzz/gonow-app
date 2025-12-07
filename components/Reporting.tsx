import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { TaskCategory, Todo, User } from '../types'; // Import User type
import { Calendar, FileText, BarChart2, Users, Package } from 'lucide-react'; // Import Package icon
import VisitStatusReport from './reports/VisitStatusReport';
import CustomerHistoryReport from './reports/CustomerHistoryReport';
import EmployeePerformanceReport from './reports/EmployeePerformanceReport';
import CustomerDeliveryVolumeReport from './reports/CustomerDeliveryVolumeReport'; // Import new report
import { startOfMonth, endOfMonth } from 'date-fns';

interface ReportingProps {
  categories: TaskCategory[];
  todos: Todo[];
  users: User[]; // Add users prop
}

type ReportType = 'VISIT_STATUS' | 'CUSTOMER_HISTORY' | 'EMPLOYEE_PERFORMANCE' | 'CUSTOMER_DELIVERY_VOLUME';

const Reporting: React.FC<ReportingProps> = ({ categories, todos, users }) => { // Destructure users
  const { t, i18n } = useTranslation();
  const [currentReport, setCurrentReport] = useState<ReportType>('VISIT_STATUS');
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  });

  const reportContentRef = useRef<HTMLDivElement>(null);

  const handleReportChange = (report: ReportType) => {
    setCurrentReport(report);
    // On small screens, scroll to the report content
    if (window.innerWidth < 768) {
      setTimeout(() => {
        reportContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto animate-fade-in pb-24">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
          <BarChart2 className="text-indigo-600" />
          {t('reporting.title')}
        </h1>
      </div>

      {/* Report Navigation */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <button
          onClick={() => handleReportChange('VISIT_STATUS')}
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
          <p className="text-sm text-gray-500 line-clamp-2">
            {t('reporting.visitStatusDesc')}
          </p>
        </button>

        <button
          onClick={() => handleReportChange('CUSTOMER_HISTORY')}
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
          <p className="text-sm text-gray-500 line-clamp-2">
            {t('reporting.customerHistoryDesc')}
          </p>
        </button>

        <button
          onClick={() => handleReportChange('EMPLOYEE_PERFORMANCE')}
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
          <p className="text-sm text-gray-500 line-clamp-2">
            {t('reporting.employeePerformanceDesc')}
          </p>
        </button>

        <button
          onClick={() => handleReportChange('CUSTOMER_DELIVERY_VOLUME')}
          className={`p-4 rounded-xl border text-left transition-all ${currentReport === 'CUSTOMER_DELIVERY_VOLUME'
            ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-100'
            : 'bg-white border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-md'
            }`}
        >
          <div className={`p-2 rounded-lg w-fit mb-3 ${currentReport === 'CUSTOMER_DELIVERY_VOLUME' ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'
            }`}>
            <Package size={24} />
          </div>
          <h3 className={`font-bold mb-1 ${currentReport === 'CUSTOMER_DELIVERY_VOLUME' ? 'text-indigo-900' : 'text-gray-900'}`}>
            {t('reporting.customerDeliveryVolumeTitle')}
          </h3>
          <p className="text-sm text-gray-500 line-clamp-2">
            {t('reporting.customerDeliveryVolumeDesc')}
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
      <div ref={reportContentRef} className="min-h-[400px] scroll-mt-24">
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
        {currentReport === 'CUSTOMER_DELIVERY_VOLUME' && (
          <CustomerDeliveryVolumeReport
            categories={categories}
            todos={todos}
            startDate={dateRange.start}
            endDate={dateRange.end}
          />
        )}
      </div>

      <div className="mt-8 pt-4 border-t border-gray-100 text-center text-sm text-gray-400">
        {t('reporting.generatedAt')}: {new Date().toLocaleString(i18n.language)}
      </div>
    </div>
  );
};

export default Reporting;
