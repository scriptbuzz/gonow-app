import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Calendar, FileText, BarChart2, Users, Package, Download, Loader2 } from 'lucide-react'; // Import Package, Download, Loader2 icons
import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Customer, Route, User } from '../types';
import VisitStatusReport from './reports/VisitStatusReport';
import CustomerHistoryReport from './reports/CustomerHistoryReport';
import EmployeePerformanceReport from './reports/EmployeePerformanceReport';
import CustomerDeliveryVolumeReport from './reports/CustomerDeliveryVolumeReport';
import { startOfMonth, endOfMonth } from 'date-fns';

interface ReportingProps {
  customers: Customer[];
  routes: Route[];
  users: User[];
}

type ReportType = 'VISIT_STATUS' | 'CUSTOMER_HISTORY' | 'EMPLOYEE_PERFORMANCE' | 'CUSTOMER_DELIVERY_VOLUME';

const Reporting: React.FC<ReportingProps> = ({ customers, routes, users }) => { // Destructure users
  const { t, i18n } = useTranslation();
  const [currentReport, setCurrentReport] = useState<ReportType | null>(null);
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  });
  const [isExporting, setIsExporting] = useState(false);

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

  const handleDownloadPDF = async () => {
    if (!reportContentRef.current || !currentReport) return;

    try {
      setIsExporting(true);
      const element = reportContentRef.current;
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        onclone: (document) => {
          const elementsToHide = document.querySelectorAll('.no-print');
          elementsToHide.forEach((el) => {
            (el as HTMLElement).style.display = 'none';
          });
        }
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const margin = 10;
      const headerHeight = 35; // Space for header on first page
      const footerHeight = 15; // Space for footer
      const contentWidth = pdfWidth - (2 * margin);

      const pxPerMm = canvas.width / contentWidth;
      const page1HeightMm = pdfHeight - headerHeight - footerHeight - 5;
      const page1HeightPx = page1HeightMm * pxPerMm;

      const subPageHeightMm = pdfHeight - (2 * margin) - footerHeight - 5;
      const subPageHeightPx = subPageHeightMm * pxPerMm;

      let sourceY = 0;
      let remainingPx = canvas.height;

      // --- Page 1 ---
      const p1Canvas = document.createElement('canvas');
      p1Canvas.width = canvas.width;
      const h1 = Math.min(page1HeightPx, remainingPx);
      p1Canvas.height = h1;

      const ctx1 = p1Canvas.getContext('2d');
      if (ctx1) {
        ctx1.fillStyle = '#ffffff'; // Fill background white
        ctx1.fillRect(0, 0, p1Canvas.width, p1Canvas.height);
        ctx1.drawImage(canvas, 0, 0, canvas.width, h1, 0, 0, canvas.width, h1);
      }

      // Add Header
      pdf.setFontSize(18);
      pdf.setTextColor(40, 40, 40);
      pdf.text(t(`reporting.${currentReport === 'VISIT_STATUS' ? 'visitStatusTitle' :
        currentReport === 'CUSTOMER_HISTORY' ? 'customerHistoryTitle' :
          currentReport === 'EMPLOYEE_PERFORMANCE' ? 'employeePerformanceTitle' :
            'customerDeliveryVolumeTitle'}`), margin, 20);

      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`${t('reporting.start')}: ${dateRange.start.toLocaleDateString(i18n.language)} - ${t('reporting.end')}: ${dateRange.end.toLocaleDateString(i18n.language)}`, margin, 28);

      const p1Img = p1Canvas.toDataURL('image/png');
      pdf.addImage(p1Img, 'PNG', margin, headerHeight, contentWidth, (h1 / pxPerMm));

      // Footer P1
      pdf.setFontSize(8);
      pdf.setTextColor(150, 150, 150);
      pdf.text(`GoNow Planner - ${t('reporting.generatedAt')}: ${new Date().toLocaleString(i18n.language)}`, margin, pdfHeight - 10);
      pdf.text(`Page 1`, pdfWidth - margin - 20, pdfHeight - 10);

      sourceY += h1;
      remainingPx -= h1;
      let pageNum = 2;

      // --- Subsequent Pages ---
      while (remainingPx > 0) {
        pdf.addPage();
        const nextH = Math.min(subPageHeightPx, remainingPx);

        const subCanvas = document.createElement('canvas');
        subCanvas.width = canvas.width;
        subCanvas.height = nextH;
        const subCtx = subCanvas.getContext('2d');
        if (subCtx) {
          subCtx.fillStyle = '#ffffff';
          subCtx.fillRect(0, 0, subCanvas.width, subCanvas.height);
          subCtx.drawImage(canvas, 0, sourceY, canvas.width, nextH, 0, 0, canvas.width, nextH);
        }

        const subImg = subCanvas.toDataURL('image/png');
        pdf.addImage(subImg, 'PNG', margin, margin, contentWidth, (nextH / pxPerMm));

        pdf.text(`GoNow Planner - ${t('reporting.generatedAt')}: ${new Date().toLocaleString(i18n.language)}`, margin, pdfHeight - 10);
        pdf.text(`Page ${pageNum}`, pdfWidth - margin - 20, pdfHeight - 10);

        sourceY += nextH;
        remainingPx -= nextH;
        pageNum++;
      }

      pdf.save(`report-${currentReport.toLowerCase()}-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert('Failed to export PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto animate-fade-in pb-24">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
          <BarChart2 className="text-indigo-600" />
          {t('reporting.title')}
        </h1>

        {currentReport && (
          <button
            onClick={handleDownloadPDF}
            disabled={isExporting}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            {isExporting ? t('reporting.generatingPDF') : t('reporting.downloadPDF')}
          </button>
        )}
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

      {currentReport && (
        <>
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
          {/* Report Content */}
          <div ref={reportContentRef} className="min-h-[400px] scroll-mt-24">
            {currentReport === 'VISIT_STATUS' && (
              <VisitStatusReport
                customers={customers}
                routes={routes}
                startDate={dateRange.start}
                endDate={dateRange.end}
              />
            )}
            {currentReport === 'CUSTOMER_HISTORY' && (
              <CustomerHistoryReport
                customers={customers}
                routes={routes}
                startDate={dateRange.start}
                endDate={dateRange.end}
              />
            )}
            {currentReport === 'EMPLOYEE_PERFORMANCE' && (
              <EmployeePerformanceReport
                routes={routes}
                users={users}
                startDate={dateRange.start}
                endDate={dateRange.end}
              />
            )}
            {currentReport === 'CUSTOMER_DELIVERY_VOLUME' && (
              <CustomerDeliveryVolumeReport
                customers={customers}
                routes={routes}
                startDate={dateRange.start}
                endDate={dateRange.end}
              />
            )}
          </div>

          <div className="mt-8 pt-4 border-t border-gray-100 text-center text-sm text-gray-400">
            {t('reporting.generatedAt')}: {new Date().toLocaleString(i18n.language)}
          </div>
        </>
      )}

      {!currentReport && (
        <div className="flex flex-col items-center justify-center p-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 text-center">
          <BarChart2 size={48} className="text-indigo-200 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{t('reporting.selectReport')}</h2>
          <p className="text-gray-500 max-w-md">
            {t('reporting.selectReportDesc')}
          </p>
        </div>
      )}
    </div>
  );
};

export default Reporting;
