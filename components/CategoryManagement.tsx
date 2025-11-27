
import React, { useState } from 'react';
import { TaskCategory, Role, User } from '../types';
import { Plus, Trash2, Edit2, X, Check, Building2, MapPin, Phone, Globe, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface CategoryManagementProps {
  categories: TaskCategory[];
  currentUser: User;
  onAdd: (category: Omit<TaskCategory, 'id'>) => void;
  onUpdate: (category: TaskCategory) => void;
  onDelete: (id: string) => void;
}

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

const CustomerFormFields = ({
  form,
  onChange
}: {
  form: Partial<TaskCategory>,
  onChange: (field: keyof TaskCategory, value: string) => void
}) => {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4">
      <div className="md:col-span-4 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.name')}</label>
        <input
          type="text"
          value={form.name || ''}
          onChange={(e) => onChange('name', e.target.value)}
          placeholder={t('customerManagement.form.namePlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
          required
          autoFocus={!form.name}
        />
      </div>
      <div className="md:col-span-4 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.address')}</label>
        <input
          type="text"
          value={form.address || ''}
          onChange={(e) => onChange('address', e.target.value)}
          placeholder={t('customerManagement.form.addressPlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>
      <div className="md:col-span-2 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.city')}</label>
        <input
          type="text"
          value={form.city || ''}
          onChange={(e) => onChange('city', e.target.value)}
          placeholder={t('customerManagement.form.cityPlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>
      <div className="md:col-span-2 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.region')}</label>
        <input
          type="text"
          value={form.region || ''}
          onChange={(e) => onChange('region', e.target.value)}
          placeholder={t('customerManagement.form.regionPlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>

      {/* Row 2 */}
      <div className="md:col-span-3 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.contactName')}</label>
        <input
          type="text"
          value={form.contactName || ''}
          onChange={(e) => onChange('contactName', e.target.value)}
          placeholder={t('customerManagement.form.contactNamePlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>
      <div className="md:col-span-3 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.phone1')}</label>
        <input
          type="text"
          value={form.phone1 || ''}
          onChange={(e) => onChange('phone1', e.target.value)}
          placeholder={t('customerManagement.form.phonePlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>
      <div className="md:col-span-3 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.phone2')}</label>
        <input
          type="text"
          value={form.phone2 || ''}
          onChange={(e) => onChange('phone2', e.target.value)}
          placeholder={t('customerManagement.form.phonePlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>
      <div className="md:col-span-3 space-y-1">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.geoLocation')}</label>
        <input
          type="text"
          value={form.geoLocation || ''}
          onChange={(e) => onChange('geoLocation', e.target.value)}
          placeholder={t('customerManagement.form.geoLocationPlaceholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
        />
      </div>
      {/* Hidden Phone 3 for now or add if needed, fitting grid */}

      {/* Color Picker */}
      <div className="md:col-span-12 flex items-center gap-4 pt-2">
        <label className="text-xs font-medium text-gray-500">{t('customerManagement.form.labelColor')}</label>
        <div className="flex items-center gap-2 p-1.5 border border-gray-200 rounded-lg bg-white">
          <div className="w-5 h-5 rounded-full" style={{ backgroundColor: COLOR_MAP[form.color || 'blue']?.base || '#3b82f6' }} />
          <select
            value={form.color}
            onChange={(e) => onChange('color', e.target.value)}
            className="text-sm bg-transparent outline-none cursor-pointer w-24"
          >
            {AVAILABLE_COLORS.map(c => (
              <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};

const CategoryManagement: React.FC<CategoryManagementProps> = ({
  categories,
  currentUser,
  onAdd,
  onUpdate,
  onDelete
}) => {
  const { t } = useTranslation();
  const [isEditing, setIsEditing] = useState<string | null>(null);

  // Edit State
  const [editForm, setEditForm] = useState<Partial<TaskCategory>>({});

  // Add State
  const [newForm, setNewForm] = useState<Partial<TaskCategory>>({ color: 'blue' });

  const isManager = currentUser.role === Role.MANAGER;

  if (!isManager) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <Building2 size={48} className="mb-4 opacity-20" />
        <p>{t('customerManagement.onlyManagers')}</p>
      </div>
    );
  }

  const handleAddChange = (field: keyof TaskCategory, value: string) => {
    setNewForm(prev => ({ ...prev, [field]: value }));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newForm.name?.trim()) {
      const cleanData: any = {
        name: newForm.name.trim(),
        color: newForm.color || 'blue'
      };

      if (newForm.address?.trim()) cleanData.address = newForm.address.trim();
      if (newForm.city?.trim()) cleanData.city = newForm.city.trim();
      if (newForm.region?.trim()) cleanData.region = newForm.region.trim();
      if (newForm.contactName?.trim()) cleanData.contactName = newForm.contactName.trim();
      if (newForm.phone1?.trim()) cleanData.phone1 = newForm.phone1.trim();
      if (newForm.phone2?.trim()) cleanData.phone2 = newForm.phone2.trim();
      if (newForm.phone3?.trim()) cleanData.phone3 = newForm.phone3.trim();
      if (newForm.geoLocation?.trim()) cleanData.geoLocation = newForm.geoLocation.trim();

      onAdd(cleanData);
      setNewForm({ color: 'blue' });
    }
  };

  const startEdit = (category: TaskCategory) => {
    setIsEditing(category.id);
    setEditForm({ ...category });
  };

  const handleEditChange = (field: keyof TaskCategory, value: string) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const cancelEdit = () => {
    setIsEditing(null);
    setEditForm({});
  };

  const saveEdit = (id: string) => {
    if (editForm.name?.trim()) {
      const cleanData: any = {
        id,
        name: editForm.name.trim(),
        color: editForm.color || 'blue'
      };

      if (editForm.address?.trim()) cleanData.address = editForm.address.trim();
      if (editForm.city?.trim()) cleanData.city = editForm.city.trim();
      if (editForm.region?.trim()) cleanData.region = editForm.region.trim();
      if (editForm.contactName?.trim()) cleanData.contactName = editForm.contactName.trim();
      if (editForm.phone1?.trim()) cleanData.phone1 = editForm.phone1.trim();
      if (editForm.phone2?.trim()) cleanData.phone2 = editForm.phone2.trim();
      if (editForm.phone3?.trim()) cleanData.phone3 = editForm.phone3.trim();
      if (editForm.geoLocation?.trim()) cleanData.geoLocation = editForm.geoLocation.trim();

      onUpdate(cleanData as TaskCategory);
      setIsEditing(null);
    }
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto animate-fade-in">
      <div className="mb-6 md:mb-8">
        <h2 className="text-xl md:text-2xl font-bold text-gray-900">{t('customerManagement.title')}</h2>
        <p className="text-sm md:text-base text-gray-500">{t('customerManagement.subtitle')}</p>
      </div>

      {/* Add New Category */}
      <div className="bg-white p-4 md:p-6 rounded-xl border border-gray-200 shadow-sm mb-8">
        <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Plus size={16} className="text-indigo-600" /> {t('customerManagement.addNew')}
        </h3>
        <form onSubmit={handleAdd} className="space-y-4">
          <CustomerFormFields form={newForm} onChange={handleAddChange} />

          <div className="flex justify-end pt-2 border-t border-gray-50 mt-4">
            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-md shadow-indigo-100"
            >
              <Plus size={18} /> {t('customerManagement.addBtn')}
            </button>
          </div>
        </form>
      </div>

      {/* List Categories */}
      <div className="space-y-4">
        {categories.map((category) => (
          <div
            key={category.id}
            className={`bg-white rounded-xl border transition-all overflow-hidden group ${isEditing === category.id ? 'border-indigo-500 shadow-md ring-1 ring-indigo-500' : 'border-gray-200 shadow-sm hover:border-gray-300'}`}
          >
            {isEditing === category.id ? (
              <div className="p-4 md:p-6 bg-indigo-50/30">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-semibold text-indigo-900">{t('customerManagement.editing')}</h4>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => saveEdit(category.id)}
                      className="flex items-center gap-1 px-3 py-1.5 text-white bg-green-600 hover:bg-green-700 rounded-lg text-sm font-medium transition-colors shadow-sm"
                    >
                      <Check size={16} /> {t('common.save')}
                    </button>
                    <button
                      onClick={cancelEdit}
                      className="flex items-center gap-1 px-3 py-1.5 text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-sm font-medium transition-colors"
                    >
                      <X size={16} /> {t('common.cancel')}
                    </button>
                  </div>
                </div>
                <CustomerFormFields form={editForm} onChange={handleEditChange} />
              </div>
            ) : (
              <div className="p-4 flex items-start gap-4">
                <div className="shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shadow-sm" style={{ backgroundColor: COLOR_MAP[category.color]?.bg || '#f3f4f6', color: COLOR_MAP[category.color]?.text || '#4b5563' }}>
                  <Building2 size={20} className="md:w-6 md:h-6" />
                </div>

                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4">
                  <div>
                    <h4 className="font-bold text-gray-900 text-base md:text-lg mb-1 truncate">{category.name}</h4>
                    <div className="space-y-1">
                      {category.contactName && (
                        <div className="flex items-center gap-2 text-sm text-gray-700 font-medium mb-1">
                          <UserIcon size={14} className="text-gray-400 shrink-0" />
                          {category.contactName}
                        </div>
                      )}
                      {category.address && (
                        <div className="flex items-start gap-2 text-sm text-gray-600">
                          <MapPin size={14} className="mt-0.5 text-gray-400 shrink-0" />
                          <span className="break-words">
                            {category.address}
                            {(category.city || category.region) && <br />}
                            {category.city}{category.city && category.region && ', '}{category.region}
                          </span>
                        </div>
                      )}
                      {category.geoLocation && (
                        <a href={category.geoLocation} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline mt-1">
                          <Globe size={12} /> {t('customerManagement.viewMap')}
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {(category.phone1 || category.phone2 || category.phone3) && (
                      <div className="text-sm text-gray-600">
                        <div className="flex items-center gap-2 text-xs font-medium text-gray-400 uppercase mb-1">
                          <Phone size={12} /> {t('customerManagement.contactNumbers')}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
                          {category.phone1 && <span>{category.phone1} <span className="text-gray-400 text-[10px]">{t('customerManagement.main')}</span></span>}
                          {category.phone2 && <span>{category.phone2}</span>}
                          {category.phone3 && <span>{category.phone3}</span>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity self-center ps-2 border-s border-gray-100">
                  <button
                    onClick={() => startEdit(category)}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title={t('customerManagement.editTooltip')}
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => onDelete(category.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title={t('customerManagement.deleteTooltip')}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {categories.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300 text-gray-400">
            <p>{t('customerManagement.noCustomers')}</p>
            <p className="text-sm">{t('customerManagement.addFirst')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CategoryManagement;
