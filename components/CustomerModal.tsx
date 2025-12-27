import React, { useState, useEffect } from 'react';
import { X, Plus, Check, Building2 } from 'lucide-react';
import { Customer } from '../types';
import { useTranslation } from 'react-i18next';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';

const COLOR_MAP: Record<string, { bg: string, text: string, base: string }> = {
    slate: { bg: '#f1f5f9', text: '#475569', base: '#64748b' },
    red: { bg: '#fee2e2', text: '#dc2626', base: '#ef4444' },
    orange: { bg: '#ffedd5', text: '#ea580c', base: '#f97316' },
    amber: { bg: '#fef3c7', text: '#d97706', base: '#f59e0b' },
    yellow: { bg: '#fef9c3', text: '#ca8a04', base: '#eab308' },
    lime: { bg: '#ecfccb', text: '#65a30d', base: '#84cc16' },
    green: { bg: '#dcfce7', text: '#16a34a', base: '#22c55e' },
    emerald: { bg: '#d1fae5', text: '#059669', base: '#10b981' },
    teal: { bg: '#ccfbf1', text: '#0d9488', base: '#14b8a6' },
    cyan: { bg: '#cffafe', text: '#0891b2', base: '#06b6d4' },
    sky: { bg: '#e0f2fe', text: '#0284c7', base: '#0ea5e9' },
    blue: { bg: '#dbeafe', text: '#2563eb', base: '#3b82f6' },
    indigo: { bg: '#e0e7ff', text: '#4f46e5', base: '#6366f1' },
    violet: { bg: '#ede9fe', text: '#7c3aed', base: '#8b5cf6' },
    purple: { bg: '#f3e8ff', text: '#9333ea', base: '#a855f7' },
    fuchsia: { bg: '#fae8ff', text: '#c026d3', base: '#d946ef' },
    pink: { bg: '#fce7f3', text: '#db2777', base: '#ec4899' },
    rose: { bg: '#ffe4e6', text: '#e11d48', base: '#f43f5e' },
};

const AVAILABLE_COLORS = Object.keys(COLOR_MAP);

interface CustomerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (customer: Omit<Customer, 'id'> | Customer) => void;
    initialData?: Customer | null;
}

