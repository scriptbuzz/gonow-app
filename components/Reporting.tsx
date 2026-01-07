import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Calendar, FileText, BarChart2, Users, Package, Download, Loader2, ChevronRight, Printer, ChevronDown, Filter, Truck } from 'lucide-react'; // Import Printer icon
import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Customer, Route, User, Vehicle, MaintenanceRecord } from '../types';
import VisitStatusReport from './reports/VisitStatusReport';
import CustomerHistoryReport from './reports/CustomerHistoryReport';
import EmployeePerformanceReport from './reports/EmployeePerformanceReport';
import CustomerDeliveryVolumeReport from './reports/CustomerDeliveryVolumeReport';
import FleetStatusReport from './reports/FleetStatusReport';
import { startOfMonth, endOfMonth, subDays, startOfDay, endOfDay, subMonths, startOfYear, endOfYear } from 'date-fns';
import { PageHeader } from './PageHeader';
import { useEffect } from 'react';
import { getRoutesByDateRange } from '../services/RouteService';
import { CustomerService } from '../services/customerService';
import { UserService } from '../services/userService';
import { VehicleService } from '../services/vehicleService';

interface ReportingProps {
  customers: Customer[];
  routes: Route[];
  users: User[];
}

type ReportType = 'VISIT_STATUS' | 'CUSTOMER_HISTORY' | 'EMPLOYEE_PERFORMANCE' | 'CUSTOMER_DELIVERY_VOLUME' | 'FLEET_STATUS';

