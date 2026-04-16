import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft, Map as MapIcon, Route as RouteIcon,
  Trash2, Lock, Loader2, Plus, Users, Calendar as CalendarIcon,
  CheckCircle2, AlertTriangle, Hash
} from 'lucide-react';
import { format } from 'date-fns';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage, db } from '../services/firebase';
import { doc, setDoc, deleteDoc, collection } from 'firebase/firestore';
import { useTranslation } from 'react-i18next';

import {
  Route, Customer, User, Status, Role,
  DeliveryDestination, Product
} from '../types';
import { getNextRouteId, getDeliveryConfig } from '../services/RouteService';
import { CustomerService } from '../services/customerService';
import { ProductService } from '../services/productService';
import { useCameraManager } from '../hooks/useCameraManager';
import { useRouteOptimization, OptimizationStats } from '../hooks/useRouteOptimization';

// Components
import { DestinationItem } from './RouteEditor/DestinationItem';
import { RouteEditorHeader } from './RouteEditor/RouteEditorHeader';
import { RouteEditorForm } from './RouteEditor/RouteEditorForm';
import { RouteMapContainer } from './RouteEditor/RouteMapContainer';
import AsyncCustomerSelect from './AsyncCustomerSelect';
import CameraCapture from './CameraCapture';

interface RouteEditorProps {
  onClose: () => void;
  onSave: (route: Route) => Promise<void>;
  onDelete?: (id: string) => void;
  users: User[];
  allUsers: User[];
  customers: Customer[];
  currentUser: User;
  existingRoute?: Route | null;
  initialAssigneeId?: string | null;
  initialDestinations?: DeliveryDestination[];
  initialDate?: Date | null;
  onConfirm?: (title: string, message: string, onConfirm: () => void, variant?: any, confirmLabel?: string) => void;
  onAlert?: (title: string, message: string, variant?: 'success' | 'warning' | 'danger') => void;
}