const CustomerModal: React.FC<CustomerModalProps> = ({ isOpen, onClose, onSave, initialData }) => {
    const { t } = useTranslation();
    const [form, setForm] = useState<Partial<Customer>>({ color: 'blue' });

    // Confirmation State
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        variant: ModalVariant;
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', variant: 'warning', onConfirm: () => { } });

    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                setForm({ ...initialData });
            } else {
                setForm({ color: 'blue' });
            }
        }
    }, [isOpen, initialData]);

    const hasUnsavedChanges = () => {
        if (initialData) {
            // Edit Mode Check
            if (form.name !== initialData.name) return true;
            if ((form.address || '') !== (initialData.address || '')) return true;
            if ((form.city || '') !== (initialData.city || '')) return true;
            if ((form.region || '') !== (initialData.region || '')) return true;
            if ((form.contactName || '') !== (initialData.contactName || '')) return true;
            if ((form.phone1 || '') !== (initialData.phone1 || '')) return true;
            if ((form.phone2 || '') !== (initialData.phone2 || '')) return true;
            if ((form.geoLocation || '') !== (initialData.geoLocation || '')) return true;
            if (form.color !== initialData.color) return true;
        } else {
            // New Customer Check
            // Check if any field has been touched/entered (except default color)
            if (form.name?.trim()) return true;
            if (form.address?.trim()) return true;
            if (form.city?.trim()) return true;
            if (form.region?.trim()) return true;
            if (form.contactName?.trim()) return true;
            if (form.phone1?.trim()) return true;
            if (form.phone2?.trim()) return true;
            if (form.geoLocation?.trim()) return true;
            if (form.color !== 'blue') return true;
        }
        return false;
    };

    const handleClose = () => {
        if (hasUnsavedChanges()) {
            setConfirmModal({
                isOpen: true,
                title: t('common.unsavedChanges'),
                message: t('common.confirmDiscard'),
                variant: 'warning',
                onConfirm: () => {
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    onClose();
                }
            });
        } else {
            onClose();
        }
    };

    const handleChange = (field: keyof Customer, value: string) => {
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (form.name?.trim()) {
            const cleanData: any = {
                name: form.name.trim(),
                color: form.color || 'blue'
            };

            if (initialData) {
                cleanData.id = initialData.id;
            }

            if (form.address?.trim()) cleanData.address = form.address.trim();
            if (form.city?.trim()) cleanData.city = form.city.trim();
            if (form.region?.trim()) cleanData.region = form.region.trim();
            if (form.contactName?.trim()) cleanData.contactName = form.contactName.trim();
            if (form.phone1?.trim()) cleanData.phone1 = form.phone1.trim();
            if (form.phone2?.trim()) cleanData.phone2 = form.phone2.trim();
            if (form.phone3?.trim()) cleanData.phone3 = form.phone3.trim();
            if (form.geoLocation?.trim()) cleanData.geoLocation = form.geoLocation.trim();

            onSave(cleanData);
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-sm p-0 md:p-4">
            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                variant={confirmModal.variant}
                confirmLabel={t('common.discard')}
            />
            <div className="bg-white w-full h-full md:h-auto md:max-h-[90vh] md:max-w-2xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-up-mobile md:animate-scale-in">
                <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-100 shrink-0 bg-gray-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <Building2 className="text-indigo-600" size={24} />
                            {initialData ? t('customerManagement.editing') : t('customerManagement.addNew')}
                        </h2>
                        <p className="text-xs text-gray-500 mt-1">{t('customerManagement.form.fillDetails', 'Fill in the information below')}</p>
                    </div>
                    <button onClick={handleClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-12 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.name')}</label>
                            <input
                                type="text"
                                value={form.name || ''}
                                onChange={(e) => handleChange('name', e.target.value)}
                                placeholder={t('customerManagement.form.namePlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="md:col-span-12 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.address')}</label>
                            <input
                                type="text"
                                value={form.address || ''}
                                onChange={(e) => handleChange('address', e.target.value)}
                                placeholder={t('customerManagement.form.addressPlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>

                        <div className="md:col-span-6 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.city')}</label>
                            <input
                                type="text"
                                value={form.city || ''}
                                onChange={(e) => handleChange('city', e.target.value)}
                                placeholder={t('customerManagement.form.cityPlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>
                        <div className="md:col-span-6 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.region')}</label>
                            <input
                                type="text"
                                value={form.region || ''}
                                onChange={(e) => handleChange('region', e.target.value)}
                                placeholder={t('customerManagement.form.regionPlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>

                        <div className="md:col-span-6 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.contactName')}</label>
                            <input
                                type="text"
                                value={form.contactName || ''}
                                onChange={(e) => handleChange('contactName', e.target.value)}
                                placeholder={t('customerManagement.form.contactNamePlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>
                        <div className="md:col-span-6 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.geoLocation')}</label>
                            <input
                                type="text"
                                value={form.geoLocation || ''}
                                onChange={(e) => handleChange('geoLocation', e.target.value)}
                                placeholder={t('customerManagement.form.geoLocationPlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>

                        <div className="md:col-span-6 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.phone1')}</label>
                            <input
                                type="text"
                                value={form.phone1 || ''}
                                onChange={(e) => handleChange('phone1', e.target.value)}
                                placeholder={t('customerManagement.form.phonePlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>
                        <div className="md:col-span-6 space-y-1">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.phone2')}</label>
                            <input
                                type="text"
                                value={form.phone2 || ''}
                                onChange={(e) => handleChange('phone2', e.target.value)}
                                placeholder={t('customerManagement.form.phonePlaceholder')}
                                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                            />
                        </div>

                        <div className="md:col-span-12 flex items-center gap-4 pt-2">
                            <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.labelColor')}</label>
                            <div className="flex items-center gap-2 p-1.5 border border-gray-200 rounded-lg bg-white">
                                <div className="w-5 h-5 rounded-full" style={{ backgroundColor: COLOR_MAP[form.color || 'blue']?.base || '#3b82f6' }} />
                                <select
                                    value={form.color}
                                    onChange={(e) => handleChange('color', e.target.value)}
                                    className="text-sm bg-transparent outline-none cursor-pointer w-24"
                                >
                                    {AVAILABLE_COLORS.map(c => (
                                        <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-gray-100 text-base pb-safe">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl font-bold hover:from-indigo-700 hover:to-indigo-800 transition-all flex items-center gap-2 shadow-lg shadow-indigo-100 active:scale-95"
                        >
                            {initialData ? <Check size={18} /> : <Plus size={18} />}
                            {initialData ? t('common.save') : t('customerManagement.addBtn')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CustomerModal;
