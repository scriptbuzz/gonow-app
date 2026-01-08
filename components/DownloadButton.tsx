import React from 'react';
import { Download, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DownloadButtonProps {
    onClick: () => void;
    isLoading?: boolean;
    className?: string;
    variant?: 'icon' | 'labeled';
    title?: string;
    label?: string;
    loadingLabel?: string;
}

export const DownloadButton: React.FC<DownloadButtonProps> = ({
    onClick,
    isLoading = false,
    className = '',
    variant = 'labeled',
    title,
    label,
    loadingLabel
}) => {
    const { t } = useTranslation();
    const finalLabel = label || t('reporting.downloadPDF', 'Download PDF');
    const finalLoadingLabel = loadingLabel || t('reporting.generatingPDF', 'Generating PDF...');

    if (variant === 'icon') {
        return (
            <button
                onClick={onClick}
                disabled={isLoading}
                className={`p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed ${className}`}
                title={title || finalLabel}
                aria-label={title || finalLabel}
            >
                {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            </button>
        );
    }

    return (
        <button
            onClick={onClick}
            disabled={isLoading}
            className={`flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed ${className}`}
            title={title}
        >
            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            {isLoading ? finalLoadingLabel : finalLabel}
        </button>
    );
};
