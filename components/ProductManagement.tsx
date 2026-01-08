import React, { useState, useEffect } from 'react';
import { Package, Plus, Trash2, Edit2, Archive, ShoppingBag, Loader2, Sparkles, Search, Filter, ArrowUpDown, ChevronDown, X } from 'lucide-react';
import { Product } from '../types';
import { ProductService } from '../services/productService';
import { Toast } from './Toast';
import { useTranslation } from 'react-i18next';
import { PageHeader } from './PageHeader';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';

export function ProductManagement() {
    const { t, i18n } = useTranslation();
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Pagination State
    const [lastVisible, setLastVisible] = useState<any>(null);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [totalCount, setTotalCount] = useState(0);

    // Filter & Sort State
    const [searchTerm, setSearchTerm] = useState('');
    // Note: With server-side pagination, these filters only apply to ALREADY LOADED items.
    // For full server-side filtering, we would need to update the query in ProductService.
    // For now, we filter the loaded list.
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [stockFilter, setStockFilter] = useState<'ALL' | 'IN_STOCK' | 'OUT_OF_STOCK'>('ALL');
    const [sortBy, setSortBy] = useState<'name' | 'price' | 'quantity'>('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    // Form State
    const [formData, setFormData] = useState<Partial<Product>>({
        name: '',
        sku: '',
        price: 0,
        unit: 'pcs',
        category: 'General',
        inStock: true
    });

    // Confirmation State
    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
        variant: ModalVariant;
        onConfirm: () => void;
    }>({ isOpen: false, title: '', message: '', variant: 'warning', onConfirm: () => { } });

    useEffect(() => {
        fetchTotalCount();
    }, []);

    const fetchTotalCount = async () => {
        const count = await ProductService.getTotalCount();
        setTotalCount(count);
    };

    const loadProducts = async (isLoadMore = false) => {
        try {
            if (isLoadMore) {
                setIsLoadingMore(true);
            } else {
                setIsLoading(true);
            }

            // MODE 1: Search takes precedence
            if (searchTerm.trim().length > 0) {
                // If searching, we skip pagination for now and just fetch 'matches'
                if (isLoadMore) {
                    // Search doesn't implementation pagination in this iteration
                    setIsLoadingMore(false);
                    return;
                }
                const results = await ProductService.searchProducts(searchTerm);
                setProducts(results);
                setHasMore(false); // Disable load more during search for simplicity
            }
            // MODE 2: Standard Browsing
            else {
                // If it's a fresh load (filtering/sorting change), reset cursor
                const cursor = isLoadMore ? lastVisible : null;

                const { products: newProducts, lastVisible: newLast } = await ProductService.getPaginated(cursor);

                if (isLoadMore) {
                    setProducts(prev => [...prev, ...newProducts]);
                } else {
                    setProducts(newProducts);
                }

                setLastVisible(newLast);
                setHasMore(newProducts.length === 20);
            }

        } catch (err) {
            showToast('Failed to load products', 'error');
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    };

    // Debounce Search
    useEffect(() => {
        const timer = setTimeout(() => {
            loadProducts();
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handleLoadMore = () => {
        if (!isLoadingMore && hasMore) {
            loadProducts(true);
        }
    };

    const showToast = (message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name || !formData.price) return;

        setIsSubmitting(true);
        try {
            if (editingProduct) {
                await ProductService.update(editingProduct.id, formData);
                showToast(t('products.updateSuccess', 'Product updated successfully'), 'success');
            } else {
                await ProductService.add(formData as any);
                showToast(t('products.createSuccess', 'Product created successfully'), 'success');
            }
            setShowModal(false);
            resetForm();
            loadProducts();
        } catch (err) {
            console.error(err);
            showToast(t('common.error', 'Operation failed'), 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm(t('products.confirmDelete'))) return;
        try {
            await ProductService.delete(id);
            showToast(t('products.deleteSuccess', 'Product deleted'), 'success');
            loadProducts();
        } catch (err) {
            console.error(err);
            showToast(t('common.error'), 'error');
        }
    };


    const resetForm = () => {
        setEditingProduct(null);
        setFormData({ name: '', sku: '', price: 0, unit: 'pcs', category: 'General', inStock: true });
    };

    const openEdit = (p: Product) => {
        setEditingProduct(p);
        setFormData({ ...p });
        setShowModal(true);
    };

    const hasUnsavedChanges = () => {
        if (editingProduct) {
            if (formData.name !== editingProduct.name) return true;
            if ((formData.sku || '') !== (editingProduct.sku || '')) return true;
            if (formData.price !== editingProduct.price) return true;
            if (formData.unit !== editingProduct.unit) return true;
            if (formData.category !== editingProduct.category) return true;
            if (formData.inStock !== editingProduct.inStock) return true;
        } else {
            // New Product Check
            // Check if critical fields (name, price) or typical optional fields have content
            // Default unit is 'pcs', default category 'General', default inStock true.
            if (formData.name !== '') return true;
            if (formData.sku !== '') return true;
            if (formData.price !== 0) return true;
            if (formData.unit !== 'pcs') return true;
            if (formData.category !== 'General') return true;
            // inStock defaults to true, so check if false? user could toggle it.
            if (formData.inStock !== true) return true;
        }
        return false;
    };

    const handleCancel = () => {
        if (hasUnsavedChanges()) {
            setConfirmModal({
                isOpen: true,
                title: t('common.unsavedChanges'),
                message: t('common.confirmDiscard'),
                variant: 'warning',
                onConfirm: () => {
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    setShowModal(false);
                    // Reset happens when modal closes or opens usually, but let's be safe if needed
                    // Actually resetForm is called on submit, or when opening new.
                    // If we just close, next time we openEdit or New, it resets.
                    resetForm();
                }
            });
        } else {
            setShowModal(false);
            resetForm();
        }
    };

    // Derived State
    const categories = Array.from(new Set(products.map(p => p.category))).sort();

    const filteredProducts = products
        .filter(p => {
            // We still keep client side filtering for category/stock even on searched results
            const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;
            const matchesStock = stockFilter === 'ALL' ||
                (stockFilter === 'IN_STOCK' && p.inStock) ||
                (stockFilter === 'OUT_OF_STOCK' && !p.inStock);
            return matchesCategory && matchesStock;
        })
        .sort((a, b) => {
            let comparison = 0;
            if (sortBy === 'name') comparison = (a.name || '').trim().localeCompare((b.name || '').trim(), i18n.language);
            if (sortBy === 'price') comparison = a.price - b.price;
            if (sortBy === 'quantity') comparison = (a.quantity || 0) - (b.quantity || 0);
            return sortOrder === 'asc' ? comparison : -comparison;
        });

    return (
        <div className="page-container space-y-4 md:space-y-6 animate-fadeIn">
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                variant={confirmModal.variant}
                confirmLabel={t('common.discard')}
            />

            {/* Header */}
            <PageHeader
                title={
                    <div className="flex items-center gap-2">
                        <Package className="w-8 h-8 text-brand" />
                        <span className="bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                            {t('products.title')}
                        </span>
                        {totalCount > 0 && (
                            <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full font-medium">
                                {t('products.totalProducts')}: {totalCount}
                            </span>
                        )}
                    </div>
                }
                subtitle={t('products.subtitle')}
                actions={
                    <button
                        onClick={() => { resetForm(); setShowModal(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors shadow-sm hover:shadow-md font-medium"
                    >
                        <Plus className="w-5 h-5" />
                        {t('products.add')}
                    </button>
                }
                mobileActions={
                    <button
                        onClick={() => { resetForm(); setShowModal(true); }}
                        className="flex items-center justify-center gap-2 px-4 py-2 bg-brand text-white rounded-lg hover:bg-brand-hover transition-colors shadow-sm hover:shadow-md font-medium w-full"
                    >
                        <Plus className="w-5 h-5" />
                        {t('products.add')}
                    </button>
                }
            />

            {/* Filters */}
            <div className="flex flex-col xl:flex-row gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex-1 relative min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        data-testid="search-input"
                        placeholder={t('products.search')}
                        className="w-full pl-10 pr-10 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none text-sm transition-all"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide items-center">
                    <div className="flex items-center gap-2 px-3 border-r border-gray-100 pr-4 mr-2 h-full">
                        <Filter className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:inline">{t('filters.title', 'Filter')}</span>
                    </div>

                    <select
                        value={categoryFilter}
                        data-testid="category-filter"
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
                    >
                        <option value="ALL">{t('products.filter.allCategories')}</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>

                    <select
                        value={stockFilter}
                        data-testid="stock-filter"
                        onChange={(e) => setStockFilter(e.target.value as any)}
                        className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
                    >
                        <option value="ALL">{t('products.filter.allStock')}</option>
                        <option value="IN_STOCK">{t('products.form.inStock')}</option>
                        <option value="OUT_OF_STOCK">{t('products.form.outOfStock')}</option>
                    </select>

                    <div className="flex items-center gap-2 px-3 border-l border-gray-100 mx-2 hidden md:flex h-full">
                        <Filter className="w-4 h-4 text-gray-400" />
                    </div>

                    <div className="relative">
                        <select
                            value={`${sortBy}-${sortOrder}`}
                            onChange={(e) => {
                                const [field, order] = e.target.value.split('-');
                                setSortBy(field as any);
                                setSortOrder(order as any);
                            }}
                            className="appearance-none pl-10 pr-8 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer hover:border-indigo-300 transition-colors min-w-[180px]"
                        >
                            <option value="name-asc">{t('products.sort.nameAsc')}</option>
                            <option value="name-desc">{t('products.sort.nameDesc')}</option>
                            <option value="price-asc">{t('products.sort.priceAsc')}</option>
                            <option value="price-desc">{t('products.sort.priceDesc')}</option>
                            <option value="quantity-asc">{t('products.sort.qtyAsc')}</option>
                            <option value="quantity-desc">{t('products.sort.qtyDesc')}</option>
                        </select>
                        <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                        <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" size={14} />
                    </div>

                    {(categoryFilter !== 'ALL' || stockFilter !== 'ALL' || searchTerm !== '') && (
                        <button
                            onClick={() => {
                                setSearchTerm('');
                                setCategoryFilter('ALL');
                                setStockFilter('ALL');
                                setSortBy('name');
                                setSortOrder('asc');
                            }}
                            className="text-xs text-gray-500 hover:text-red-600 font-medium px-2 py-1 rounded bg-gray-50 hover:bg-red-50 transition-colors whitespace-nowrap ml-2"
                        >
                            {t('common.clearFilters', 'Clear')}
                        </button>
                    )}
                </div>
            </div>

            {/* Grid */}
            {isLoading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-brand" />
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                    <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">{t('products.noProducts')}</p>
                </div>
            ) : (
                <>
                    {/* Desktop Table View */}
                    <div className="hidden md:block bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                        <th className="px-4 md:px-6 py-4">{t('products.form.name')}</th>
                                        <th className="px-4 md:px-6 py-4">{t('products.form.sku')}</th>
                                        <th className="px-4 md:px-6 py-4">{t('products.form.category')}</th>
                                        <th className="px-4 md:px-6 py-4 text-right">{t('products.form.price')}</th>
                                        <th className="px-4 md:px-6 py-4 text-center">{t('products.form.quantity', 'Qty')}</th>
                                        <th className="px-4 md:px-6 py-4 text-center">{t('products.form.inStock')}</th>
                                        <th className="px-4 md:px-6 py-4 text-right">{t('common.actions', 'Actions')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {filteredProducts.map((product) => (
                                        <tr key={product.id} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-4 md:px-6 py-3">
                                                <div className="font-medium text-gray-900">{product.name}</div>
                                            </td>
                                            <td className="px-4 md:px-6 py-3 text-sm text-gray-500 font-mono">{product.sku || '-'}</td>
                                            <td className="px-4 md:px-6 py-3 text-sm text-gray-600">
                                                <span className="bg-gray-100 px-2 py-1 rounded-md text-xs">{product.category}</span>
                                            </td>
                                            <td className="px-4 md:px-6 py-3 text-sm font-medium text-gray-900 text-right">
                                                ${product.price ? product.price.toFixed(2) : '0.00'} <span className="text-gray-400 text-xs font-normal">/ {product.unit}</span>
                                            </td>
                                            <td className="px-4 md:px-6 py-3 text-sm text-gray-600 text-center font-medium">
                                                {product.quantity || 0}
                                            </td>
                                            <td className="px-4 md:px-6 py-3 text-center">
                                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-block border ${product.inStock ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'}`}>
                                                    {product.inStock ? t('products.inStock', 'In Stock') : t('products.outOfStock', 'Out of Stock')}
                                                </span>
                                            </td>
                                            <td className="px-4 md:px-6 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        onClick={() => openEdit(product)}
                                                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                                        title={t('common.edit')}
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(product.id)}
                                                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                        title={t('common.delete')}
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mobile Card View */}
                    <div className="md:hidden space-y-4">
                        {filteredProducts.map((product) => (
                            <div key={product.id} className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm active:scale-[0.99] transition-transform">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-brand/10 text-brand rounded-2xl">
                                            <Package size={20} />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-900">{product.name}</h4>
                                            <p className="text-[10px] font-bold text-gray-400 font-mono tracking-widest">{product.sku || 'NO SKU'}</p>
                                        </div>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 border ${product.inStock ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${product.inStock ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                        {product.inStock ? 'Stock' : 'Out'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 mb-4">
                                    <div className="p-3 bg-gray-50 rounded-2xl">
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t('products.form.price')}</p>
                                        <p className="text-xs font-bold text-gray-700">${product.price ? product.price.toFixed(2) : '0.00'} <span className="text-[10px] text-gray-400 font-normal">/ {product.unit}</span></p>
                                    </div>
                                    <div className="p-3 bg-gray-50 rounded-2xl">
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t('products.form.quantity')}</p>
                                        <p className="text-xs font-bold text-gray-700">{product.quantity || 0} units</p>
                                    </div>
                                    <div className="col-span-2 p-3 bg-gray-50 rounded-2xl flex items-center justify-between">
                                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{t('products.form.category')}</p>
                                        <span className="text-[10px] font-bold px-2 py-0.5 bg-white rounded-md text-gray-600 shadow-sm border border-gray-100">{product.category}</span>
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    <button
                                        onClick={() => openEdit(product)}
                                        className="flex-1 py-3 text-xs font-bold text-gray-600 hover:text-brand bg-gray-50 hover:bg-brand/5 rounded-xl transition-all flex items-center justify-center gap-2"
                                    >
                                        <Edit2 size={14} />
                                        {t('common.edit')}
                                    </button>
                                    <button
                                        onClick={() => handleDelete(product.id)}
                                        className="py-3 px-4 text-gray-400 hover:text-red-600 bg-gray-50 hover:bg-red-50 rounded-xl transition-all flex items-center justify-center"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
            {/* Load More Button */}
            {hasMore && !isLoading && products.length > 0 && (
                <div className="flex justify-center py-4">
                    <button
                        onClick={handleLoadMore}
                        data-testid="load-more-btn"
                        disabled={isLoadingMore}
                        className="flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm disabled:opacity-50"
                    >
                        {isLoadingMore ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {t('common.loading', 'Loading...')}
                            </>
                        ) : (
                            <>
                                <ChevronDown className="w-4 h-4" />
                                {t('common.loadMore', 'Load More')}
                                <span className="text-xs font-normal opacity-70 ml-1">
                                    ({totalCount - products.length} {t('common.remaining', 'remaining')})
                                </span>
                            </>
                        )}
                    </button>
                </div>
            )}


            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl p-6 md:p-8 animate-scaleIn m-4">
                        <h3 className="text-xl font-bold mb-6 text-gray-900 border-b pb-4">
                            {editingProduct ? t('products.edit') : t('products.add')}
                        </h3>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.name')}</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g. Premium Paper"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.sku')}</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.sku}
                                        onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                        placeholder="OFF-001"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.category')}</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.price')}</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-2 text-gray-400">$</span>
                                        <input
                                            type="number"
                                            step="0.01"
                                            required
                                            className="w-full pl-8 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                                            value={formData.price}
                                            onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.quantity', 'Quantity')}</label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.quantity || 0}
                                        onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.unit')}</label>
                                    <select
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                        value={formData.unit}
                                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                    >
                                        <option value="pcs">{t('products.units.pcs')}</option>
                                        <option value="pack">{t('products.units.pack')}</option>
                                        <option value="box">{t('products.units.box')}</option>
                                        <option value="kg">{t('products.units.kg')}</option>
                                        <option value="bag">{t('products.units.bag')}</option>
                                        <option value="bar">{t('products.units.bar')}</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl my-2">
                                <input
                                    type="checkbox"
                                    id="inStock"
                                    className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
                                    checked={formData.inStock}
                                    onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                                />
                                <label htmlFor="inStock" className="text-sm font-medium text-gray-700 cursor-pointer select-none">
                                    {t('products.form.inStockLabel')}
                                </label>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors font-medium"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-6 py-2 bg-brand text-white rounded-xl hover:bg-brand-hover transition-colors shadow-lg shadow-indigo-200 font-medium flex items-center gap-2"
                                >
                                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                    {editingProduct ? t('products.form.save') : t('products.form.create')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
