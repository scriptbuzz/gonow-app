import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, FileJson, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Role } from '../types';

interface ExportDataProps {
    onShowAlert: (title: string, message: string, variant?: 'success' | 'danger' | 'warning' | 'info') => void;
}

const ExportData: React.FC<ExportDataProps> = ({ onShowAlert }) => {
    const { t } = useTranslation();
    const { userProfile } = useAuth();
    const [jsonLoading, setJsonLoading] = useState(false);
    const [csvLoading, setCsvLoading] = useState(false);
    const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');

    const [selectedExports, setSelectedExports] = useState({
        users: true,
        customers: true,
        routes: true,
        app_issues: true
    });

    const toggleExport = (key: keyof typeof selectedExports) => {
        setSelectedExports(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const getSelectedCollections = () => {
        return Object.entries(selectedExports)
            .filter(([, isSelected]) => isSelected)
            .map(([key]) => key);
    };

    const handleExportJSON = async () => {
        const collectionsToExport = getSelectedCollections();

        if (collectionsToExport.length === 0) {
            onShowAlert('Warning', 'Please select at least one data type to export.', 'warning');
            return;
        }

        setJsonLoading(true);
        try {
            const exportData: Record<string, any[]> = {};

            if (!userProfile?.tenantId) throw new Error("No Tenant ID found.");

            for (const colName of collectionsToExport) {
                const q = query(collection(db, colName), where('tenantId', '==', userProfile.tenantId));
                const snapshot = await getDocs(q);
                exportData[colName] = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
            }

            // Create JSON blob
            const jsonString = JSON.stringify(exportData, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });

            // Create download link
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const dateStr = new Date().toISOString().split('T')[0];
            link.download = `gonow_export_${dateStr}.json`;

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Revoke URL to free up memory
            URL.revokeObjectURL(url);

            onShowAlert('Success', t('settings.export.success'), 'success');
        } catch (error) {
            console.error('Export JSON failed:', error);
            onShowAlert('Error', t('settings.export.error'), 'danger');
        } finally {
            setJsonLoading(false);
        }
    };

    const convertToCSV = (data: any[]) => {
        if (!data || data.length === 0) return '';

        // Get all unique keys from all objects (essential for handling optional fields)
        const keys = Array.from(new Set(data.flatMap(obj => Object.keys(obj))));

        const header = keys.join(',') + '\n';

        const rows = data.map(obj => {
            return keys.map(key => {
                let value = obj[key] === undefined ? '' : obj[key];

                // Special handling for Phone fields to force text format in Excel (="value")
                // This prevents stripping leading zeros (e.g. 079...)
                if (typeof value === 'string' && (key.toLowerCase().includes('phone') || key.toLowerCase().includes('mobile'))) {
                    // Excel formula syntax to force text, then escape any internal quotes in the value
                    value = `="` + value.replace(/"/g, '""') + `"`;
                } else if (typeof value === 'object' && value !== null) {
                    // Handle objects/arrays by stringifying them
                    value = JSON.stringify(value).replace(/"/g, '""'); // Escape inner quotes
                } else if (typeof value === 'string') {
                    // Escape quotes for regular string values
                    value = value.replace(/"/g, '""');
                }

                // Wrap the final value in quotes if it contains commas, newlines, or is an Excel formula
                // This ensures proper CSV formatting and Excel formula interpretation
                if (typeof value === 'string' && (value.includes(',') || value.includes('\n') || value.includes('"') || value.startsWith('='))) {
                    return `"${value}"`;
                }
                return value; // For simple values, no need for extra quotes
            }).join(',');
        }).join('\n');

        return header + rows;
    };

    const handleExportCSV = async () => {
        const collectionsToExport = getSelectedCollections();

        if (collectionsToExport.length === 0) {
            onShowAlert('Warning', 'Please select at least one data type to export.', 'warning');
            return;
        }

        setCsvLoading(true);
        try {
            let successCount = 0;
            const dateStr = new Date().toISOString().split('T')[0];

            if (!userProfile?.tenantId) throw new Error("No Tenant ID found.");

            for (const colName of collectionsToExport) {
                const q = query(collection(db, colName), where('tenantId', '==', userProfile.tenantId));
                const snapshot = await getDocs(q);
                const data = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                if (data.length > 0) {
                    const csvString = convertToCSV(data);
                    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });

                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `gonow_${colName}_${dateStr}.csv`;

                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                    successCount++;

                    // Small delay to prevent browser from blocking multiple downloads
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }

            if (successCount > 0) {
                onShowAlert('Success', t('settings.export.successCSV', { count: successCount }), 'success');
            } else {
                onShowAlert('Info', 'No data found to export.', 'info');
            }

        } catch (error) {
            console.error('Export CSV failed:', error);
            onShowAlert('Error', t('settings.export.error'), 'danger');
        } finally {
            setCsvLoading(false);
        }
    };

    // Permission Guard
    if (userProfile?.role !== Role.ADMINISTRATOR && userProfile?.role !== Role.MANAGER && userProfile?.role !== Role.SUPER_ADMIN) {
        return null;
    }

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <Download size={20} className="text-brand" />
                    {t('settings.export.title')}
                </h2>
            </div>

            <div className="p-5">
                {/* 1. Header & Description */}
                <div className="mb-4">
                    <p className="text-sm text-gray-500 max-w-3xl leading-relaxed">
                        {t('settings.export.description')}
                    </p>
                </div>

                {/* 2. Selection & Format Row */}
                <div className="flex flex-col md:flex-row gap-6 md:gap-12 mb-6">
                    {/* Data Selection */}
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            {t('common.selectData') || 'Select Data'}
                        </label>
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={() => toggleExport('users')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all duration-200 ${selectedExports.users
                                    ? 'bg-brand/10 border-brand/20 text-brand shadow-sm'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${selectedExports.users ? 'bg-brand border-brand' : 'border-gray-300 bg-white'
                                    }`}>
                                    {selectedExports.users && <CheckCircle size={8} className="text-white" />}
                                </div>
                                {t('settings.export.users')}
                            </button>

                            <button
                                onClick={() => toggleExport('customers')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all duration-200 ${selectedExports.customers
                                    ? 'bg-brand/10 border-brand/20 text-brand shadow-sm'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${selectedExports.customers ? 'bg-brand border-brand' : 'border-gray-300 bg-white'
                                    }`}>
                                    {selectedExports.customers && <CheckCircle size={8} className="text-white" />}
                                </div>
                                {t('settings.export.customers')}
                            </button>

                            <button
                                onClick={() => toggleExport('routes')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all duration-200 ${selectedExports.routes
                                    ? 'bg-brand/10 border-brand/20 text-brand shadow-sm'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${selectedExports.routes ? 'bg-brand border-brand' : 'border-gray-300 bg-white'
                                    }`}>
                                    {selectedExports.routes && <CheckCircle size={8} className="text-white" />}
                                </div>
                                {t('settings.export.routes')}
                            </button>

                            <button
                                onClick={() => toggleExport('app_issues')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all duration-200 ${selectedExports.app_issues
                                    ? 'bg-brand/10 border-brand/20 text-brand shadow-sm'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${selectedExports.app_issues ? 'bg-brand border-brand' : 'border-gray-300 bg-white'
                                    }`}>
                                    {selectedExports.app_issues && <CheckCircle size={8} className="text-white" />}
                                </div>
                                {t('settings.export.issues')}
                            </button>
                        </div>
                    </div>

                    {/* Format Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            {t('settings.export.selectFormat') || 'Select Format'}
                        </label>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setExportFormat('json')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-200 ${exportFormat === 'json'
                                    ? 'bg-brand/10 border-brand/20 ring-1 ring-brand/20'
                                    : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${exportFormat === 'json' ? 'border-brand' : 'border-gray-300'}`}>
                                    {exportFormat === 'json' && <div className="w-2 h-2 rounded-full bg-brand" />}
                                </div>
                                <div className="text-sm font-medium text-gray-900">JSON</div>
                            </button>

                            <button
                                onClick={() => setExportFormat('csv')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-200 ${exportFormat === 'csv'
                                    ? 'bg-brand/10 border-brand/20 ring-1 ring-brand/20'
                                    : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                    }`}
                            >
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${exportFormat === 'csv' ? 'border-brand' : 'border-gray-300'}`}>
                                    {exportFormat === 'csv' && <div className="w-2 h-2 rounded-full bg-brand" />}
                                </div>
                                <div className="text-sm font-medium text-gray-900">CSV</div>
                            </button>
                        </div>
                    </div>
                </div>

                {/* 3. Action Button */}
                <div className="flex justify-end">
                    <button
                        onClick={exportFormat === 'json' ? handleExportJSON : handleExportCSV}
                        disabled={jsonLoading || csvLoading}
                        className="flex items-center justify-center gap-2 bg-brand hover:bg-brand-hover text-white py-2.5 px-6 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-indigo-100 w-full md:w-auto"
                    >
                        {jsonLoading || csvLoading ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>{t('settings.export.exporting')}</span>
                            </>
                        ) : (
                            <>
                                <Download size={18} />
                                <span>{t('settings.export.exportButton') || 'Export Data'}</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>

    );
};

export default ExportData;