const Reporting: React.FC<ReportingProps> = ({ customers: propCustomers, routes: propRoutes, users: propUsers }) => { // Destructure users as propUsers
  const { t, i18n } = useTranslation();
  const [currentReport, setCurrentReport] = useState<ReportType | null>(null);

  // Internal Data State (Infinite Scale Strategy)
  const [localCustomers, setLocalCustomers] = useState<Customer[]>([]);
  const [localRoutes, setLocalRoutes] = useState<Route[]>([]);
  const [localUsers, setLocalUsers] = useState<User[]>([]);
  const [localVehicles, setLocalVehicles] = useState<Vehicle[]>([]);
  const [localMaintenance, setLocalMaintenance] = useState<MaintenanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: startOfMonth(new Date()),
    end: endOfMonth(new Date()),
  });
  const [selectedPreset, setSelectedPreset] = useState<string>('thisMonth'); // Default to this month
  const [isExporting, setIsExporting] = useState(false);

  // Fetch Data on Change
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [fetchedCustomers, fetchedRoutes, fetchedUsers, fetchedVehicles, fetchedMaintenance] = await Promise.all([
          CustomerService.getAll(),
          getRoutesByDateRange(dateRange.start, dateRange.end),
          UserService.getAll(),
          VehicleService.getAll(),
          VehicleService.getAllMaintenanceRecords()
        ]);
        setLocalCustomers(fetchedCustomers);
        setLocalRoutes(fetchedRoutes);
        setLocalUsers(fetchedUsers);
        setLocalVehicles(fetchedVehicles);
        setLocalMaintenance(fetchedMaintenance);
      } catch (error) {
        console.error("Failed to load report data", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [dateRange.start, dateRange.end]);

  // Derived Data
  const customers = localCustomers.length > 0 ? localCustomers : propCustomers;
  const routes = localRoutes.length > 0 ? localRoutes : propRoutes;
  const users = localUsers.length > 0
    ? localUsers.filter(u => u.role !== 'ADMINISTRATOR')
    : propUsers;
  const vehicles = localVehicles;
  const maintenanceRecords = localMaintenance;

  const reportContentRef = useRef<HTMLDivElement>(null);

  const reports = [
    {
      id: 'VISIT_STATUS',
      title: t('reporting.visitStatusTitle'),
      description: t('reporting.visitStatusDesc'),
      icon: BarChart2,
      color: 'bg-indigo-50 text-indigo-600'
    },
    {
      id: 'CUSTOMER_HISTORY',
      title: t('reporting.customerHistoryTitle'),
      description: t('reporting.customerHistoryDesc'),
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-600'
    },
    {
      id: 'EMPLOYEE_PERFORMANCE',
      title: t('reporting.employeePerformanceTitle'),
      description: t('reporting.employeePerformanceDesc'),
      icon: Users,
      color: 'bg-indigo-50 text-indigo-600'
    },
    {
      id: 'CUSTOMER_DELIVERY_VOLUME',
      title: t('reporting.customerDeliveryVolumeTitle'),
      description: t('reporting.customerDeliveryVolumeDesc'),
      icon: Package,
      color: 'bg-indigo-50 text-indigo-600'
    },
    {
      id: 'FLEET_STATUS',
      title: t('reporting.fleetStatusTitle', 'Fleet Status & Maintenance'),
      description: t('reporting.fleetStatusDesc', 'Vehicle status overview, maintenance costs, and mileage analysis'),
      icon: Truck,
      color: 'bg-indigo-50 text-indigo-600'
    }
  ];

  const handleReportChange = (report: ReportType) => {
    setCurrentReport(report);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      const selectedReportTitle = reports.find(r => r.id === currentReport)?.title;
      pdf.text(selectedReportTitle || t('reporting.title'), margin, 20);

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

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="page-container animate-fade-in pb-24">
      <PageHeader
        title={
          currentReport ? (
            <div className="flex items-center gap-2 overflow-hidden text-base md:text-2xl min-w-0 flex-1">
              <button
                onClick={() => setCurrentReport(null)}
                className="text-gray-500 hover:text-gray-900 transition-colors shrink-0 whitespace-nowrap"
              >
                {t('reporting.title')}
              </button>
              <ChevronRight size={18} className="text-gray-400 shrink-0" />
              <span className="truncate text-gray-900 font-semibold min-w-0">
                {reports.find(r => r.id === currentReport)?.title}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <BarChart2 className="text-brand shrink-0" />
              {t('reporting.title')}
            </div>
          )
        }
        subtitle={!currentReport ? t('reporting.selectReportDesc') : undefined}
        actions={
          currentReport && (
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-lg font-medium transition-all shadow-sm hover:shadow-md"
              >
                <Printer size={18} />
                {t('common.print', 'Print')}
              </button>
              <button
                onClick={handleDownloadPDF}
                disabled={isExporting}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                {isExporting ? t('reporting.generatingPDF') : t('reporting.downloadPDF')}
              </button>
            </div>
          )
        }
        mobileActions={
          currentReport && (
            <button
              onClick={handleDownloadPDF}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg font-medium transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
              {isExporting ? t('reporting.generatingPDF') : t('reporting.downloadPDF')}
            </button>
          )
        }
      />

      {/* Dashboard View (List of Reports) */}
      {!currentReport && (
        <div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.map((report) => (
              <button
                key={report.id}
                onClick={() => handleReportChange(report.id as ReportType)}
                className="flex flex-col text-left bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-indigo-100 transition-all group relative overflow-hidden"
              >
                <div className={`p-4 rounded-2xl w-fit mb-4 ${report.color} bg-opacity-50 ring-1 ring-inset ring-black/5 group-hover:scale-110 transition-transform duration-300`}>
                  <report.icon size={28} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">
                  {report.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {report.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Report View */}
      {currentReport && (
        <>
          {/* Date Range Picker (Common for all reports, hidden for Customer History) */}
          {/* Date Range Picker (Common for all reports, hidden for Customer History) */}
          {currentReport !== 'CUSTOMER_HISTORY' && (
            <>
              {/* Print Only Date Range Display */}
              <div className="hidden print:block mb-4 p-4 border border-gray-200 rounded-lg">
                <p className="text-sm text-gray-600">
                  <span className="font-semibold">{t('filters.dateRange')}:</span> {dateRange.start.toLocaleDateString()} - {dateRange.end.toLocaleDateString()}
                </p>
              </div>

              {/* Controls - Premium Pattern */}
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-4 transition-all hover:shadow-md mb-6 relative z-20">
                {/* Preset Selector */}
                <div className="w-full sm:w-auto space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                    <Filter size={10} /> {t('filters.dateRange', 'RANGE')}
                  </label>
                  <div className="relative">
                    <select
                      value={selectedPreset}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedPreset(val);
                        if (!val || val === 'custom') return; // Don't update dateRange if custom is picked, keep previous or wait for manual input

                        const now = new Date(); // Define now here
                        let start = now;
                        let end = now;

                        switch (val) {
                          case 'today':
                            start = startOfDay(now);
                            end = endOfDay(now);
                            break;
                          case 'yesterday':
                            const yest = subDays(now, 1);
                            start = startOfDay(yest);
                            end = endOfDay(yest);
                            break;
                          case 'last7Days':
                            start = startOfDay(subDays(now, 6)); // Includes today
                            end = endOfDay(now);
                            break;
                          case 'last30Days':
                            start = startOfDay(subDays(now, 29));
                            end = endOfDay(now);
                            break;
                          case 'thisMonth':
                            start = startOfMonth(now);
                            end = endOfMonth(now);
                            break;
                          case 'lastMonth':
                            const lastM = subMonths(now, 1);
                            start = startOfMonth(lastM);
                            end = endOfMonth(lastM);
                            break;
                          case 'thisYear':
                            start = startOfYear(now);
                            end = endOfYear(now);
                            break;
                          case 'lastYear': // This will be 'last12Months'
                            start = startOfDay(subMonths(now, 12));
                            end = endOfDay(now);
                            break;
                        }
                        setDateRange({ start, end });
                      }}
                      className="w-full sm:w-48 appearance-none pl-4 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none text-sm bg-white text-gray-700 font-bold cursor-pointer hover:border-indigo-300 transition-all shadow-sm"
                    >
                      <option value="" disabled>{t('filters.selectPeriod', 'Select Period')}...</option>
                      <option value="today">{t('filters.today')}</option>
                      <option value="yesterday">{t('filters.yesterday')}</option>
                      <option value="last7Days">{t('filters.last7Days')}</option>
                      <option value="last30Days">{t('filters.last30Days')}</option>
                      <option value="thisMonth">{t('filters.thisMonth')}</option>
                      <option value="lastMonth">{t('filters.lastMonth')}</option>
                      <option value="thisYear">{t('filters.thisYear', 'This Year')}</option>
                      <option value="lastYear">{t('filters.lastYear', 'Last 12 Months')}</option>
                      <option value="custom">{t('filters.custom', 'Custom Range')}</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
                  </div>
                </div>

                {/* Date Display / Picker */}
                <div className="flex-1 w-full sm:w-auto bg-gray-50 rounded-xl px-4 py-2 border border-dashed border-gray-200 flex items-center justify-between sm:justify-start gap-4">
                  <>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('reporting.start')}</span>
                      <input
                        type="date"
                        className="bg-transparent border-none p-0 text-sm font-semibold text-gray-700 outline-none focus:ring-0 cursor-pointer"
                        value={dateRange.start.toISOString().split('T')[0]} // Changed to toISOString format for date input
                        onChange={(e) => {
                          const d = new Date(e.target.value);
                          if (!isNaN(d.getTime())) {
                            const newStart = startOfDay(d);
                            setDateRange(prev => ({ ...prev, start: newStart }));
                            setSelectedPreset('custom'); // Switch to custom on manual edit
                          }
                        }}
                      />
                    </div>
                    <div className="h-8 w-px bg-gray-200"></div>
                    <div className="flex flex-col text-right sm:text-left">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t('reporting.end')}</span>
                      <input
                        type="date"
                        className="bg-transparent border-none p-0 text-sm font-semibold text-gray-700 outline-none focus:ring-0 cursor-pointer text-right sm:text-left"
                        value={dateRange.end.toISOString().split('T')[0]} // Changed to toISOString format for date input
                        onChange={(e) => {
                          const d = new Date(e.target.value);
                          if (!isNaN(d.getTime())) {
                            const newEnd = endOfDay(d);
                            setDateRange(prev => ({ ...prev, end: newEnd }));
                            setSelectedPreset('custom'); // Switch to custom on manual edit
                          }
                        }}
                      />
                    </div>
                  </>
                </div>
              </div>
            </>
          )}

          {/* Report Content */}
          <div ref={reportContentRef} className="min-h-[400px] scroll-mt-24 animate-fade-in relative transition-all">
            {isLoading && (
              <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-xl">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mb-2" />
                <p className="text-sm font-semibold text-gray-500">{t('common.loading', 'Updating Report...')}</p>
              </div>
            )}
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
            {currentReport === 'FLEET_STATUS' && (
              <FleetStatusReport
                vehicles={vehicles}
                maintenanceRecords={maintenanceRecords}
                startDate={dateRange.start}
                endDate={dateRange.end}
              />
            )}
          </div>

          <div className="mt-8 pt-4 border-t border-gray-100 text-center text-sm text-gray-400">
            {t('reporting.generatedAt')}: {new Date().toLocaleString(i18n.language)}
          </div>
        </>
      )
      }
    </div >
  );
};

export default Reporting;
