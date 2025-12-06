
import React, { useState, useMemo } from 'react';
import { TaskCategory, Role, User } from '../types';
import { Plus, Trash2, Edit2, X, Check, Building2, MapPin, Phone, Globe, User as UserIcon, Search, ArrowUpDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CustomerModal from './CustomerModal';

interface CategoryManagementProps {
  categories: TaskCategory[];
  currentUser: User;
  onAdd: (category: Omit<TaskCategory, 'id'>) => void;
  onUpdate: (category: TaskCategory) => void;
  onDelete: (id: string) => void;
  onCreateTask: (customerIds: string[]) => void;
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

type SortOption = 'nameAsc' | 'nameDesc' | 'newest' | 'oldest';

const CategoryManagement: React.FC<CategoryManagementProps> = ({
  categories,
  currentUser,
  onAdd,
  onUpdate,
  onDelete,
  onCreateTask
}) => {
  const { t, i18n } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TaskCategory | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  // Search and Sort State
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('nameAsc');

  const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR;
  const canView = isManager || currentUser.role === Role.EMPLOYEE;

  const filteredAndSortedCategories = useMemo(() => {
    let result = [...categories];

    // Filter
    if (searchTerm.trim()) {
      const lowerTerm = searchTerm.toLowerCase();
      result = result.filter(cat =>
        cat.name.toLowerCase().includes(lowerTerm) ||
        cat.contactName?.toLowerCase().includes(lowerTerm) ||
        cat.city?.toLowerCase().includes(lowerTerm) ||
        cat.region?.toLowerCase().includes(lowerTerm) ||
        cat.phone1?.includes(lowerTerm)
      );
    }

    // Sort
    result.sort((a, b) => {
      switch (sortOption) {
        case 'nameAsc':
          return a.name.localeCompare(b.name);
        case 'nameDesc':
          return b.name.localeCompare(a.name);
        case 'newest':
          // Assuming higher ID or later position in array implies newer if no createdAt
          // Ideally we'd have a createdAt field. For now, we can reverse original order if IDs are time-based or just rely on array order
          return -1; // Placeholder if no date field, or implement if createdAt exists
        case 'oldest':
          return 1;
        default:
          return 0;
      }
    });

    return result;
  }, [categories, searchTerm, sortOption]);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <Building2 size={48} className="mb-4 opacity-20" />
        <p>{t('customerManagement.onlyManagers')}</p>
      </div>
    );
  }

  const handleAddClick = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (category: TaskCategory) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const handleSave = (data: Omit<TaskCategory, 'id'> | TaskCategory) => {
    if ('id' in data) {
      onUpdate(data as TaskCategory);
    } else {
      onAdd(data);
    }
    setIsModalOpen(false);
  };

  const toggleSelection = (id: string) => {
    const newSelection = new Set(selectedCategories);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedCategories(newSelection);
  };

  const handleCreateTaskFromSelection = () => {
    onCreateTask(Array.from(selectedCategories));
    setSelectedCategories(new Set());
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto animate-fade-in relative pb-24">
      <div className="mb-6 md:mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">{t('customerManagement.title')}</h2>
          <p className="text-sm md:text-base text-gray-500">{t('customerManagement.subtitle')}</p>
        </div>
        {isManager && (
          <button
            onClick={handleAddClick}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-md shadow-indigo-100"
          >
            <Plus size={18} /> {t('customerManagement.addNew')}
          </button>
        )}
      </div>



      {/* Search and Sort Controls */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder={t('customerManagement.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="appearance-none pl-10 pr-8 py-2.5 rounded-xl border border-gray-200 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all cursor-pointer text-sm font-medium text-gray-700"
            >
              <option value="nameAsc">{t('customerManagement.sort.nameAsc')}</option>
              <option value="nameDesc">{t('customerManagement.sort.nameDesc')}</option>
              <option value="newest">{t('customerManagement.sort.newest')}</option>
              <option value="oldest">{t('customerManagement.sort.oldest')}</option>
            </select>
            <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          </div>
        </div>
      </div>

      {/* List Categories */}
      <div className="space-y-4">
        {filteredAndSortedCategories.map((category) => (
          <div
            key={category.id}
            className="bg-white rounded-lg border border-gray-200 shadow-sm hover:border-gray-300 transition-all overflow-hidden group"
          >
            <div className="p-2 md:p-3 flex items-center gap-3">
              <div className="shrink-0 flex items-center">
                <input
                  type="checkbox"
                  checked={selectedCategories.has(category.id)}
                  onChange={() => toggleSelection(category.id)}
                  className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>

              <div className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center shadow-sm" style={{ backgroundColor: COLOR_MAP[category.color]?.bg || '#f3f4f6', color: COLOR_MAP[category.color]?.text || '#4b5563' }}>
                <Building2 size={16} />
              </div>

              <div className="flex-1 min-w-0 flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4
                      className={`font-semibold text-gray-900 text-sm truncate ${i18n.language === 'ar' ? 'text-left md:text-start' : ''}`}
                      dir="auto"
                    >
                      {category.name}
                    </h4>
                    {category.geoLocation && (
                      <a href={category.geoLocation} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-600" title={t('customerManagement.viewMap')}>
                        <Globe size={12} />
                      </a>
                    )}
                  </div>
                  {(category.contactName || category.phone1) && (
                    <div className="text-xs text-gray-500 truncate md:hidden">
                      {[category.contactName, category.phone1].filter(Boolean).join(' • ')}
                    </div>
                  )}
                </div>

                <div className="hidden md:flex items-center gap-6 text-sm text-gray-500">
                  {category.contactName && (
                    <div className="flex items-center gap-1.5 w-32 truncate" title={category.contactName}>
                      <UserIcon size={14} className="shrink-0 text-gray-400" />
                      <span className="truncate">{category.contactName}</span>
                    </div>
                  )}

                  {(category.city || category.region) && (
                    <div className="flex items-center gap-1.5 w-32 truncate">
                      <MapPin size={14} className="shrink-0 text-gray-400" />
                      <span className="truncate">
                        {[category.city, category.region].filter(Boolean).join(', ')}
                      </span>
                    </div>
                  )}

                  {category.phone1 && (
                    <div className="flex items-center gap-1.5 w-28 truncate">
                      <Phone size={14} className="shrink-0 text-gray-400" />
                      <span className="truncate">{category.phone1}</span>
                    </div>
                  )}
                </div>
              </div>

              {isManager && (
                <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    onClick={() => handleEditClick(category)}
                    className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title={t('customerManagement.editTooltip')}
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(category.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title={t('customerManagement.deleteTooltip')}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {categories.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300 text-gray-400">
            <p>{t('customerManagement.noCustomers')}</p>
            <p className="text-sm">{t('customerManagement.addFirst')}</p>
          </div>
        )}
      </div>

      {/* Floating Action Bar for Selection */}
      {selectedCategories.size > 0 && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-xl border border-gray-200 p-2 flex items-center gap-4 animate-slide-up z-50">
          <div className="pl-4 text-sm font-medium text-gray-700">
            {selectedCategories.size} {t('customerManagement.selected')}
          </div>
          <button
            onClick={handleCreateTaskFromSelection}
            className="bg-indigo-600 text-white px-4 py-2 rounded-full font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-200"
          >
            <Plus size={18} />
            {t('customerManagement.createTask')}
          </button>
        </div>
      )}

      <CustomerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
        initialData={editingCategory}
      />
    </div>
  );
};

export default CategoryManagement;
