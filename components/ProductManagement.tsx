import React, { useState, useEffect } from 'react';
import { Package, Plus, Trash2, Edit2, Archive, ShoppingBag, Loader2, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { ProductService } from '../services/productService';
import { Toast } from './Toast';
import { useTranslation } from 'react-i18next';

export function ProductManagement() {
    const { t } = useTranslation();
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [formData, setFormData] = useState<Partial<Product>>({
        name: '',
        sku: '',
        price: 0,
        unit: 'pcs',
        category: 'General',
        inStock: true
    });

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        try {
            setIsLoading(true);
            const data = await ProductService.getAll();
            setProducts(data);
        } catch (err) {
            showToast('Failed to load products', 'error');
        } finally {
            setIsLoading(false);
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

    const handleSeed = async () => {
        if (!confirm(t('products.confirmSeed', 'This will add 5 demo candy products. Continue?'))) return;
        try {
            setIsLoading(true);
            await ProductService.seedCandies();
            await loadProducts();
            showToast(t('products.seedSuccess', 'Candies added!'), 'success');
        } catch (err) {
            console.error(err);
            showToast(t('products.seedError', 'Seeding failed'), 'error');
        } finally {
            setIsLoading(false);
        }
    }

    const resetForm = () => {
        setEditingProduct(null);
        setFormData({ name: '', sku: '', price: 0, unit: 'pcs', category: 'General', inStock: true });
    };

    const openEdit = (p: Product) => {
        setEditingProduct(p);
        setFormData({ ...p });
        setShowModal(true);
    };

    return (
        <div className="space-y-6 animate-fadeIn">
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent flex items-center gap-2">
                        <Package className="w-8 h-8 text-indigo-600" />
                        {t('products.title')}
                    </h2>
                    <p className="text-gray-500 mt-1">{t('products.subtitle')}</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => { resetForm(); setShowModal(true); }}
                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 font-medium"
                    >
                        <Plus className="w-5 h-5" />
                        {t('products.add')}
                    </button>
                </div>
            </div>

            {/* Grid */}
            {isLoading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                </div>
            ) : products.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                    <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">{t('products.noProducts')}</p>
                    <button onClick={handleSeed} className="text-indigo-600 hover:underline mt-2">{t('products.generateDemo')}</button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {products.map((product) => (
                        <div key={product.id} className="group bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 relative overflow-hidden">
                            <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-br opacity-10 rounded-bl-full transition-transform group-hover:scale-110 
                    ${product.category === 'Candy' ? 'from-pink-500 to-rose-500' : 'from-indigo-500 to-blue-500'}`} />

                            <div className="flex justify-between items-start mb-4 relative z-10">
                                <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-2xl">
                                    {product.category === 'Candy' ? '🍬' : '📦'}
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => openEdit(product)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button onClick={() => handleDelete(product.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="relative z-10">
                                <h3 className="font-bold text-gray-900 text-lg mb-1 truncate">{product.name}</h3>
                                <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
                                    <span className="bg-gray-100 px-2 py-1 rounded-md">{product.sku || 'No SKU'}</span>
                                    <span>•</span>
                                    <span>{product.category}</span>
                                </div>

                                <div className="flex justify-between items-end border-t border-gray-50 pt-4">
                                    <div>
                                        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">{t('products.form.price')}</p>
                                        <p className="font-bold text-indigo-600 text-lg">
                                            ${product.price.toFixed(2)} <span className="text-sm text-gray-400 font-normal">/ {product.unit}</span>
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Qty: <span className="font-medium text-gray-800">{product.quantity || 0}</span>
                                        </p>
                                    </div>
                                    <div className={`px-2 py-1 rounded-md text-xs font-bold ${product.inStock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl p-8 animate-scaleIn">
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
                                        placeholder="e.g. Galactic Gummies"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('products.form.sku')}</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={formData.sku}
                                        onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                        placeholder="CDY-001"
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
                                    {t('products.form.inStock')}
                                </label>
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-6 py-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors font-medium"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 font-medium flex items-center gap-2"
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
