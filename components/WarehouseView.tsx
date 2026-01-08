import React, { useState, useEffect, useRef } from 'react';
import { Package, Calendar, Loader2, Printer, Truck, ClipboardList, AlertCircle, CheckCircle2, Box, Download, ChevronRight, ArrowLeft } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { collection, query, where, getDocs, Timestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Route, DeliveryDestination, Product, User, Role } from '../types';
import { ProductService } from '../services/productService';
import { UserService } from '../services/userService';
import { getInitials } from '../utils';
import { startOfDay, endOfDay, format } from 'date-fns';
import { PageHeader } from './PageHeader';
import { DateRangeFilter } from './DateRangeFilter';
import { PrintButton } from './PrintButton';
import { DownloadButton } from './DownloadButton';

interface AggregatedItem {
    productId: string;
    name: string;
    totalQuantity: number;
    unit: string;
    routeIds: string[];
}

type Tab = 'PICKING' | 'LOADING' | 'INVENTORY';

import { useTranslation } from 'react-i18next';

export function WarehouseView({ users }: { users?: User[] }) {
    const { t, i18n } = useTranslation();
    const [dateRange, setDateRange] = useState({
        start: startOfDay(new Date()),
        end: endOfDay(new Date())
    });
    const [isLoading, setIsLoading] = useState(false);
    const [aggregatedItems, setAggregatedItems] = useState<AggregatedItem[]>([]);
    const [routes, setRoutes] = useState<Route[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [activeTab, setActiveTab] = useState<Tab | null>(null);
    const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
    const [localUsers, setLocalUsers] = useState<User[]>([]);
    const [stats, setStats] = useState({ totalRoutes: 0, totalStops: 0, totalItems: 0 });
    const [isExporting, setIsExporting] = useState(false);
    const reportContentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadData();
    }, [dateRange]);

    // Define warehouse reports configuration
    const warehouseReports = [
        {
            id: 'PICKING',
            title: t('warehouse.pickingManifest'),
            description: t('warehouse.pickingManifestDesc'),
            icon: ClipboardList,
            color: 'bg-indigo-50 text-indigo-600'
        },
        {
            id: 'LOADING',
            title: t('warehouse.loadingPlan'),
            description: t('warehouse.loadingPlanDesc'),
            icon: Truck,
            color: 'bg-indigo-50 text-indigo-600'
        },
        {
            id: 'INVENTORY',
            title: t('warehouse.inventory'),
            description: t('warehouse.inventoryDesc'),
            icon: Box,
            color: 'bg-indigo-50 text-indigo-600'
        }
    ];

    const loadData = async () => {
        setIsLoading(true);
        try {
            await Promise.all([loadDailyManifest(), loadInventory(), loadUsers()]);
        } finally {
            setIsLoading(false);
        }
    };

    const loadInventory = async () => {
        try {
            const allProducts = await ProductService.getAll();
            setProducts(allProducts);
        } catch (e) {
            console.error("Failed to load inventory", e);
        }
    };

    const loadDailyManifest = async () => {
        try {
            // setIsLoading(true); // Handled by parent loadData
            const { start, end } = dateRange;

            // Fetch routes for the day
            const q = query(
                collection(db, 'routes'),
                where('dueDate', '>=', Timestamp.fromDate(start)),
                where('dueDate', '<=', Timestamp.fromDate(end))
            );

            const snapshot = await getDocs(q);
            const fetchedRoutes = snapshot.docs.map(d => {
                const data = d.data();
                return {
                    id: d.id,
                    ...data,
                    dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : new Date(data.dueDate),
                    createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt)
                } as Route;
            });
            setRoutes(fetchedRoutes);

            // Aggregate Items
            const itemMap = new Map<string, AggregatedItem>();
            let stopCount = 0;
            let totalUnitCount = 0;

            fetchedRoutes.forEach(route => {
                route.destinations?.forEach(dest => {
                    stopCount++;
                    dest.items?.forEach(item => {
                        totalUnitCount += item.quantity;
                        const current = itemMap.get(item.productId);
                        if (current) {
                            current.totalQuantity += item.quantity;
                            if (!current.routeIds.includes(route.id)) {
                                current.routeIds.push(route.id);
                            }
                        } else {
                            itemMap.set(item.productId, {
                                productId: item.productId,
                                name: item.name,
                                totalQuantity: item.quantity,
                                unit: item.unit,
                                routeIds: [route.id]
                            });
                        }
                    });
                });
            });

            setAggregatedItems(Array.from(itemMap.values()).sort((a, b) => (a.name || '').trim().localeCompare((b.name || '').trim(), i18n.language)));
            setStats({
                totalRoutes: fetchedRoutes.length,
                totalStops: stopCount,
                totalItems: totalUnitCount
            });

        } catch (error) {
            console.error("Failed to load warehouse manifest", error);
        }
    };

    const loadUsers = async () => {
        try {
            const allUsers = await UserService.getAll();
            setLocalUsers(allUsers);
        } catch (e) {
            console.error("Failed to load users", e);
        }
    };

    // Helper: Mark destination as packed (Optional future feature, just stubbed)
    const togglePackedStatus = async (routeId: string, destId: string, currentStatus: boolean) => {
        // This would require updating the specific destination in the route's array
        // Skipping complex nested update for this iteration, focusing on read-only reports
    };

    const handleDownloadSlip = async (routeId: string, title: string) => {
        const element = document.getElementById(`loading-slip-${routeId}`);
        if (!element) return;

        try {
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff',
                onclone: (document) => {
                    const elementsToHide = document.querySelectorAll('.no-print');
                    elementsToHide.forEach((el) => {
                        (el as HTMLElement).style.display = 'none';
                    });

                    // Remove widget styling for print (Shadows, Borders, Backgrounds)
                    const rootEl = document.getElementById(`loading-slip-${routeId}`);
                    if (rootEl) {
                        rootEl.classList.remove('shadow-sm', 'hover:shadow-lg', 'border', 'rounded-2xl', 'bg-white');
                        rootEl.classList.add('bg-white'); // Ensure white bg
                    }

                    // Flatten Stats Widget
                    const statsWidget = document.querySelector('.print-stats-widget');
                    if (statsWidget) {
                        statsWidget.classList.remove('bg-white', 'rounded-xl', 'border', 'border-gray-100', 'shadow-sm', 'p-4');
                        statsWidget.classList.add('py-4', 'border-b', 'border-gray-200');
                    }

                    // Flatten Header
                    const header = document.querySelector('.print-header');
                    if (header) {
                        header.classList.remove('bg-gray-50/50', 'border-b', 'p-8');
                        header.classList.add('bg-white', 'pb-4', 'mb-4');
                    }
                }
            });

            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const margin = 10;
            const imgHeight = (canvas.height * (pdfWidth - 2 * margin)) / canvas.width;

            // Add Header
            pdf.setFontSize(14);
            pdf.setTextColor(40, 40, 40);
            pdf.text(t('warehouse.loadingSlip') || 'Loading Slip', margin, margin);

            pdf.setFontSize(10);
            pdf.setTextColor(100, 100, 100);
            pdf.text(`${t('warehouse.generatedAt')}: ${new Date().toLocaleString()}`, margin, margin + 6);

            const imgData = canvas.toDataURL('image/png');

            // Multi-page logic
            let heightLeft = imgHeight;
            let position = margin + 10; // Start below header on Page 1

            // Page 1
            pdf.addImage(imgData, 'PNG', margin, position, pdfWidth - 2 * margin, imgHeight);

            // Calculate how much was printed on P1
            const page1VisibleHeight = pdfHeight - position - margin;
            heightLeft -= page1VisibleHeight;
            let printedHeight = page1VisibleHeight;

            // Subsequent pages
            while (heightLeft > 0) {
                pdf.addPage();
                // Position image higher so the next chunk aligns with top margin
                const nextPosition = margin - printedHeight;
                pdf.addImage(imgData, 'PNG', margin, nextPosition, pdfWidth - 2 * margin, imgHeight);

                const pageVisibleHeight = pdfHeight - 2 * margin;
                heightLeft -= pageVisibleHeight;
                printedHeight += pageVisibleHeight;
            }

            // Generate filename from title (e.g. "Route #251223.1" -> "loading-slip-Route-251223-1.pdf")
            const filenameSafe = title.split('|')[0].trim()
                .replace(/[^a-zA-Z0-9\s]/g, '') // Remove special chars keeping spaces
                .replace(/\s+/g, '-') // Replace spaces with dashes
                .replace(/-+/g, '-');

            // Extract route number for clearer filename if possible
            const routeMatch = title.match(/(?:Route|Rt) ?#(\d+)/i);
            const routeNum = routeMatch ? `Route-${routeMatch[1]}` : filenameSafe;

            pdf.save(`loading-slip-${routeNum}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert(t('common.error'));
        }
    };

    const handleDownloadPDF = async () => {
        if (!reportContentRef.current || !activeTab) return;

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
            const headerHeight = 35;
            const footerHeight = 15;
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
                ctx1.fillStyle = '#ffffff';
                ctx1.fillRect(0, 0, p1Canvas.width, p1Canvas.height);
                ctx1.drawImage(canvas, 0, 0, canvas.width, h1, 0, 0, canvas.width, h1);
            }

            // Add Header
            pdf.setFontSize(18);
            pdf.setTextColor(40, 40, 40);
            const selectedReportTitle = warehouseReports.find(r => r.id === activeTab)?.title;
            pdf.text(selectedReportTitle || t('warehouse.title'), margin, 20);

            pdf.setFontSize(10);
            pdf.setTextColor(100, 100, 100);
            pdf.text(`${t('warehouse.dateRange')}: ${format(dateRange.start, 'MMM d, yyyy')} - ${format(dateRange.end, 'MMM d, yyyy')}`, margin, 28);

            const p1Img = p1Canvas.toDataURL('image/png');
            pdf.addImage(p1Img, 'PNG', margin, headerHeight, contentWidth, (h1 / pxPerMm));

            // Footer P1
            pdf.setFontSize(8);
            pdf.setTextColor(150, 150, 150);
            pdf.text(`GoNow Planner - ${t('warehouse.generatedAt')}: ${new Date().toLocaleString()}`, margin, pdfHeight - 10);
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

                pdf.text(`GoNow Planner - ${t('warehouse.generatedAt')}: ${new Date().toLocaleString()}`, margin, pdfHeight - 10);
                pdf.text(`Page ${pageNum}`, pdfWidth - margin - 20, pdfHeight - 10);

                sourceY += nextH;
                remainingPx -= nextH;
                pageNum++;
            }

            pdf.save(`warehouse-${activeTab.toLowerCase()}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
        } catch (error) {
            console.error('Error exporting PDF:', error);
            alert(t('common.error'));
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="page-container space-y-4 md:space-y-6 animate-fadeIn">
            {/* Header */}
            <PageHeader
                title={
                    activeTab ? (
                        <div className="flex items-center gap-2 overflow-hidden text-base md:text-2xl min-w-0 flex-1">
                            <button
                                onClick={() => setActiveTab(null)}
                                className="text-gray-500 hover:text-gray-900 transition-colors shrink-0 whitespace-nowrap"
                            >
                                {t('warehouse.title')}
                            </button>
                            <ChevronRight size={18} className="text-gray-400 shrink-0" />
                            <span className="truncate text-gray-900 font-semibold min-w-0">
                                {warehouseReports.find(r => r.id === activeTab)?.title}
                            </span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <Package className="w-8 h-8 text-brand" />
                            {t('warehouse.title')}
                        </div>
                    )
                }
                subtitle={!activeTab ? t('warehouse.subtitle') : undefined}
                actions={
                    activeTab && (
                        <div className="no-print flex items-center gap-3 bg-white p-1 rounded-xl shadow-sm border border-gray-200">
                            {/* Date Filter is now in the main body for "Premium Pattern", but we might want a simple date display or picker here? 
                                 Actually, the walkthrough said "Replace the simple single-date picker with the new DateRangeFilter".
                                 And checks "Date selection widget is visible...".
                                 In Reporting.tsx, the DateRangeFilter is in the body.
                                 In WarehouseView, I removed it from header and put it in body (lines 342-350).
                                 So the header actions might just be the Print button now? 
                                 Or maybe I should put the filter back in the header if it fits?
                                 The previous design had it in the header.
                                 Let's keep the filter in the body as per my previous change (line 342), 
                                 so the header just needs the Print button.
                             */}
                            <PrintButton variant="icon" />
                            <DownloadButton onClick={handleDownloadPDF} isLoading={isExporting} variant="icon" />
                        </div>
                    )
                }
                mobileActions={
                    activeTab && (
                        <div className="no-print w-full flex items-center justify-end gap-2 bg-white p-1 rounded-xl shadow-sm border border-gray-200">
                            <PrintButton variant="icon" />
                            <DownloadButton onClick={handleDownloadPDF} isLoading={isExporting} variant="icon" />
                        </div>
                    )
                }
            />

            {/* Selection Grid (When no tab selected) */}
            {!activeTab && (
                <div>
                    {/* Stats Summary - Kept visible on dashboard */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('warehouse.pendingRoutes')}</p>
                            <p className="stat-value text-gray-900 mt-2">{stats.totalRoutes}</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('warehouse.totalStops')}</p>
                            <p className="stat-value text-indigo-600 mt-2">{stats.totalStops}</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                            <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('warehouse.totalItems')}</p>
                            <p className="stat-value text-green-600 mt-2">{stats.totalItems}</p>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {warehouseReports.map((report) => (
                            <button
                                key={report.id}
                                onClick={() => setActiveTab(report.id as Tab)}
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

            {/* 3. INVENTORY STATUS (Full Catalog) */}

            {activeTab && (
                <div className="mb-6 no-print">
                    <DateRangeFilter
                        dateRange={dateRange}
                        onChange={setDateRange}
                        defaultPreset="today"
                    />
                </div>
            )}

            {/* TAB CONTENT */}
            <div ref={reportContentRef} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                {/* 1. PICKING MANIFEST (Aggregated) */}
                {activeTab === 'PICKING' && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                            <h3 className="font-semibold text-gray-900">{t('warehouse.consolidatedList')}</h3>
                            <span className="text-xs font-medium text-gray-500 bg-white px-2 py-1 rounded border border-gray-200">
                                {format(dateRange.start, 'MMM d')} - {format(dateRange.end, 'MMM d')}
                            </span>
                        </div>

                        {isLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                            </div>
                        ) : aggregatedItems.length === 0 ? (
                            <div className="text-center py-16">
                                <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                                <p className="text-gray-500 font-medium">{t('warehouse.noItems')}</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                                            <th className="px-4 md:px-6 py-4">{t('warehouse.productName')}</th>
                                            <th className="px-4 md:px-6 py-4 text-center">{t('warehouse.totalQty')}</th>
                                            <th className="px-4 md:px-6 py-4 text-center">{t('warehouse.unit')}</th>
                                            <th className="px-4 md:px-6 py-4 text-right">{t('warehouse.routeCount')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {aggregatedItems.map((item) => (
                                            <tr key={item.productId} className="hover:bg-gray-50/80 transition-colors group">
                                                <td className="px-4 md:px-6 py-4 font-medium text-gray-900 flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-indigo-500" />
                                                    {item.name}
                                                </td>
                                                <td className="px-4 md:px-6 py-4 text-center">
                                                    <span className="inline-flex items-center justify-center px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg font-bold">
                                                        {item.totalQuantity}
                                                    </span>
                                                </td>
                                                <td className="px-4 md:px-6 py-4 text-center text-gray-500">
                                                    {item.unit}
                                                </td>
                                                <td className="px-4 md:px-6 py-4 text-right text-gray-500">
                                                    {item.routeIds.length}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* 2. LOADING PLAN (By Route) */}
                {activeTab === 'LOADING' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        {isLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                            </div>
                        ) : routes.length === 0 ? (
                            <div className="bg-white p-16 rounded-2xl border border-dashed border-gray-200 text-center">
                                <Truck className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">{t('warehouse.noRoutes')}</h3>
                                <p className="text-gray-500">{t('warehouse.noRoutesDesc') || "No routes scheduled for this date."}</p>
                            </div>
                        ) : selectedRouteId ? (
                            /* DETAILED VIEW */
                            (() => {
                                const route = routes.find(r => r.id === selectedRouteId);
                                if (!route) {
                                    setSelectedRouteId(null);
                                    return null;
                                }

                                const routeItems: Record<string, { name: string, qty: number, unit: string }> = {};
                                let totalQty = 0;
                                route.destinations?.forEach(d => {
                                    d.items?.forEach(i => {
                                        if (!routeItems[i.productId]) {
                                            routeItems[i.productId] = { name: i.name, qty: 0, unit: i.unit };
                                        }
                                        routeItems[i.productId].qty += i.quantity;
                                        totalQty += i.quantity;
                                    });
                                });
                                const itemsArray = Object.values(routeItems);
                                const currentUsersForLookup = localUsers.length > 0 ? localUsers : (users || []);
                                const assignedUser = currentUsersForLookup.find(u => u.id === route.assignedTo);

                                return (
                                    <div className="space-y-4">
                                        <button
                                            onClick={() => setSelectedRouteId(null)}
                                            className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-200 w-fit"
                                        >
                                            <ArrowLeft size={18} />
                                            <span className="font-medium text-sm">Back to List</span>
                                        </button>

                                        <div id={`loading-slip-${route.id}`} className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 overflow-hidden max-w-2xl mx-auto">
                                            {/* Detailed Header */}
                                            <div className="p-8 border-b border-gray-100 bg-gray-50/50 print-header">
                                                <div className="flex justify-between items-start mb-6">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-xl font-bold shrink-0 shadow-lg shadow-indigo-200">
                                                            {getInitials(assignedUser?.name || 'Unassigned')}
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-1">
                                                                Route #{(() => {
                                                                    const match = route.title.match(/(?:Route|Rt) ?#(\d+)/);
                                                                    return match ? match[1] : route.id.slice(-6).toUpperCase();
                                                                })()}
                                                            </div>
                                                            <h3 className="font-bold text-gray-900 text-xl md:text-2xl leading-tight">
                                                                {assignedUser?.name || route.assignedTo || 'Unassigned'}
                                                            </h3>
                                                            <p className="text-gray-500 text-sm mt-1">{format(new Date(), 'EEEE, MMMM do, yyyy')}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="text-2xl md:text-3xl font-bold text-gray-900">{route.destinations?.length || 0}</div>
                                                        <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">Stops</div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-6 p-4 bg-white rounded-xl border border-gray-100 shadow-sm print-stats-widget">
                                                    <div className="flex-1">
                                                        <div className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Total Items</div>
                                                        <div className="text-lg md:text-xl font-bold text-indigo-600 flex items-center gap-2">
                                                            <Box size={20} />
                                                            {totalQty}
                                                        </div>
                                                    </div>
                                                    <div className="w-px h-10 bg-gray-100" />
                                                    <div className="flex-1">
                                                        <div className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Vehicle</div>
                                                        <div className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                                            <Truck size={16} />
                                                            Standard Van
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Detailed List */}
                                            <div className="p-0">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50 border-b border-gray-100">
                                                        <tr className="text-xs text-gray-500 font-bold text-left">
                                                            <th className="px-8 py-4 font-bold uppercase tracking-wider">Item Details</th>
                                                            <th className="px-8 py-4 text-center font-bold uppercase tracking-wider w-32">Unit</th>
                                                            <th className="px-8 py-4 text-right font-bold uppercase tracking-wider w-32">Quantity</th>
                                                            <th className="px-8 py-4 text-center font-bold uppercase tracking-wider w-24">Check</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-50">
                                                        {itemsArray.map((item, idx) => (
                                                            <tr key={idx} className="hover:bg-indigo-50/10 transition-colors">
                                                                <td className="px-8 py-4 font-semibold text-gray-900 text-base">
                                                                    {item.name}
                                                                </td>
                                                                <td className="px-8 py-4 text-center">
                                                                    <span className="text-xs text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded inline-block">
                                                                        {item.unit}
                                                                    </span>
                                                                </td>
                                                                <td className="px-8 py-4 text-right">
                                                                    <span className="text-lg font-bold text-gray-900 block">{item.qty}</span>
                                                                </td>
                                                                <td className="px-8 py-4 text-center">
                                                                    <div className="w-6 h-6 rounded border-2 border-gray-200 mx-auto" />
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Actions */}
                                            <div className="p-6 bg-gray-50 border-t border-gray-100 no-print flex gap-4">
                                                <button
                                                    onClick={() => handleDownloadSlip(route.id, `${assignedUser?.name || 'Route'} - ${route.title}`)}
                                                    className="flex-1 py-3 px-6 bg-brand text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 hover:bg-brand-hover hover:shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                                >
                                                    <Download size={18} />
                                                    <span>{t('warehouse.printSlip', 'Download Loading Slip')}</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()
                        ) : (
                            /* LIST VIEW */
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                                    <h3 className="font-semibold text-gray-900">{t('warehouse.routesList', 'Route Manifests')}</h3>
                                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                                        {routes.length} {t('warehouse.routes', 'Routes')}
                                    </span>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {routes.map(route => {
                                        const currentUsersForLookup = localUsers.length > 0 ? localUsers : (users || []);
                                        const assignedUser = currentUsersForLookup.find(u => u.id === route.assignedTo);
                                        let totalQty = 0;
                                        route.destinations?.forEach(d => {
                                            d.items?.forEach(i => totalQty += i.quantity);
                                        });

                                        return (
                                            <button
                                                key={route.id}
                                                onClick={() => setSelectedRouteId(route.id)}
                                                className="w-full flex items-center gap-4 px-6 py-5 text-left hover:bg-gray-50 transition-colors group"
                                            >
                                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 font-bold text-sm shrink-0 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                                                    {getInitials(assignedUser?.name || 'Unassigned')}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h4 className="font-bold text-gray-900 truncate">
                                                            {assignedUser?.name || route.assignedTo || 'Unassigned'}
                                                        </h4>
                                                        <span className="text-[10px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                                                            #{(() => {
                                                                const match = route.title.match(/(?:Route|Rt) ?#(\d+)/);
                                                                return match ? match[1] : route.id.slice(-4);
                                                            })()}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-500 truncate">
                                                        {route.title || 'Untitled Route'}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-6 shrink-0">
                                                    <div className="text-center w-16 hidden md:block">
                                                        <div className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-0.5">Stops</div>
                                                        <div className="font-bold text-gray-900">{route.destinations?.length || 0}</div>
                                                    </div>
                                                    <div className="text-center w-16 hidden md:block">
                                                        <div className="text-xs text-gray-400 font-medium uppercase tracking-wider mb-0.5">Items</div>
                                                        <div className="font-bold text-indigo-600">{totalQty}</div>
                                                    </div>
                                                    <ChevronRight size={18} className="text-gray-300 group-hover:text-indigo-600 transition-colors" />
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 3. INVENTORY STATUS (Full Catalog) */}
                {activeTab === 'INVENTORY' && (
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                            <h3 className="font-semibold text-gray-900">{t('warehouse.inventoryStatus') || "Inventory Status"}</h3>
                            <div className="flex gap-2">
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1.5 uppercase tracking-wider">
                                    <CheckCircle2 size={12} /> {products.filter(p => p.inStock).length} {t('products.inStock', 'In Stock')}
                                </span>
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100 flex items-center gap-1.5 uppercase tracking-wider">
                                    <AlertCircle size={12} /> {products.filter(p => !p.inStock).length} {t('warehouse.lowOutStock', 'Low/Out')}
                                </span>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">
                                        <th className="px-6 py-4">{t('products.form.name', 'Product Name')}</th>
                                        <th className="px-6 py-4">{t('products.form.category', 'Category')}</th>
                                        <th className="px-6 py-4 text-center">{t('products.form.quantity', 'Qty')}</th>
                                        <th className="px-6 py-4 text-right">{t('products.form.price', 'Price')}</th>
                                        <th className="px-6 py-4 text-center">{t('products.form.inStock', 'Status')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {products.map(product => (
                                        <tr key={product.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                                {product.name}
                                                <div className="text-[10px] text-gray-400 font-normal">{product.sku || 'No SKU'}</div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                                    {product.category}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-center font-medium text-gray-900">
                                                {product.quantity || 0}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-900 text-right font-mono">
                                                ${product.price.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {product.inStock ? (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
                                                        <CheckCircle2 size={12} /> In Stock
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full">
                                                        <AlertCircle size={12} /> Out of Stock
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