export const RouteEditor: React.FC<RouteEditorProps> = ({
  onClose,
  onSave,
  onDelete,
  users,
  allUsers,
  customers,
  currentUser,
  existingRoute,
  initialAssigneeId,
  initialDestinations,
  initialDate,
  onConfirm,
  onAlert,
}) => {
  const { t } = useTranslation();
  const [localCustomers, setLocalCustomers] = useState<Customer[]>([]);
  const allKnownCustomers = useMemo(() => {
    const combined = [...customers, ...localCustomers];
    const unique = new Map();
    combined.forEach(c => unique.set(c.id, c));
    return Array.from(unique.values());
  }, [customers, localCustomers]);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [status, setStatus] = useState<Status>(Status.PENDING);
  const [destinations, setDestinations] = useState<DeliveryDestination[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productInputs, setProductInputs] = useState<Record<string, { productId: string, quantity: number }>>({});

  // UI State
  const [showMap, setShowMap] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [warehouseLocation, setWarehouseLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [enableCamera, setEnableCamera] = useState(false);
  const [blockUploads, setBlockUploads] = useState(false);

  // Custom Hooks
  const {
    showCamera, setShowCamera, activeDestinationId,
    pendingUploads, isUploading, setIsUploading,
    handleCameraOpen, handleCameraCapture,
    handleRemovePendingPhoto, handleRemoveExistingPhoto
  } = useCameraManager({ destinations, setDestinations, onAlert, onConfirm, t });

  const {
    optimizeRoute, originalDestinations, setOriginalDestinations, optimizationStats
  } = useRouteOptimization({ destinations, setDestinations, allKnownCustomers, warehouseLocation, setShowMap });

  // Lifecycle
  useEffect(() => {
    getDeliveryConfig().then(config => {
      if (config?.warehouseLocation?.coordinates) setWarehouseLocation(config.warehouseLocation.coordinates);
      if (config?.enableCamera !== undefined) setEnableCamera(config.enableCamera);
      if (config?.blockUploads !== undefined) setBlockUploads(config.blockUploads);
    });
    ProductService.getAll().then(setProducts).catch(err => console.error("Failed to load products", err));
  }, []);

  useEffect(() => {
    if (existingRoute) {
      setTitle(existingRoute.title);
      setDescription(existingRoute.description || '');
      setAssigneeId(existingRoute.assignedTo);
      setDueDate(format(existingRoute.dueDate, 'yyyy-MM-dd'));
      setStatus(existingRoute.status);
      setDestinations(existingRoute.destinations || []);
      setOriginalDestinations(existingRoute.destinations || []);

      const ids = (existingRoute.destinations || []).map(d => d.customerId);
      const knownIds = new Set(customers.map(c => c.id));
      const missingIds = ids.filter(id => !knownIds.has(id));
      if (missingIds.length > 0) {
        CustomerService.getByIds(missingIds).then(found => setLocalCustomers(prev => [...prev, ...found]));
      }
    } else {
      setTitle('');
      setDescription('');
      setAssigneeId(initialAssigneeId || '');
      const initialDests = initialDestinations || [];
      setDestinations(initialDests);
      setOriginalDestinations([]);
      setDueDate(format(initialDate || new Date(), 'yyyy-MM-dd'));
      setStatus(Status.PENDING);

      // Fetch missing customers for initial destinations (Create from Customer page)
      if (initialDests.length > 0) {
        const ids = initialDests.map(d => d.customerId);
        const knownIds = new Set(customers.map(c => c.id));
        const missingIds = ids.filter(id => !knownIds.has(id));
        if (missingIds.length > 0) {
          CustomerService.getByIds(missingIds).then(found => setLocalCustomers(prev => [...prev, ...found]));
        }
      }
    }
  }, [existingRoute, initialAssigneeId, initialDestinations, customers]);

  // Handlers
  const handleAddDestination = (customer: Customer) => {
    if (destinations.find(d => d.customerId === customer.id)) {
      onAlert?.('Duplicate Stop', 'This customer is already in the route.', 'warning');
      return;
    }

    // Add to local cache if not already there
    if (!allKnownCustomers.find(c => c.id === customer.id)) {
      setLocalCustomers(prev => [...prev, customer]);
    }

    const newDest: DeliveryDestination = {
      id: Math.random().toString(36).substr(2, 9),
      customerId: customer.id,
      isCompleted: false,
      items: [],
      photos: [],
      comments: ''
    };
    setDestinations([...destinations, newDest]);
  };

  const handleRemoveDestination = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDestinations(destinations.filter(d => d.id !== id));
  };
  const handleToggleDestination = (id: string) => setDestinations(destinations.map(d => d.id === id ? { ...d, isCompleted: !d.isCompleted } : d));
  const handleDestinationCommentChange = (id: string, comment: string) => setDestinations(destinations.map(d => d.id === id ? { ...d, comments: comment } : d));

  const handleAddItem = (destId: string) => {
    const input = productInputs[destId];
    if (!input || !input.productId || input.quantity <= 0) return;
    const product = products.find(p => p.id === input.productId);
    if (!product) return;

    setDestinations(prev => prev.map(d => {
      if (d.id === destId) {
        const items = [...(d.items || [])];
        const idx = items.findIndex(i => i.productId === product.id);
        if (idx > -1) items[idx].quantity += input.quantity;
        else items.push({ productId: product.id, name: product.name, quantity: input.quantity, unit: product.unit, isVerified: false });
        return { ...d, items };
      }
      return d;
    }));
    setProductInputs(prev => ({ ...prev, [destId]: { productId: '', quantity: 1 } }));
  };

  const handleRemoveItem = (destId: string, itemIdx: number) => {
    setDestinations(prev => prev.map(d => {
      if (d.id === destId && d.items) {
        const newItems = [...d.items];
        newItems.splice(itemIdx, 1);
        return { ...d, items: newItems };
      }
      return d;
    }));
  };

  const handleToggleItemVerify = (destId: string, itemIdx: number) => {
    setDestinations(prev => prev.map(d => {
      if (d.id === destId && d.items) {
        const newItems = [...d.items];
        newItems[itemIdx] = { ...newItems[itemIdx], isVerified: !newItems[itemIdx].isVerified };
        return { ...d, items: newItems };
      }
      return d;
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignedTo) {
      onAlert?.('Missing Field', 'Please assign a driver.', 'warning');
      return;
    }

    setIsUploading(true);
    try {
      // 1. Process Photos
      const finalDestinations = await Promise.all(destinations.map(async (d, dIdx) => {
        const pending = pendingUploads[d.id] || [];
        if (pending.length === 0) return d;

        const uploadPromises = pending.map(async (p, pIdx) => {
          const now = new Date();
          const yyyy = now.getFullYear();
          const mm = String(now.getMonth() + 1).padStart(2, '0');
          const dd = String(now.getDate()).padStart(2, '0');

          const customer = allKnownCustomers.find(c => c.id === d.customerId);
          const custName = (customer?.name || 'Unknown').replace(/[^a-zA-Z0-9]/g, '_');
          const cityName = (customer?.city || 'Unknown').replace(/[^a-zA-Z0-9]/g, '_');
          const driverName = (allUsers.find(u => u.id === assignedTo)?.name || 'Unknown').replace(/[^a-zA-Z0-9]/g, '_');
          const routeLabel = (title || 'New_Route').replace(/[^a-zA-Z0-9.-]/g, '_');

          // city_year_month_day_route_driver_customer_index.jpg
          const fileName = `${cityName}_${yyyy}_${mm}_${dd}_${routeLabel}_${driverName}_${custName}_${pIdx + 1}.jpg`;
          const filePath = `proofs/city=${cityName}/year=${yyyy}/month=${mm}/day=${dd}/${routeLabel}/${fileName}`;
          const fileRef = ref(storage, filePath);

          await uploadBytes(fileRef, p.blob, { customMetadata: { uploaderId: currentUser.id } });
          return await getDownloadURL(fileRef);
        });
        const urls = await Promise.all(uploadPromises);
        return { ...d, photos: [...(d.photos || []), ...urls] };
      }));

      // 2. Inventory Adjustment
      const newItemsMap: Record<string, number> = {};
      finalDestinations.forEach(d => d.items?.forEach(i => newItemsMap[i.productId] = (newItemsMap[i.productId] || 0) + i.quantity));

      const oldItemsMap: Record<string, number> = {};
      existingRoute?.destinations?.forEach(d => d.items?.forEach(i => oldItemsMap[i.productId] = (oldItemsMap[i.productId] || 0) + i.quantity));

      const adjustments: { productId: string, change: number }[] = [];
      Object.keys(newItemsMap).forEach(pid => {
        const diff = newItemsMap[pid] - (oldItemsMap[pid] || 0);
        if (diff !== 0) adjustments.push({ productId: pid, change: -diff });
      });
      Object.keys(oldItemsMap).forEach(pid => {
        if (!newItemsMap[pid]) adjustments.push({ productId: pid, change: oldItemsMap[pid] });
      });

      if (adjustments.length > 0) await ProductService.batchUpdateInventory(adjustments);

      // 3. Save Route
      const routeData = {
        title, description, assignedTo, status,
        dueDate: existingRoute && format(existingRoute.dueDate, 'yyyy-MM-dd') === dueDate ? existingRoute.dueDate : new Date(dueDate),
        destinations: finalDestinations,
        ...(existingRoute && { id: existingRoute.id, createdAt: existingRoute.createdAt, createdBy: existingRoute.createdBy })
      };

      await onSave(routeData as any);
      onClose();
    } catch (error) {
      console.error("Save failed", error);
      onAlert?.('Error', "Failed to save route.", 'danger');
    } finally {
      setIsUploading(false);
    }
  };

  const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR;
  const canEditDetails = currentUser.role !== Role.VIEWER && (isManager || !existingRoute || existingRoute.assignedTo === currentUser.id);
  const canEditStatus = canEditDetails;

  return (
    <div className="flex flex-col h-full bg-white md:bg-gray-50 animate-fadeIn overflow-hidden relative">
      <RouteMapContainer
        showMap={showMap} setShowMap={setShowMap}
        isMapExpanded={isMapExpanded} setIsMapExpanded={setIsMapExpanded}
        destinations={destinations} originalDestinations={originalDestinations}
        allKnownCustomers={allKnownCustomers} warehouseLocation={warehouseLocation}
        optimizationStats={optimizationStats}
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden max-w-7xl mx-auto w-full md:p-6">
        <div className="flex flex-col flex-1 h-full bg-white md:rounded-2xl shadow-sm border border-gray-200 overflow-hidden">

          <RouteEditorHeader
            t={t} isNewRoute={!existingRoute} isUploading={isUploading}
            canSave={canEditDetails} isManager={isManager}
            onClose={onClose} onSubmit={handleSubmit}
            handleDeleteClick={(e) => { e.preventDefault(); if (existingRoute) onDelete?.(existingRoute.id); }}
            destinationsCount={destinations.length}
            optimizeRoute={optimizeRoute}
            isOptimized={!!optimizationStats}
          />

          <div className="flex-1 overflow-y-auto">
            <RouteEditorForm
              t={t} canEditDetails={canEditDetails}
              title={title} setTitle={setTitle}
              description={description} setDescription={setDescription}
              assignedTo={assignedTo} setAssigneeId={setAssigneeId}
              dueDate={dueDate} setDueDate={setDueDate}
              status={status} setStatus={setStatus}
              businessUsers={users} isManager={isManager} isNewRoute={!existingRoute}
            />

            <div className="p-4 md:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <RouteIcon size={16} className="text-brand" />
                  Stops ({destinations.length})
                </h3>
                {canEditDetails && (
                  <div className="w-64">
                    <AsyncCustomerSelect onSelect={handleAddDestination} placeholder="Add a stop..." />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3">
                {destinations.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-2xl">
                    <div className="bg-gray-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Plus className="text-gray-300" />
                    </div>
                    <p className="text-sm text-gray-400 font-medium">No stops added yet.</p>
                  </div>
                ) : (
                  destinations.map((dest, idx) => (
                    <DestinationItem
                      key={dest.id} index={idx} dest={dest}
                      customer={allKnownCustomers.find(c => c.id === dest.customerId)}
                      t={t} canEditStatus={canEditStatus} canEditDetails={canEditDetails}
                      enableCamera={enableCamera} blockUploads={blockUploads}
                      pendingUploads={pendingUploads} isUploading={isUploading}
                      products={products} productInputs={productInputs} setProductInputs={setProductInputs}
                      handleDestinationCommentChange={handleDestinationCommentChange}
                      handleRemoveExistingPhoto={handleRemoveExistingPhoto}
                      handleRemovePendingPhoto={handleRemovePendingPhoto}
                      handleCameraOpen={handleCameraOpen}
                      handleToggleItemVerify={handleToggleItemVerify}
                      handleRemoveItem={handleRemoveItem}
                      handleAddItem={handleAddItem}
                      handleRemoveDestination={handleRemoveDestination}
                      handleToggleDestination={handleToggleDestination}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCamera && activeDestinationId && (
        <CameraCapture
          isOpen={showCamera} onClose={() => setShowCamera(false)} onCapture={handleCameraCapture} currentUser={currentUser}
          maxPhotos={3 - ((destinations.find(d => d.id === activeDestinationId)?.photos?.length || 0) + (pendingUploads[activeDestinationId]?.length || 0))}
          locationName={allKnownCustomers.find(c => c.id === destinations.find(d => d.id === activeDestinationId)?.customerId)?.name}
        />
      )}
    </div>
  );
};

export default RouteEditor;
