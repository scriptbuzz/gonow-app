
import React, { useState, useMemo, useEffect } from 'react';
import { Customer, Role, User } from '../types';
import { Plus, Trash2, Edit2, Check, Building2, MapPin, Phone, Globe, User as UserIcon, ArrowUpDown, ChevronDown, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import CustomerModal from './CustomerModal';
import { PageHeader } from './PageHeader';
import { CustomerService } from '../services/customerService';
import { Toast } from './Toast';
import { SearchInput } from './SearchInput';
import LoadingSpinner from './UI/LoadingSpinner';
import RefreshButton from './UI/RefreshButton';

interface CustomerManagementProps {
  // Legacy props - can be optional or ignored as we fetch internally now
  customers?: Customer[];
  currentUser: User | null;
  onAdd?: (customer: Omit<Customer, 'id'>) => void;
  onUpdate?: (customer: Customer) => void;
  onDelete?: (id: string) => void;
  onCreateRoute: (customerIds: string[]) => void;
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

type SortOption = 'nameAsc' | 'nameDesc';

const CustomerManagement: React.FC<CustomerManagementProps> = ({
  currentUser,
  onCreateRoute
}) => {
  const { t, i18n } = useTranslation();

  // Data State
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState<any>(null);

  // UI State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomers, setSelectedCustomers] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Search & Sort State
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('nameAsc');

  const isManager = currentUser?.role === Role.MANAGER || currentUser?.role === Role.ADMINISTRATOR;
  const canView = isManager || currentUser?.role === Role.EMPLOYEE;

  // Initial Load
  useEffect(() => {
    // Debounce search
    const timer = setTimeout(() => {
      loadCustomers();
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchTotalCount = async () => {
    const count = await CustomerService.getTotalCount();
    setTotalCount(count);
  };

  useEffect(() => {
    fetchTotalCount();
  }, []);

  const loadCustomers = async (isLoadMore = false) => {
    try {
      if (isLoadMore) setIsLoadingMore(true);
      else setIsLoading(true);

      if (searchTerm.trim()) {
        // Search Mode
        if (isLoadMore) {
          // Simple search doesn't support pagination in this MVP
          setIsLoadingMore(false);
          return;
        }
        const results = await CustomerService.searchCustomers(searchTerm);
        setCustomers(results);
        setHasMore(false);
      } else {
        // Pagination Mode
        const cursor = isLoadMore ? lastVisible : null;
        const { customers: newCusts, lastVisible: newLast } = await CustomerService.getPaginated(cursor);

        if (isLoadMore) {
          setCustomers(prev => [...prev, ...newCusts]);
        } else {
          setCustomers(newCusts);
        }
        setLastVisible(newLast);
        setHasMore(newCusts.length === 20);
      }
    } catch (error) {
      console.error("Failed to load customers", error);
      showToast('Error loading customers', 'error');
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore) {
      loadCustomers(true);
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleAddClick = () => {
    setEditingCustomer(null);
    setIsModalOpen(true);
  };

  const handleEditClick = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsModalOpen(true);
  };

  const handleSave = async (data: Omit<Customer, 'id'> | Customer) => {
    try {
      if ('id' in data) {
        await CustomerService.update(data.id, data);
        showToast(t('common.updateSuccess', 'Customer updated'), 'success');
      } else {
        await CustomerService.add(data);
        showToast(t('common.createSuccess', 'Customer created'), 'success');
      }
      setIsModalOpen(false);
      loadCustomers(); // Reload to refresh list
      fetchTotalCount(); // Refresh count
    } catch (error) {
      console.error("Save failed", error);
      showToast(t('common.error'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('common.confirmDelete'))) return;
    try {
      await CustomerService.delete(id);
      showToast(t('common.deleteSuccess', 'Customer deleted'), 'success');
      loadCustomers(); // Reload
      fetchTotalCount(); // Refresh count
    } catch (error) {
      console.error("Delete failed", error);
      showToast(t('common.error'), 'error');
    }
  };

  const toggleSelection = (id: string) => {
    const newSelection = new Set(selectedCustomers);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedCustomers(newSelection);
  };

  const handleCreateRouteFromSelection = () => {
    onCreateRoute(Array.from(selectedCustomers));
    setSelectedCustomers(new Set());
  };

  // Sorting - Applied Client Side to the loaded page for now
  // Ideally we sort in Firestore but that requires complex index for each field
  const displayedCustomers = useMemo(() => {
    let result = [...customers];
    result.sort((a, b) => {
      const nameA = (a.name || '').trim();
      const nameB = (b.name || '').trim();
      if (sortOption === 'nameAsc') return nameA.localeCompare(nameB, i18n.language);
      if (sortOption === 'nameDesc') return nameB.localeCompare(nameA, i18n.language);
      return 0;
    });
    return result;
  }, [customers, sortOption]);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400">
        <Building2 size={48} className="mb-4 opacity-20" />
        <p>{t('customerManagement.onlyManagers')}</p>
      </div>
    );
  }

  return (
    <div className="page-container animate-fade-in relative pb-24">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <PageHeader
        title={
          <div className="flex items-center gap-3">
            <Building2 className="w-8 h-8 text-brand" />
            {t('customerManagement.title')}
            {totalCount > 0 && <span className="text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full font-medium">{t('appStatus.totalCustomers')}: {totalCount}</span>}
          </div>
        }
        subtitle={t('customerManagement.subtitle')}
        actions={
          isManager && (
            <div className="flex items-center gap-2">
              <RefreshButton
                onClick={loadCustomers}
                isLoading={isLoading}
                variant="outline"
              />
              <button
                onClick={handleAddClick}
                className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors shadow-sm hover:shadow-md"
              >
                <Plus size={18} /> {t('customerManagement.addNew')}
              </button>
            </div>
          )
        }
        mobileActions={
          isManager && (
            <div className="flex items-center gap-2 w-full">
              <RefreshButton
                onClick={loadCustomers}
                isLoading={isLoading}
                variant="outline"
                className="flex-1"
              />
              <button
                onClick={handleAddClick}
                className="bg-brand hover:bg-brand-hover text-white p-2 rounded-lg flex items-center justify-center gap-2 text-sm font-medium flex-1 transition-colors shadow-sm"
              >
                <Plus size={18} /> {t('customerManagement.addNew')}
              </button>
            </div>
          )
        }
      />

      {/* Search and Sort Controls */}
      <div className="flex flex-col md:flex-row gap-4 mb-6 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="relative flex-1">
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder={t('customerManagement.searchPlaceholder')}
            className=""
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full md:w-auto">
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="appearance-none pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all cursor-pointer text-sm font-medium text-gray-700 w-full md:w-48"
            >
              <option value="nameAsc">{t('customerManagement.sort.nameAsc')}</option>
              <option value="nameDesc">{t('customerManagement.sort.nameDesc')}</option>
            </select>
            <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
          </div>

          {(sortOption !== 'nameAsc' || searchTerm !== '') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSortOption('nameAsc');
              }}
              className="text-xs text-gray-500 hover:text-red-600 font-medium px-2 py-1 rounded bg-gray-50 hover:bg-red-50 transition-colors whitespace-nowrap ml-2"
            >
              {t('common.clearFilters', 'Clear')}
            </button>
          )}
        </div>
      </div>

      {/* List Customers */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="md" color="text-brand" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Table Header (Desktop) */}
          <div className="hidden md:flex items-center gap-3 px-3 py-2 bg-gray-50/80 border-b border-gray-200 rounded-t-lg text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            <div className="w-4 shrink-0"></div> {/* Checkbox spacer */}
            <div className="w-8 shrink-0"></div> {/* Icon spacer */}

            <div className="flex-1 flex items-center gap-4">
              <div className="flex-1">{t('customerManagement.headers.name')}</div>
              <div className="w-32 lg:w-48">{t('customerManagement.headers.contact')}</div>
              <div className="w-32 lg:w-48">{t('customerManagement.headers.location')}</div>
              <div className="w-28 lg:w-40">{t('customerManagement.headers.phone')}</div>
            </div>

            {isManager && <div className="w-16 text-center">{t('customerManagement.headers.actions')}</div>}
          </div>

          {displayedCustomers.map((customer) => (
            <div
              key={customer.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm hover:border-gray-300 transition-all overflow-hidden group"
            >
              <div className="p-2 md:p-3 flex items-center gap-3">
                <div className="shrink-0 flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedCustomers.has(customer.id)}
                    onChange={() => toggleSelection(customer.id)}
                    className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                </div>

                <div className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center shadow-sm" style={{ backgroundColor: COLOR_MAP[customer.color]?.bg || '#f3f4f6', color: COLOR_MAP[customer.color]?.text || '#4b5563' }}>
                  <Building2 size={16} />
                </div>

                <div className="flex-1 min-w-0 flex items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4
                        className={`font-semibold text-gray-900 text-sm truncate ${i18n.language === 'ar' ? 'text-left md:text-start' : ''}`}
                        dir="auto"
                      >
                        {customer.name}
                      </h4>
                      {customer.geoLocation && (
                        <a href={customer.geoLocation} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-600" title={t('customerManagement.viewMap')}>
                          <Globe size={12} />
                        </a>
                      )}
                    </div>
                    {(customer.contactName || customer.phone1) && (
                      <div className="text-xs text-gray-500 truncate md:hidden">
                        {[customer.contactName, customer.phone1].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </div>

                  <div className="hidden md:flex items-center gap-6 text-sm text-gray-500">
                    {customer.contactName && (
                      <div className="flex items-center gap-1.5 w-32 lg:w-48 truncate" title={customer.contactName}>
                        <UserIcon size={14} className="shrink-0 text-gray-400" />
                        <span className="truncate">{customer.contactName}</span>
                      </div>
                    )}

                    {(customer.city || customer.region) && (
                      <div className="flex items-center gap-1.5 w-32 lg:w-48 truncate">
                        <MapPin size={14} className="shrink-0 text-gray-400" />
                        <span className="truncate">
                          {[customer.city, customer.region].filter(Boolean).join(', ')}
                        </span>
                      </div>
                    )}

                    {customer.phone1 && (
                      <div className="flex items-center gap-1.5 w-28 lg:w-40 truncate">
                        <Phone size={14} className="shrink-0 text-gray-400" />
                        <span className="truncate">{customer.phone1}</span>
                      </div>
                    )}
                  </div>
                </div>

                {isManager && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleEditClick(customer)}
                      className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      title={t('customerManagement.editTooltip')}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(customer.id)}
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

          {customers.length === 0 && (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300 text-gray-400">
              <p>{t('customerManagement.noCustomers')}</p>
              <p className="text-sm">{t('customerManagement.addFirst')}</p>
            </div>
          )}
        </div>
      )}

      {/* Load More Button */}
      {hasMore && !isLoading && customers.length > 0 && (
        <div className="flex justify-center mt-6">
          <button
            onClick={handleLoadMore}
            disabled={isLoadingMore}
            className="flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm disabled:opacity-50"
          >
            {isLoadingMore ? (
              <>
                <LoadingSpinner size="sm" color="text-brand" />
                <span className="ml-2">{t('common.loading', 'Loading...')}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                {t('common.loadMore', 'Load More')}
                <span className="text-xs font-normal opacity-70 ml-1">
                  ({totalCount - customers.length} {t('common.remaining', 'remaining')})
                </span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Floating Action Bar for Selection */}
      {selectedCustomers.size > 0 && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-xl border border-gray-200 p-2 flex items-center gap-4 animate-slide-up z-50">
          <div className="pl-4 text-sm font-medium text-gray-700">
            {selectedCustomers.size} {t('customerManagement.selected')}
          </div>
          <button
            onClick={handleCreateRouteFromSelection}
            className="bg-brand hover:bg-brand-hover text-white px-4 py-2 rounded-full font-medium transition-all flex items-center gap-2 shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
          >
            <Plus size={18} />
            {t('customerManagement.createRoute')}
          </button>
        </div>
      )}

      <CustomerModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
        }}
        onSave={handleSave}
        initialData={editingCustomer}
      />
    </div>
  );
};

export default CustomerManagement;
