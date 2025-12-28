import React from 'react';
import { MapPin, MessageSquare, Trash2, X, Loader2, Camera, Lock, Box, CheckCircle, Circle, Plus, CheckSquare, Square } from 'lucide-react';
import { format } from 'date-fns';
import { DeliveryDestination, Customer, Product } from '../../types';
import { TAILWIND_COLORS } from '../../constants';

interface DestinationItemProps {
    index: number;
    dest: DeliveryDestination;
    customer: Customer | undefined;
    t: (key: string, defaultValue?: string) => string;
    canEditStatus: boolean;
    canEditDetails: boolean;
    enableCamera: boolean;
    blockUploads: boolean;
    pendingUploads: Record<string, { blob: Blob, previewUrl: string }[]>;
    isUploading: boolean;
    products: Product[];
    productInputs: Record<string, { productId: string, quantity: number }>;
    setProductInputs: React.Dispatch<React.SetStateAction<Record<string, { productId: string, quantity: number }>>>;
    handleDestinationCommentChange: (id: string, comment: string) => void;
    handleRemoveExistingPhoto: (destId: string, photoUrl: string) => void;
    handleRemovePendingPhoto: (destId: string, index: number) => void;
    handleCameraOpen: (destId: string) => void;
    handleToggleItemVerify: (destId: string, itemIndex: number) => void;
    handleRemoveItem: (destId: string, itemIndex: number) => void;
    handleAddItem: (destId: string) => void;
    handleRemoveDestination: (e: React.MouseEvent, id: string) => void;
    handleToggleDestination: (id: string) => void;
}

