import React from 'react';
import { RefreshCw } from 'lucide-react';

interface RefreshButtonProps {
    onClick: () => void;
    isLoading?: boolean;
    className?: string;
    variant?: 'ghost' | 'outline' | 'solid';
    label?: string;
}

const RefreshButton: React.FC<RefreshButtonProps> = ({
    onClick,
    isLoading = false,
    className = '',
    variant = 'ghost',
    label
}) => {
    const baseClasses = "flex items-center gap-2 px-3 py-2 rounded-xl transition-all active:scale-[0.98]";
    const variantClasses = {
        ghost: "bg-transparent text-gray-400 hover:text-indigo-600 hover:bg-indigo-50",
        outline: "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300",
        solid: "bg-brand text-white hover:bg-brand-hover shadow-lg shadow-indigo-100"
    };

    return (
        <button
            onClick={onClick}
            disabled={isLoading}
            className={`${baseClasses} ${variantClasses[variant]} ${className}`}
            title={label || "Refresh"}
        >
            <RefreshCw size={18} className={`${isLoading ? 'animate-spin text-indigo-500' : ''}`} />
            {label && <span className="text-sm font-bold">{label}</span>}
        </button>
    );
};

export default RefreshButton;
