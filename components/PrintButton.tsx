import React from 'react';
import { Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface PrintButtonProps {
    variant?: 'icon' | 'labeled';
    className?: string;
    onClick?: () => void;
    title?: string;
}

export const PrintButton: React.FC<PrintButtonProps> = ({
    variant = 'labeled',
    className = '',
    onClick,
    title
}) => {
    const { t } = useTranslation();

    const handlePrint = () => {
        if (onClick) {
            onClick();
        } else {
            window.print();
        }
    };

    if (variant === 'icon') {
        return (
            <button
                onClick={handlePrint}
                className={`p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${className}`}
                title={title || t('common.print', 'Print')}
                aria-label={t('common.print', 'Print')}
            >
                <Printer size={18} />
            </button>
        );
    }

    return (
        <button
            onClick={handlePrint}
            className={`flex items-center gap-2 bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-lg font-medium transition-all shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${className}`}
            title={title}
        >
            <Printer size={18} />
            {t('common.print', 'Print')}
        </button>
    );
};