export const DestinationItem: React.FC<DestinationItemProps> = ({
    index,
    dest,
    customer,
    t,
    canEditStatus,
    canEditDetails,
    enableCamera,
    blockUploads,
    pendingUploads,
    isUploading,
    products,
    productInputs,
    setProductInputs,
    handleDestinationCommentChange,
    handleRemoveExistingPhoto,
    handleRemovePendingPhoto,
    handleCameraOpen,
    handleToggleItemVerify,
    handleRemoveItem,
    handleAddItem,
    handleRemoveDestination,
    handleToggleDestination
}) => {
    return (
        <div className={`p-4 rounded-xl border transition-all ${dest.isCompleted ? 'bg-gray-50 border-gray-100' : 'bg-white border-gray-200 shadow-sm'}`}>
            <div className="flex items-start gap-3">
                {/* Checkbox */}
                <button
                    type="button"
                    disabled={!canEditStatus}
                    onClick={() => handleToggleDestination(dest.id)}
                    className={`mt-1 shrink-0 transition-colors ${canEditStatus ? 'text-indigo-600 hover:text-indigo-700' : 'text-gray-300 cursor-not-allowed'}`}
                >
                    {dest.isCompleted ? <CheckSquare size={24} /> : <Square size={24} />}
                </button>

                {/* Main Content */}
                <div className="flex-1 min-w-0">
                    {/* Header: Number, Name, Status */}
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-bold bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">#{index + 1}</span>
                        <span className={`font-semibold text-sm truncate flex-1 min-w-[120px] ${dest.isCompleted ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                            {customer?.name || t('common.unknownCustomer', 'Unknown Customer')}
                        </span>
                        {customer && (
                            <div className={`w-2 h-2 rounded-full ${TAILWIND_COLORS[customer.color]?.bg500 || 'bg-gray-500'} shrink-0`} />
                        )}
                        {dest.isCompleted && dest.completedAt && (
                            <span className="text-[10px] text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 whitespace-nowrap">
                                {format(dest.completedAt, 'MMM d, HH:mm')}
                            </span>
                        )}
                    </div>

                    {/* Address */}
                    {customer?.address && (
                        <div className={`text-xs text-gray-500 flex items-start gap-1 mb-2 ${dest.isCompleted ? 'line-through opacity-75' : ''}`}>
                            <MapPin size={12} className="mt-0.5 shrink-0" />
                            <span className="break-words leading-tight">{customer.address}</span>
                        </div>
                    )}

                    {/* Comment Input */}
                    <div className="relative mb-3">
                        <MessageSquare size={14} className="absolute left-2.5 top-2.5 text-gray-400" />
                        <input
                            type="text"
                            value={dest.comments || ''}
                            onChange={(e) => handleDestinationCommentChange(dest.id, e.target.value)}
                            placeholder={t('routes.commentPlaceholder', 'Add a comment...')}
                            disabled={!canEditStatus}
                            className="w-full pl-8 pr-3 py-2 text-sm rounded-md border border-gray-200 bg-gray-50 focus:bg-white focus:border-indigo-500 outline-none transition-colors placeholder-gray-400"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>

                    {/* Photo Section */}
                    {(enableCamera || (dest.photos && dest.photos.length > 0) || (pendingUploads[dest.id] && pendingUploads[dest.id].length > 0)) && (
                        <div className="flex flex-wrap gap-2 mb-3">
                            {/* Existing Photos */}
                            {dest.photos && dest.photos.map((photoUrl, pIdx) => (
                                <div key={`existing-${pIdx}`} className="relative group w-14 h-14 rounded-lg overflow-hidden border border-gray-200 cursor-pointer shadow-sm">
                                    <img
                                        src={photoUrl}
                                        alt="Evidence"
                                        loading="lazy"
                                        className="w-full h-full object-cover"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            window.open(photoUrl, '_blank');
                                        }}
                                    />
                                    {canEditDetails && (
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleRemoveExistingPhoto(dest.id, photoUrl); }}
                                            className="absolute top-0 right-0 p-1 bg-red-500/90 text-white rounded-bl-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                            title={t('common.delete', 'Delete')}
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    )}
                                </div>
                            ))}

                            {/* Pending Photos */}
                            {pendingUploads[dest.id] && pendingUploads[dest.id].map((p, pIdx) => (
                                <div key={`pending-${pIdx}`} className="relative group w-14 h-14 rounded-lg overflow-hidden border border-indigo-200 ring-2 ring-indigo-100 bg-indigo-50">
                                    <img src={p.previewUrl} alt="Pending" className="w-full h-full object-cover opacity-75" />
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleRemovePendingPhoto(dest.id, pIdx); }}
                                        className="absolute top-0 right-0 p-1 bg-red-500 text-white rounded-bl-lg"
                                    >
                                        <X size={12} />
                                    </button>
                                    {isUploading && (
                                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                            <Loader2 size={16} className="animate-spin text-white" />
                                        </div>
                                    )}
                                </div>
                            ))}

                            {/* Camera Button */}
                            {enableCamera && canEditStatus && ((dest.photos?.length || 0) + (pendingUploads[dest.id]?.length || 0) < 3) && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleCameraOpen(dest.id);
                                    }}
                                    className={`w-14 h-14 rounded-lg border-2 border-dashed flex flex-col items-center justify-center transition-colors shrink-0 ${blockUploads
                                        ? 'border-red-300 bg-red-50 text-red-400 cursor-not-allowed'
                                        : 'border-indigo-200 text-indigo-500 bg-indigo-50/50 hover:bg-indigo-50 hover:border-indigo-400'
                                        }`}
                                >
                                    {blockUploads ? <Lock size={18} /> : <Camera size={18} />}
                                    <span className="text-[9px] font-bold mt-1 text-indigo-400">{blockUploads ? t('common.full', 'Full') : t('common.add', 'Add')}</span>
                                </button>
                            )}
                        </div>
                    )}

                    {/* Products / Packing List Section */}
                    <div className="mt-3 pt-3 border-t border-gray-100">
                        <div className="flex items-center gap-2 mb-3">
                            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                                <Box size={12} /> {t('routes.packing.title', 'Packing List')}
                            </span>
                            {dest.isPacked && <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold border border-green-200">{t('routes.packing.packed', 'Packed')}</span>}
                        </div>

                        {/* Existing Items */}
                        <div className="space-y-2 mb-3">
                            {dest.items?.map((item: any, i: number) => (
                                <div key={i} className={`flex items-start gap-3 p-2 rounded-lg border transition-all ${item.isVerified ? 'bg-green-50/50 border-green-200' : 'bg-gray-50 border-gray-100'}`}>
                                    <button
                                        type="button"
                                        onClick={() => handleToggleItemVerify(dest.id, i)}
                                        disabled={!canEditStatus}
                                        className={`mt-0.5 shrink-0 transition-colors ${item.isVerified ? 'text-green-600' : 'text-gray-300 hover:text-gray-400'}`}
                                    >
                                        {item.isVerified ? <CheckCircle size={18} /> : <Circle size={18} />}
                                    </button>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex flex-wrap items-baseline gap-x-2">
                                            <span className={`font-bold text-sm ${item.isVerified ? 'text-green-800' : 'text-gray-800'}`}>{item.quantity} {item.unit}</span>
                                            <span className={`text-sm break-words ${item.isVerified ? 'text-green-700' : 'text-gray-600'}`}>{item.name}</span>
                                        </div>
                                    </div>

                                    {canEditDetails && (
                                        <button onClick={() => handleRemoveItem(dest.id, i)} className="text-gray-400 hover:text-red-500 p-1 shrink-0">
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                            ))}
                            {(!dest.items || dest.items.length === 0) && (
                                <div className="text-sm text-gray-400 italic bg-gray-50 p-2 rounded border border-dashed border-gray-200 text-center">{t('routes.packing.noItems', 'No items added')}</div>
                            )}
                        </div>

                        {/* Add Item Form */}
                        {canEditDetails && (
                            <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-200">
                                <select
                                    className="flex-1 text-sm px-2 py-2 border border-gray-200 rounded-md outline-none focus:border-indigo-500 bg-white"
                                    value={productInputs[dest.id]?.productId || ''}
                                    onChange={(e) => setProductInputs(prev => ({
                                        ...prev,
                                        [dest.id]: { ...(prev[dest.id] || { quantity: 1 }), productId: e.target.value }
                                    }))}
                                >
                                    <option value="">{t('routes.packing.selectProduct', 'Select Product')}</option>
                                    {products.map(p => (
                                        <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                                    ))}
                                </select>
                                <input
                                    type="number"
                                    min="1"
                                    className="w-16 text-sm px-2 py-2 border border-gray-200 rounded-md outline-none focus:border-indigo-500 bg-white text-center"
                                    value={productInputs[dest.id]?.quantity || 1}
                                    onChange={(e) => setProductInputs(prev => ({
                                        ...prev,
                                        [dest.id]: { ...(prev[dest.id] || { productId: '' }), quantity: parseFloat(e.target.value) }
                                    }))}
                                />
                                <button
                                    type="button"
                                    onClick={() => handleAddItem(dest.id)}
                                    disabled={!productInputs[dest.id]?.productId}
                                    className={`p-2 rounded-md transition-colors shadow-sm ${productInputs[dest.id]?.productId ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                >
                                    <Plus size={18} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Delete Stop Button (Top Right) */}
                {canEditDetails && (
                    <button
                        type="button"
                        onClick={(e) => handleRemoveDestination(e, dest.id)}
                        className="text-gray-300 hover:text-red-500 transition-colors p-1 -mr-1"
                        title={t('routes.removeStop', 'Remove Stop')}
                    >
                        <Trash2 size={18} />
                    </button>
                )}
            </div>
        </div>
    );
};
