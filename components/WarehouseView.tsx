import React, { useState, useEffect } from 'react';
import { Package, Calendar, Loader2, RefreshCw, Printer, Truck, ClipboardList, AlertCircle, CheckCircle2, Box, Download } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { collection, query, where, getDocs, Timestamp, doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Route, DeliveryDestination, Product, User } from '../types';
import { ProductService } from '../services/productService';
import { getInitials } from '../utils';
import { PageHeader } from './PageHeader';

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
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [isLoading, setIsLoading] = useState(false);
    const [aggregatedItems, setAggregatedItems] = useState<AggregatedItem[]>([]);
    const [routes, setRoutes] = useState<Route[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [activeTab, setActiveTab] = useState<Tab>('PICKING');
    const [stats, setStats] = useState({ totalRoutes: 0, totalStops: 0, totalItems: 0 });

    useEffect(() => {
        loadData();
    }, [selectedDate]);

    const loadData = async () => {
        setIsLoading(true);
        try {
            await Promise.all([loadDailyManifest(), loadInventory()]);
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
            const start = new Date(selectedDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(selectedDate);
            end.setHours(23, 59, 59, 999);

            // Fetch routes for the day
            const q = query(
                collection(db, 'routes'),
                where('dueDate', '>=', Timestamp.fromDate(start)),
                where('dueDate', '<=', Timestamp.fromDate(end))
            );

            const snapshot = await getDocs(q);
            const fetchedRoutes = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Route));
            setRoutes(fetchedRoutes);

            // Aggregate Items
            const itemMap = new Map<string, AggregatedItem>();
            let stopCount = 0;
            let itemCount = 0;

            fetchedRoutes.forEach(route => {
                route.destinations?.forEach(dest => {
                    stopCount++;
                    dest.items?.forEach(item => {
                        itemCount++;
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
                totalItems: itemCount
            });

        } catch (error) {
            console.error("Failed to load warehouse manifest", error);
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
                }
            });

            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const margin = 10;
            const imgHeight = (canvas.height * (pdfWidth - 2 * margin)) / canvas.width;

            let heightLeft = imgHeight;
            let position = margin;

            // Add Header
            pdf.setFontSize(14);
            pdf.setTextColor(40, 40, 40);
            pdf.text(t('warehouse.loadingSlip') || 'Loading Slip', margin, margin);

            pdf.setFontSize(10);
            pdf.setTextColor(100, 100, 100);
            pdf.text(`${t('warehouse.generatedAt')}: ${new Date().toLocaleString()}`, margin, margin + 6);

            const imgData = canvas.toDataURL('image/png');

            //Ideally slips are small enough for one page.
            pdf.addImage(imgData, 'PNG', margin, position + 10, pdfWidth - 2 * margin, imgHeight);

            // Generate filename from title (e.g. "Route #251223.1" -> "loading-slip-Route-251223-1.pdf")
            const filenameSafe = title.split('|')[0].trim()
                .replace(/[^a-zA-Z0-9\s]/g, '') // Remove special chars keeping spaces
                .replace(/\s+/g, '-') // Replace spaces with dashes
                .replace(/-+/g, '-');

            pdf.save(`loading-slip-${filenameSafe || routeId}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert(t('common.error'));
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="space-y-4 md:space-y-6 animate-fadeIn p-4 md:p-6 max-w-7xl mx-auto">
            {/* Header */}
            <PageHeader
                title={
                    <div className="flex items-center gap-3">
                        <Package className="w-8 h-8 text-indigo-600" />
                        {t('warehouse.title')}
                    </div>
                }
                subtitle={t('warehouse.subtitle')}
                actions={
                    <div className="no-print flex items-center gap-3 bg-white p-1 rounded-xl shadow-sm border border-gray-200">
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="pl-9 pr-4 py-2 rounded-lg text-sm font-medium outline-none focus:text-indigo-600"
                            />
                        </div>
                        <div className="h-6 w-px bg-gray-200" />
                        <button
                            onClick={loadDailyManifest}
                            className="p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Refresh"
                        >
                            <RefreshCw size={18} className={isLoading ? "animate-spin" : ""} />
                        </button>
                        <button
                            onClick={handlePrint}
                            className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                            title="Print Manifest"
                        >
                            <Printer size={18} />
                        </button>
                    </div>
                }
                mobileActions={
                    // Reusing desktop actions for mobile as it fits well here (just date picker and buttons)
                    <div className="no-print w-full flex items-center justify-between gap-2 bg-white p-1 rounded-xl shadow-sm border border-gray-200">
                        <div className="relative flex-1">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-full pl-9 pr-2 py-2 rounded-lg text-sm font-medium outline-none focus:text-indigo-600 min-w-0"
                            />
                        </div>
                        <div className="flex shrink-0">
                            <button
                                onClick={loadDailyManifest}
                                className="p-2 text-gray-500 hover:text-indigo-600"
                            >
                                <RefreshCw size={18} />
                            </button>
                            <button
                                onClick={handlePrint}
                                className="p-2 text-indigo-600"
                            >
                                <Printer size={18} />
                            </button>
                        </div>
                    </div>
                }
            />

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('warehouse.pendingRoutes')}</p>
                    <p className="text-3xl md:text-4xl font-bold text-gray-900 mt-2">{stats.totalRoutes}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('warehouse.totalStops')}</p>
                    <p className="text-3xl md:text-4xl font-bold text-indigo-600 mt-2">{stats.totalStops}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wide">{t('warehouse.totalItems')}</p>
                    <p className="text-3xl md:text-4xl font-bold text-green-600 mt-2">{stats.totalItems}</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex p-1 bg-gray-100 rounded-xl mb-6 border border-gray-200">
                <button
                    onClick={() => setActiveTab('PICKING')}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${activeTab === 'PICKING' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <ClipboardList size={18} />
                    {t('warehouse.pickingManifest') || "Picking Manifest"}
                </button>
                <button
                    onClick={() => setActiveTab('LOADING')}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${activeTab === 'LOADING' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Truck size={18} />
                    {t('warehouse.loadingPlan') || "Loading Plan"}
                </button>
                <button
                    onClick={() => setActiveTab('INVENTORY')}
                    className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${activeTab === 'INVENTORY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                    <Box size={18} />
                    {t('warehouse.inventory') || "Inventory"}
                </button>
            </div>

            {/* TAB CONTENT */}

            {/* 1. PICKING MANIFEST (Aggregated) */}
            {activeTab === 'PICKING' && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                        <h3 className="font-semibold text-gray-900">{t('warehouse.consolidatedList')}</h3>
                        <span className="text-xs font-medium text-gray-500 bg-white px-2 py-1 rounded border border-gray-200">
                            {selectedDate}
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
                        <div className="bg-white p-12 rounded-2xl border border-gray-200 text-center">
                            <Truck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">{t('warehouse.noRoutes') || "No active routes found for this date."}</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {routes.map(route => {
                                // Consolidate items for THIS route
                                const routeItems: Record<string, { name: string, qty: number, unit: string }> = {};
                                route.destinations?.forEach(d => {
                                    d.items?.forEach(i => {
                                        if (!routeItems[i.productId]) {
                                            routeItems[i.productId] = { name: i.name, qty: 0, unit: i.unit };
                                        }
                                        routeItems[i.productId].qty += i.quantity;
                                    });
                                });
                                const itemsArray = Object.values(routeItems);

                                return (
                                    <div key={route.id} id={`loading-slip-${route.id}`} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                                        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-start">
                                            <div>
                                                <div className="font-bold text-gray-900 line-clamp-1">{route.title}</div>
                                                <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                                    <Truck size={12} />
                                                    {users?.find(u => u.id === route.assignedTo)?.name || route.assignedTo || 'Unassigned'}
                                                    <span>•</span>
                                                    <span>{route.destinations?.length || 0} Stops</span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                            </div>
                                        </div>
                                        <div className="p-0 flex-1">
                                            {itemsArray.length === 0 ? (
                                                <div className="p-4 text-sm text-gray-400 italic text-center">No items to load</div>
                                            ) : (
                                                <table className="w-full text-sm">
                                                    <tbody className="divide-y divide-gray-50">
                                                        {itemsArray.map((item, idx) => (
                                                            <tr key={idx} className="hover:bg-gray-50">
                                                                <td className="px-4 py-2 text-gray-700">{item.name}</td>
                                                                <td className="px-4 py-2 text-right font-medium text-gray-900 w-20">
                                                                    {item.qty} <span className="text-[10px] text-gray-400 font-normal">{item.unit}</span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            )}
                                        </div>
                                        <div className="p-3 bg-gray-50 border-t border-gray-100 text-center no-print">
                                            <button
                                                onClick={() => handleDownloadSlip(route.id, route.title)}
                                                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center justify-center gap-1 w-full"
                                            >
                                                <Download size={12} /> {t('warehouse.printSlip', 'Download Loading Slip')}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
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
                            <span className="text-xs font-medium px-2 py-1 rounded bg-green-100 text-green-700 flex items-center gap-1">
                                <CheckCircle2 size={12} /> {products.filter(p => p.inStock).length} In Stock
                            </span>
                            <span className="text-xs font-medium px-2 py-1 rounded bg-red-100 text-red-700 flex items-center gap-1">
                                <AlertCircle size={12} /> {products.filter(p => !p.inStock).length} Low/Out
                            </span>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-50/50">
                                    <th className="px-6 py-4">Product Name</th>
                                    <th className="px-6 py-4">Category</th>
                                    <th className="px-6 py-4 text-center">Qty</th>
                                    <th className="px-6 py-4 text-right">Price</th>
                                    <th className="px-6 py-4 text-center">Status</th>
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
    );
}
