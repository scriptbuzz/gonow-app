import React from 'react';
import { X, Save, Trash2, MapIcon, Zap } from 'lucide-react';

interface RouteEditorHeaderProps {
    t: (key: string, defaultValue?: string) => string;
    isNewRoute: boolean;
    isUploading: boolean;
    canSave: boolean;
    isManager: boolean;
    onClose: () => void;
    onSubmit: (e: React.FormEvent) => void;
    handleDeleteClick: (e: React.MouseEvent) => void;
    destinationsCount: number;
    optimizeRoute: () => Promise<void>;
    isOptimized?: boolean;
}

export const RouteEditorHeader: React.FC<RouteEditorHeaderProps> = ({
    t,
    isNewRoute,
    isUploading,
    canSave,
    isManager,
    onClose,
    onSubmit,
    handleDeleteClick,
    destinationsCount,
    optimizeRoute,
    isOptimized
}) => {
    return (
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-100 shrink-0 bg-white">
            <div className="flex items-center gap-4">
                <button
                    onClick={onClose}
                    className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
                    title={t('common.cancel', 'Cancel')}
                >
                    <X size={20} />
                </button>
                <div>
                    <h2 className="text-xl font-bold text-gray-900">
                        {isNewRoute ? t('routes.createTitle', 'Create New Route') : t('routes.editTitle', 'Edit Delivery Route')}
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                        {isNewRoute ? t('routes.newSubtitle', 'Add stops and assign a driver') : t('routes.editSubtitle', 'Manage destinations and status')}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3">
                {/* Optimization Button (Only if 2+ stops) */}
                {canSave && destinationsCount >= 2 && (
                    <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); optimizeRoute(); }}
                        className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-xl text-sm font-semibold border transition-all active:scale-95 shadow-sm ${isOptimized
                                ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 hover:bg-amber-100 border-amber-200'
                            }`}
                        title={isOptimized ? t('routes.optimization.optimizedButton', 'Optimized Route') : t('routes.optimize', 'Route Optimize')}
                    >
                        <Zap size={18} className={isOptimized ? "fill-emerald-500 text-emerald-500" : "fill-amber-500 text-amber-500"} />
                        <span className="hidden md:inline">{isOptimized ? t('routes.optimization.optimizedButton', 'Optimized Route') : t('routes.optimize', 'Route Optimize')}</span>
                    </button>
                )}

                {!isNewRoute && isManager && (
                    <button
                        onClick={handleDeleteClick}
                        className="p-2.5 text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-100"
                        title={t('common.delete', 'Delete')}
                    >
                        <Trash2 size={20} />
                    </button>
                )}

                {canSave && (
                    <button
                        onClick={onSubmit}
                        disabled={isUploading}
                        className="flex items-center gap-2 bg-brand hover:bg-brand-hover disabled:bg-indigo-300 text-white px-5 md:px-6 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-indigo-100 active:scale-95 disabled:active:scale-100"
                    >
                        {isUploading ? (
                            <span className="flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                {t('common.saving', 'Saving...')}
                            </span>
                        ) : (
                            <>
                                <Save size={18} />
                                <span>{isNewRoute ? t('common.create', 'Create') : t('common.save', 'Save Changes')}</span>
                            </>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
};
