import React, { useState } from 'react';
import { TaskCategory, Todo } from '../types';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, History, ChevronRight } from 'lucide-react';
import VisitStatusReport from './reports/VisitStatusReport';
import CustomerHistoryReport from './reports/CustomerHistoryReport';

type Props = {
  categories: TaskCategory[];
  todos: Todo[];
};

type ReportType = 'visit-status' | 'customer-history';

const Reporting: React.FC<Props> = ({ categories, todos }) => {
  const { t } = useTranslation();
  const [selectedReport, setSelectedReport] = useState<ReportType | null>(null);

  const reports = [
    {
      id: 'visit-status',
      title: t('reporting.visitStatusTitle', 'Delivery Status Report'),
      description: t('reporting.visitStatusDesc', 'View delivery status cards, charts, and detailed lists of delivered/not delivered customers.'),
      icon: LayoutDashboard,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      id: 'customer-history',
      title: t('reporting.customerHistoryTitle', 'Customer Last Delivery History'),
      description: t('reporting.customerHistoryDesc', 'Track the last delivery date for each customer with sorting and grouping options.'),
      icon: History,
      color: 'bg-purple-50 text-purple-600',
    },
  ];

  const renderReport = () => {
    switch (selectedReport) {
      case 'visit-status':
        return <VisitStatusReport categories={categories} todos={todos} />;
      case 'customer-history':
        return <CustomerHistoryReport categories={categories} todos={todos} />;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full">
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {selectedReport ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedReport(null)}
                  className="text-gray-500 hover:text-gray-900 transition-colors"
                >
                  {t('reporting.title')}
                </button>
                <ChevronRight size={20} className="text-gray-400" />
                <span>
                  {reports.find(r => r.id === selectedReport)?.title}
                </span>
              </div>
            ) : (
              t('reporting.title')
            )}
          </h2>
          {selectedReport && (
            <button
              onClick={() => setSelectedReport(null)}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            >
              {t('reporting.backToReports', 'Back to Reports')}
            </button>
          )}
        </div>
      </div>

      {!selectedReport ? (
        <div className="grid md:grid-cols-2 gap-6">
          {reports.map((report) => (
            <button
              key={report.id}
              onClick={() => setSelectedReport(report.id as ReportType)}
              className="flex flex-col text-left bg-white p-6 rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group"
            >
              <div className={`p-3 rounded-lg w-fit mb-4 ${report.color} group-hover:scale-110 transition-transform`}>
                <report.icon size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {report.title}
              </h3>
              <p className="text-gray-500 text-sm">
                {report.description}
              </p>
            </button>
          ))}
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
          {renderReport()}
        </div>
      )}
    </div>
  );
};

export default Reporting;
