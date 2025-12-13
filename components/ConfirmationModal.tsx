import React from 'react';
import { AlertTriangle, X, Info, CheckCircle, AlertCircle } from 'lucide-react';

export type ModalVariant = 'danger' | 'warning' | 'info' | 'success';

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: ModalVariant;
    showCancel?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'info',
    showCancel = true,
}) => {
    if (!isOpen) return null;

    const getVariantStyles = () => {
        switch (variant) {
            case 'danger':
                return {
                    icon: <AlertTriangle size={24} />,
                    iconBg: 'bg-red-100 text-red-600',
                    button: 'bg-red-600 hover:bg-red-700 shadow-red-200'
                };
            case 'warning':
                return {
                    icon: <AlertTriangle size={24} />,
                    iconBg: 'bg-amber-100 text-amber-600',
                    button: 'bg-amber-600 hover:bg-amber-700 shadow-amber-200'
                };
            case 'success':
                return {
                    icon: <CheckCircle size={24} />,
                    iconBg: 'bg-green-100 text-green-600',
                    button: 'bg-green-600 hover:bg-green-700 shadow-green-200'
                };
            case 'info':
            default:
                return {
                    icon: <Info size={24} />,
                    iconBg: 'bg-indigo-100 text-indigo-600',
                    button: 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                };
        }
    };

    const styles = getVariantStyles();

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-scale-in">
                <div className="p-6">
                    <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-full shrink-0 ${styles.iconBg}`}>
                            {styles.icon}
                        </div>
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
                            <p className="text-gray-500 text-sm leading-relaxed">{message}</p>
                        </div>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="bg-gray-50 px-6 py-4 flex flex-wrap justify-end gap-3 border-t border-gray-100">
                    {showCancel && (
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            {cancelLabel}
                        </button>
                    )}
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`px-4 py-2 text-sm font-medium text-white rounded-lg shadow-sm transition-all transform active:scale-95 ${styles.button}`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmationModal;
