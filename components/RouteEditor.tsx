import React, { useState, useEffect } from 'react';
import { ArrowLeft, X, Calendar as CalendarIcon, User as UserIcon, Lock, MapPin, Plus, Trash2, CheckSquare, Square, Route as RouteIcon, MessageSquare, Map as MapIcon, Maximize2, Minimize2, Camera, Image as ImageIcon, Loader2, CheckCircle, Circle, CircleDashed } from 'lucide-react';
import { storage } from '../services/firebase';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import CameraCapture from './CameraCapture';
import { Route, User, Status, Role, Customer, DeliveryDestination } from '../types';
import { format } from 'date-fns';
import { formatName } from '../utils';
import { useTranslation } from 'react-i18next';
import { ModalVariant } from './ConfirmationModal';
import { getDeliveryConfig, getNextRouteId } from '../services/RouteService';
import RouteMap from './RouteMap';
import { ProductService } from '../services/productService';
import { getRoutesByDateRange } from '../services/RouteService';
import { CustomerService } from '../services/customerService';
import AsyncCustomerSelect from './AsyncCustomerSelect';
import { Product } from '../types';
import { motion, PanInfo, useAnimation } from 'framer-motion';

interface RouteEditorProps {
  onClose: () => void;
  onSave: (route: Omit<Route, 'id' | 'createdAt'> | Route) => Promise<void> | void;
  onDelete?: (id: string) => void;
  users: User[]; // Assignable users
  allUsers: User[]; // All users for lookup
  customers: Customer[];
  currentUser: User;
  existingRoute?: Route | null;
  initialAssigneeId?: string | null;
  initialDestinations?: DeliveryDestination[];
  onConfirm: (title: string, message: string, onConfirm: () => void, variant?: ModalVariant, confirmLabel?: string) => void;
  onAlert: (title: string, message: string, variant?: ModalVariant) => void;
}

const TAILWIND_COLORS: Record<string, { bg500: string }> = {
  // ... (unchanged)
  slate: { bg500: 'bg-slate-500' },
  red: { bg500: 'bg-red-500' },
  orange: { bg500: 'bg-orange-500' },
  amber: { bg500: 'bg-amber-500' },
  yellow: { bg500: 'bg-yellow-500' },
  lime: { bg500: 'bg-lime-500' },
  green: { bg500: 'bg-green-500' },
  emerald: { bg500: 'bg-emerald-500' },
  teal: { bg500: 'bg-teal-500' },
  cyan: { bg500: 'bg-cyan-500' },
  sky: { bg500: 'bg-sky-500' },
  blue: { bg500: 'bg-blue-500' },
  indigo: { bg500: 'bg-indigo-500' },
  violet: { bg500: 'bg-violet-500' },
  purple: { bg500: 'bg-purple-500' },
  fuchsia: { bg500: 'bg-fuchsia-500' },
  pink: { bg500: 'bg-pink-500' },
  rose: { bg500: 'bg-rose-500' },
};

export const RouteEditor: React.FC<RouteEditorProps> = ({ onClose, onSave, onDelete, users, allUsers, customers, currentUser, existingRoute, initialAssigneeId, initialDestinations, onConfirm, onAlert }) => {
  // ... (rest of component state)
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [status, setStatus] = useState<Status>(Status.PENDING);
  const [destinations, setDestinations] = useState<DeliveryDestination[]>([]);
  // const [selectedCustomerToAdd, setSelectedCustomerToAdd] = useState(''); // REPLACED by AsyncSelect
  const [products, setProducts] = useState<Product[]>([]);
  const [productInputs, setProductInputs] = useState<Record<string, { productId: string, quantity: number }>>({});

  // Local cache of customers (either fetched on load or added via search)
  const [localCustomers, setLocalCustomers] = useState<Customer[]>([]);

  const allKnownCustomers = React.useMemo(() => {
    const map = new Map();
    customers.forEach(c => map.set(c.id, c));
    localCustomers.forEach(c => map.set(c.id, c));
    return Array.from(map.values());
  }, [customers, localCustomers]);

  // ... (rest of state)
  const [originalDestinations, setOriginalDestinations] = useState<DeliveryDestination[]>([]);
  const [showMap, setShowMap] = useState(false);
  const [warehouseLocation, setWarehouseLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  // Camera & Photo State
  const [enableCamera, setEnableCamera] = useState(false);
  const [blockUploads, setBlockUploads] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [activeDestinationId, setActiveDestinationId] = useState<string | null>(null);
  const [pendingUploads, setPendingUploads] = useState<Record<string, { blob: Blob, previewUrl: string }[]>>({});
  const [isUploading, setIsUploading] = useState(false);

  // ... (useEffect hooks unchanged)
  useEffect(() => {
    getDeliveryConfig().then(config => {
      if (config?.warehouseLocation?.coordinates) {
        setWarehouseLocation(config.warehouseLocation.coordinates);
      }
      if (config?.enableCamera !== undefined) {
        setEnableCamera(config.enableCamera);
      }
      if (config?.blockUploads !== undefined) {
        setBlockUploads(config.blockUploads);
      }
    });
  }, []);

  // Fetch Products
  useEffect(() => {
    ProductService.getAll().then(setProducts).catch(err => console.error("Failed to load products", err));
  }, []);

  useEffect(() => {
    if (existingRoute) {
      setTitle(existingRoute.title);
      setDescription(existingRoute.description);
      setAssigneeId(existingRoute.assignedTo);
      setDueDate(format(existingRoute.dueDate, 'yyyy-MM-dd'));
      setStatus(existingRoute.status);
      setDestinations(existingRoute.destinations || []);
      setOriginalDestinations(existingRoute.destinations || []);

      // Fetch missing customers
      const ids = existingRoute.destinations?.map(d => d.customerId) || [];
      const knownIds = new Set(customers.map(c => c.id));
      const missingIds = ids.filter(id => !knownIds.has(id));

      if (missingIds.length > 0) {
        CustomerService.getByIds(missingIds).then(found => {
          setLocalCustomers(prev => [...prev, ...found]);
        });
      }
    } else {
      setTitle('');
      setDescription('');
      setAssigneeId(initialAssigneeId || '');
      setDueDate(format(new Date(), 'yyyy-MM-dd'));
      setStatus(Status.PENDING);
      setDestinations(initialDestinations || []);
      setOriginalDestinations(initialDestinations || []);

      // Fetch missing customers for initialDestinations
      const ids = initialDestinations?.map(d => d.customerId) || [];
      const knownIds = new Set(customers.map(c => c.id));
      const missingIds = ids.filter(id => !knownIds.has(id));

      if (missingIds.length > 0) {
        CustomerService.getByIds(missingIds).then(found => {
          setLocalCustomers(prev => [...prev, ...found]);
        });
      }
    }
    // setSelectedCustomerToAdd(''); // Removed
    setShowMap(false);
    setIsMapExpanded(false);
    setPendingUploads({});
    setIsUploading(false);
  }, [existingRoute, initialAssigneeId, initialDestinations, currentUser.id, customers]); // Added customers dependency to ensure we check against loaded props

  // ... (hasUnsavedChanges unchanged)
  const hasUnsavedChanges = () => {

    // 1. Check Pending Uploads
    if (Object.keys(pendingUploads).length > 0) return true;

    // 2. Compare with existing or initial state
    if (existingRoute) {
      if (title !== existingRoute.title) return true;
      if (description !== existingRoute.description) return true;
      if (assignedTo !== existingRoute.assignedTo) return true;
      if (dueDate !== format(existingRoute.dueDate, 'yyyy-MM-dd')) return true;
      if (status !== existingRoute.status) return true;

      // Deep Check for destinations
      const oldDest = existingRoute.destinations || [];
      if (destinations.length !== oldDest.length) return true;

      for (let i = 0; i < destinations.length; i++) {
        if (destinations[i].isCompleted !== oldDest[i].isCompleted) return true;
        if ((destinations[i].photos?.length || 0) !== (oldDest[i].photos?.length || 0)) return true;
        if (destinations[i].id !== oldDest[i].id) return true;
      }

    } else {
      // New Route Checks
      if (title !== '') return true;
      if (description !== '') return true;
      if (assignedTo !== (initialAssigneeId || currentUser.id)) return true;
      if (status !== Status.PENDING) return true;
      if (destinations.length > (initialDestinations?.length || 0)) return true;
    }

    return false;
  };

  // ... (useEffect prevent navigation unchanged)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [title, description, assignedTo, dueDate, status, destinations, pendingUploads, existingRoute]);

  // ... (handleSafeClose unchanged)
  const handleSafeClose = () => {
    if (hasUnsavedChanges()) {
      const msg = t('common.unsavedChanges', 'You have unsaved changes. Are you sure you want to discard them?');
      onConfirm(
        t('common.confirmDiscard', 'Discard Changes?'),
        msg,
        onClose,
        'warning',
        t('common.discard', 'Discard')
      );
    } else {
      onClose();
    }
  };

  // ... (status update effect unchanged)
  useEffect(() => {
    if (destinations.length > 0) {
      const allCompleted = destinations.every(d => d.isCompleted);
      if (allCompleted) {
        setStatus(Status.COMPLETED);
      } else {
        setStatus(Status.PENDING);
      }
    }
  }, [destinations]);

  const handleAddDestination = (customer: Customer) => {
    // Add to local cache if not present
    setLocalCustomers(prev => {
      if (prev.find(c => c.id === customer.id)) return prev;
      return [...prev, customer];
    });

    const newDest: DeliveryDestination = {
      id: Math.random().toString(36).substr(2, 9),
      customerId: customer.id,
      isCompleted: false
    };
    setDestinations([...destinations, newDest]);
  };

  const handleRemoveDestination = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    onConfirm(
      'Remove Stop',
      t('routes.removeStopConfirm'),
      () => {
        setDestinations(prev => prev.filter(d => d.id !== id));
      },
      'warning',
      'Remove'
    );
  };

  const handleToggleDestination = (id: string) => {
    setDestinations(destinations.map(d => {
      if (d.id === id) {
        const newIsCompleted = !d.isCompleted;
        return {
          ...d,
          isCompleted: newIsCompleted,
          completedAt: newIsCompleted ? new Date() : undefined
        };
      }
      return d;
    }));
  };

  const handleAddItem = (destId: string) => {
    const input = productInputs[destId];
    if (!input || !input.productId || input.quantity <= 0) return;

    const product = products.find(p => p.id === input.productId);
    if (!product) return;

    setDestinations(prev => prev.map(d => {
      if (d.id === destId) {
        const existingItems = d.items || [];
        const existingItemIndex = existingItems.findIndex(i => i.productId === product.id);
        let newItems;
        if (existingItemIndex > -1) {
          newItems = [...existingItems];
          newItems[existingItemIndex].quantity += input.quantity;
        } else {
          newItems = [...existingItems, {
            productId: product.id,
            name: product.name,
            quantity: input.quantity,
            unit: product.unit,
            isVerified: false
          }];
        }
        return { ...d, items: newItems };
      }
      return d;
    }));

    // Reset input
    setProductInputs(prev => ({
      ...prev,
      [destId]: { productId: '', quantity: 1 }
    }));
  };

  const handleRemoveItem = (destId: string, itemIndex: number) => {
    setDestinations(prev => prev.map(d => {
      if (d.id === destId && d.items) {
        const newItems = [...d.items];
        newItems.splice(itemIndex, 1);
        return { ...d, items: newItems };
      }
      return d;
    }));
  };

  const handleToggleItemVerify = (destId: string, itemIndex: number) => {
    setDestinations(prev => prev.map(d => {
      if (d.id === destId && d.items) {
        const newItems = [...d.items];
        newItems[itemIndex] = {
          ...newItems[itemIndex],
          isVerified: !newItems[itemIndex].isVerified
        };
        return { ...d, items: newItems };
      }
      return d;
    }));
  };

  // ... (distance calc functions unchanged)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lng2 - lng1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  };

  const calculateTotalDistance = (points: { lat: number, lng: number }[]) => {
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      total += calculateDistance(points[i].lat, points[i].lng, points[i + 1].lat, points[i + 1].lng);
    }
    return total;
  };

  // ... (2opt unchanged)
  const twoOptOptimize = (route: any[], startLocation: { lat: number, lng: number } | null) => {
    let bestRoute = [...route];
    let improved = true;
    let count = 0;
    const MAX_ITERATIONS = 50; // Prevent infinite loops

    while (improved && count < MAX_ITERATIONS) {
      improved = false;
      count++;

      for (let i = 0; i < bestRoute.length - 1; i++) {
        for (let k = i + 1; k < bestRoute.length; k++) {
          const newRoute = [...bestRoute];
          // Reverse segment from i to k
          const segment = newRoute.slice(i, k + 1).reverse();
          newRoute.splice(i, segment.length, ...segment);

          // Calculate distances
          const currentPath = startLocation ? [startLocation, ...bestRoute.map(r => r.coordinates)] : bestRoute.map(r => r.coordinates);
          const candidatePath = startLocation ? [startLocation, ...newRoute.map(r => r.coordinates)] : newRoute.map(r => r.coordinates);

          const currentDist = calculateTotalDistance(currentPath);
          const candidateDist = calculateTotalDistance(candidatePath);

          if (candidateDist < currentDist) {
            bestRoute = newRoute;
            improved = true;
          }
        }
      }
    }
    return bestRoute;
  };

  // ... (optimizeRoute unchanged)
  const optimizeRoute = async () => {
    if (destinations.length < 2) return;

    setOriginalDestinations([...destinations]);

    // 1. Prepare Data
    // 1. Prepare Data
    const validDestinations = destinations.map(d => {
      const cat = allKnownCustomers.find(c => c.id === d.customerId);
      return {
        ...d,
        coordinates: cat?.coordinates
      };
    });

    const withCoords = validDestinations.filter(d => d.coordinates);
    const withoutCoords = validDestinations.filter(d => !d.coordinates);

    if (withCoords.length === 0) return;

    // 2. Initial Solution (Greedy Nearest Neighbor)
    let greedySorted: typeof withCoords = [];
    let remaining = [...withCoords];
    let currentPos = warehouseLocation;

    if (currentPos) {
      // Find closest to warehouse
      let nearestIndex = -1;
      let minDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const dist = calculateDistance(currentPos.lat, currentPos.lng, remaining[i].coordinates!.lat, remaining[i].coordinates!.lng);
        if (dist < minDist) {
          minDist = dist;
          nearestIndex = i;
        }
      }
      if (nearestIndex !== -1) {
        greedySorted.push(remaining[nearestIndex]);
        remaining.splice(nearestIndex, 1);
      }
    } else {
      // Fallback: Start with the first item in the list if no warehouse
      greedySorted.push(remaining[0]);
      remaining.splice(0, 1);
    }

    // Connect the rest via Nearest Neighbor
    while (remaining.length > 0) {
      const last = greedySorted[greedySorted.length - 1];
      let nearestIndex = -1;
      let minDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const dist = calculateDistance(last.coordinates!.lat, last.coordinates!.lng, remaining[i].coordinates!.lat, remaining[i].coordinates!.lng);
        if (dist < minDist) {
          minDist = dist;
          nearestIndex = i;
        }
      }
      if (nearestIndex !== -1) {
        greedySorted.push(remaining[nearestIndex]);
        remaining.splice(nearestIndex, 1);
      } else {
        greedySorted.push(...remaining);
        break;
      }
    }

    // 3. Refine with 2-Opt (Swapping crossed lines)
    let optimizedRoute: typeof withCoords;

    if (warehouseLocation) {
      // Optimize the WHOLE list relative to Warehouse
      optimizedRoute = twoOptOptimize(greedySorted, warehouseLocation);
    } else {
      // Optimize greedySorted[1...N] relative to greedySorted[0] (Head is fixed start)
      const head = greedySorted[0];
      const tail = greedySorted.slice(1);
      if (tail.length > 0) {
        const optimizedTail = twoOptOptimize(tail, head.coordinates!);
        optimizedRoute = [head, ...optimizedTail];
      } else {
        optimizedRoute = greedySorted;
      }
    }

    // Recombine
    const finalOrder = [...optimizedRoute, ...withoutCoords].map(d => {
      const { coordinates, ...rest } = d;
      return rest;
    });

    setDestinations(finalOrder);
  };

  const handleDestinationCommentChange = (id: string, comment: string) => {
    setDestinations(destinations.map(d =>
      d.id === id ? { ...d, comments: comment } : d
    ));
  };

  // Camera Handlers
  const handleCameraOpen = (destId: string) => {
    setActiveDestinationId(destId);
    if (blockUploads) {
      onAlert?.('Uploads Disabled', 'Storage Limit Reached. Uploads are currently disabled by Administrator.', 'warning');
      return;
    }

    // NEW: Check per-destination limit (Max 3)
    const dest = destinations.find(d => d.id === destId);
    const currentCount = (dest?.photos?.length || 0) + (pendingUploads[destId]?.length || 0);
    if (currentCount >= 3) {
      onAlert?.('Limit Reached', 'Maximum 3 photos per stop.', 'warning');
      return;
    }
    setShowCamera(true);
  };

  // ... (handleCameraCapture unchanged)
  const handleCameraCapture = (blobs: Blob[]) => {
    if (!activeDestinationId) return;
    const newUploads = blobs.map(b => ({
      blob: b,
      previewUrl: URL.createObjectURL(b)
    }));
    setPendingUploads(prev => ({
      ...prev,
      [activeDestinationId]: [...(prev[activeDestinationId] || []), ...newUploads]
    }));
  };

  // ... (handleRemovePendingPhoto unchanged)
  const handleRemovePendingPhoto = (destId: string, index: number) => {
    onConfirm(
      t('routes.discardPhoto', 'Discard Photo'),
      t('routes.discardPhotoConfirm', 'Are you sure you want to discard this unsaved photo?'),
      () => {
        setPendingUploads(prev => {
          const newPhotos = [...(prev[destId] || [])];
          URL.revokeObjectURL(newPhotos[index].previewUrl);
          newPhotos.splice(index, 1);
          return { ...prev, [destId]: newPhotos };
        });
      },
      'warning',
      t('common.discard', 'Discard')
    );
  };

  const handleRemoveExistingPhoto = (destId: string, photoUrl: string) => {
    onConfirm(
      'Delete Photo',
      'Are you sure you want to permanently delete this photo?',
      async () => {
        try {
          const fileRef = ref(storage, photoUrl);
          await deleteObject(fileRef);
        } catch (error: any) {
          if (error.code !== 'storage/object-not-found') {
            console.error("Error deleting photo:", error);
            onAlert?.('Error', "Failed to delete photo from server.", 'danger');
            return;
          }
        }

        setDestinations(prev => prev.map(d => {
          if (d.id === destId && d.photos) {
            return { ...d, photos: d.photos.filter(p => p !== photoUrl) };
          }
          return d;
        }));
      },
      'danger',
      'Delete'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!assignedTo) {
      onAlert?.('Missing Field', 'Please assign a driver to this route.', 'warning');
      return;
    }

    setIsUploading(true);

    try {
      let finalTitle = title;
      // ... (auto-id logic unchanged)
      if (!existingRoute && (!finalTitle || finalTitle.trim() === '')) {
        // ... (rest of logic same)
        try {
          const nextId = await getNextRouteId();
          // ... (same as before)
          const stopCount = destinations.length;
          const assigneeUser = users.find(u => u.id === assignedTo);
          let assigneeName = 'Unassigned';
          if (assigneeUser && assigneeUser.name) {
            const parts = assigneeUser.name.trim().split(/\s+/);
            if (parts.length >= 2) {
              assigneeName = `${parts[0].charAt(0)}.${parts[parts.length - 1]}`;
            } else {
              assigneeName = assigneeUser.name;
            }
          }
          const dateStr = format(new Date(), 'MMM.dd.yy');
          finalTitle = `Route #${nextId} | ${dateStr} | ${stopCount} Stops | ${assigneeName}`;
        } catch (err) {
          console.error("Auto-ID failed", err);
        }
      }

      // ... (rest of logic)
      const finalDestinations = await Promise.all(destinations.map(async (d, dIdx) => {
        const pending = pendingUploads[d.id] || [];

        let newPhotoUrls: string[] = [];
        if (pending.length > 0) {
          const uploadPromises = pending.map(async (p) => {
            const now = new Date();
            const year = now.getFullYear();
            const month = (now.getMonth() + 1).toString().padStart(2, '0');
            const day = now.getDate().toString().padStart(2, '0');

            const routeId = (finalTitle && finalTitle !== 'New Delivery Route')
              ? finalTitle.replace(/[^a-zA-Z0-9.-]/g, '_')
              : existingRoute?.id || 'Unassigned_Route';

            const sequence = (dIdx + 1).toString().padStart(2, '0');

            const customerName = allKnownCustomers.find(c => c.id === d.customerId)?.name || 'Unknown';
            const safeCustomerName = customerName.replace(/[^a-zA-Z0-9]/g, '-');

            const timestamp = format(now, 'HHmm');
            const randomSuffix = Math.random().toString(36).substr(2, 5);

            const fileName = `${sequence}-${safeCustomerName}_${timestamp}_${randomSuffix}.jpg`;
            // Hive-style partitioning: proofs/year=YYYY/month=MM/day=DD/filename.jpg
            const fileRef = ref(storage, `proofs/year=${year}/month=${month}/day=${day}/${fileName}`);

            const metadata = {
              customMetadata: {
                uploaderId: currentUser.id
              }
            };

            await uploadBytes(fileRef, p.blob, metadata);
            return await getDownloadURL(fileRef);
          });
          newPhotoUrls = await Promise.all(uploadPromises);
        }

        if (newPhotoUrls.length > 0) {
          return {
            ...d,
            photos: [...(d.photos || []), ...newPhotoUrls]
          };
        }
        return d;
      }));

      // Check if due date has effectively changed (by day)
      // If it hasn't, and we are editing an existing route, preserve the original timestamp to avoid security rule violations
      let finalDueDate = new Date(dueDate);
      if (existingRoute) {
        const originalDateStr = format(existingRoute.dueDate, 'yyyy-MM-dd');
        if (originalDateStr === dueDate) {
          finalDueDate = existingRoute.dueDate;
        }
      }

      const routeData = {
        title: finalTitle,
        description,
        assignedTo,
        dueDate: finalDueDate,
        status,
        destinations: finalDestinations,
        ...(existingRoute && { id: existingRoute.id, createdAt: existingRoute.createdAt, createdBy: existingRoute.createdBy })
      };

      // --- INVENTORY ADJUSTMENT LOGIC ---
      // We only deduct inventory for NEW items or Changed Quantities.
      // Doing this accurately without a backend transaction log is tricky.
      // SImplification for MVP: 
      // 1. Calculate TOTAL items needed for this route state.
      // 2. Calculate TOTAL items that were in the OLD route state (if exists).
      // 3. The difference is what we deduct/add.

      const newItemsMap: Record<string, number> = {};
      finalDestinations.forEach(d => {
        d.items?.forEach(i => {
          newItemsMap[i.productId] = (newItemsMap[i.productId] || 0) + i.quantity;
        });
      });

      const oldItemsMap: Record<string, number> = {};
      if (existingRoute && existingRoute.destinations) {
        existingRoute.destinations.forEach(d => {
          d.items?.forEach(i => {
            oldItemsMap[i.productId] = (oldItemsMap[i.productId] || 0) + i.quantity;
          });
        });
      }

      const adjustments: { productId: string, change: number }[] = [];

      // Calculate changes needed
      // All items in new map
      Object.keys(newItemsMap).forEach(pid => {
        const newQty = newItemsMap[pid];
        const oldQty = oldItemsMap[pid] || 0;
        const diff = newQty - oldQty;

        if (diff !== 0) {
          // If diff is positive (we added items), we need to DEDUCT from inventory (change is negative)
          // If diff is negative (we removed items), we need to ADD to inventory (change is positive)
          adjustments.push({ productId: pid, change: -diff });
        }
      });

      // All items that were in old map but are completely gone in new map
      Object.keys(oldItemsMap).forEach(pid => {
        if (!newItemsMap[pid]) {
          const oldQty = oldItemsMap[pid];
          // We removed this item completely, so we ADD back to inventory
          adjustments.push({ productId: pid, change: oldQty });
        }
      });

      if (adjustments.length > 0) {
        console.log("Adjusting Inventory:", adjustments);
        await ProductService.batchUpdateInventory(adjustments);
      }
      // ----------------------------------

      await onSave(routeData as any);
      onClose();
    } catch (error) {
      console.error("Failed to save route", error);
      onAlert?.('Error', "Failed to save route or update inventory.", 'danger');
    } finally {
      setIsUploading(false);
    }
  };

  // Fix: Handler for delete button
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (existingRoute && onDelete) {
      // onDelete in App.tsx already calls showConfirm, so we can just call it directly.
      // Wait, onDelete in App.tsx calls showConfirm.
      // If I call onDelete(id), it will trigger the confirmation modal from App.tsx.
      // So I don't need to wrap it in another confirm here IF onDelete handles it.
      // Let's check App.tsx again.
      // App.tsx: handleDeleteRoute calls showConfirm.
      // So here I should just call onDelete.
      onDelete(existingRoute.id);
    }
  };

  // Helper to get customer info
  const getCustomerInfo = (customerId: string) => {
    return allKnownCustomers.find(c => c.id === customerId);
  };



  // Permissions Logic
  const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR;
  const isViewer = currentUser.role === Role.VIEWER;
  const isAssignee = existingRoute?.assignedTo === currentUser.id;
  const isNewRoute = !existingRoute;

  // Allow editing if:
  // 1. User is Manager
  // 2. It is a new route (and user is not Viewer)
  // 3. User is the Assignee (and user is not Viewer)
  const canEditDetails = !isViewer && (isManager || isNewRoute || isAssignee);

  // Manager can always edit status.
  // Assigned Employee can toggle checkboxes which edits status indirectly.
  // Creator of new route can set initial status.
  const canEditStatus = !isViewer && (isManager || isAssignee || isNewRoute);

  const canSave = canEditDetails;
  const readOnlyMode = !canSave;

  const closeMap = () => {
    setShowMap(false);
    setIsMapExpanded(false);
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 animate-fadeIn overflow-hidden">
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-white md:bg-gray-50 max-w-7xl mx-auto w-full md:p-6">
        <div className="flex flex-col flex-1 h-full bg-white md:rounded-2xl shadow-sm border border-gray-200 overflow-hidden">

          {/* Map Comparison Overlay */}
          {showMap && (
            <div className="absolute inset-0 z-50 bg-white flex flex-col animate-fade-in">
              <div className="flex justify-between items-center p-4 border-b border-gray-100 shrink-0">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <MapIcon size={20} className="text-indigo-600" /> Route Comparison
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsMapExpanded(!isMapExpanded)}
                    className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                    title={isMapExpanded ? "Collapse View" : "Expand View"}
                  >
                    {isMapExpanded ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
                  </button>
                  <button onClick={closeMap} className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors">
                    <X size={24} />
                  </button>
                </div>
              </div>
              <div className={`flex-1 overflow-y-auto p-4 bg-gray-50 ${isMapExpanded ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-4'}`}>
                {/* Optimized View */}
                <div className={`bg-white p-3 rounded-xl shadow-sm border border-gray-200 flex flex-col transition-all duration-300 ${isMapExpanded ? 'h-full min-h-[400px]' : 'h-[300px]'}`}>
                  <div className="flex justify-between items-center mb-2 px-1 shrink-0">
                    <span className="text-sm font-medium text-green-700 flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-green-500" /> Optimized Route
                    </span>
                    <span className="text-xs text-gray-400">Current</span>
                  </div>
                  <div className="flex-1 w-full bg-gray-100 rounded-lg overflow-hidden border border-gray-100 relative z-0">
                    <RouteMap destinations={destinations} customers={customers} warehouseLocation={warehouseLocation} variant="optimized" />
                  </div>
                </div>

                {/* Original View */}
                <div className={`bg-white p-3 rounded-xl shadow-sm border border-gray-200 flex flex-col transition-all duration-300 ${isMapExpanded ? 'h-full min-h-[400px]' : 'h-[300px]'}`}>
                  <div className="flex justify-between items-center mb-2 px-1 shrink-0">
                    <span className="text-sm font-medium text-red-700 flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-red-500" /> Original Order
                    </span>
                    <span className="text-xs text-gray-400">Before Optimization</span>
                  </div>
                  <div className="flex-1 w-full bg-gray-100 rounded-lg overflow-hidden border border-gray-100 relative z-0">
                    <RouteMap destinations={originalDestinations} customers={customers} warehouseLocation={warehouseLocation} variant="original" />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 p-4 md:p-6 border-b border-gray-100 shrink-0 bg-white z-10">
            <button
              type="button"
              onClick={handleSafeClose}
              className="p-2 -ml-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft size={24} />
            </button>

            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              {existingRoute ? t('routes.editRoute') : t('routes.createNew')}
              {readOnlyMode && <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full flex items-center gap-1"><Lock size={12} /> {t('routes.readOnly')}</span>}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
            {/* Title Input - Read Only (Auto-Generated) */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">{t('routes.title')}</label>
              <div className="relative">
                <input
                  type="text"
                  value={existingRoute ? title : ''}
                  readOnly
                  disabled
                  placeholder={existingRoute ? '' : '(Auto-generated upon save)'}
                  className="w-full px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none"
                />
                {!existingRoute && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-xs text-indigo-500 font-medium italic">Auto-ID</span>
                  </div>
                )}
              </div>
              <p className="text-[10px] text-gray-400 italic">
                * Title is automatically generated with Route ID and Date.
              </p>
            </div>

            {/* Description with AI */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="block text-sm font-medium text-gray-700">{t('routes.description')}</label>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!canEditDetails}
                rows={3}
                className={`w-full px-4 py-2 rounded-lg border border-gray-200 outline-none transition-all resize-none ${canEditDetails ? 'focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200' : 'bg-gray-50 text-gray-500 cursor-not-allowed'
                  }`}
                placeholder={t('routes.descriptionPlaceholder')}
              />
            </div>

            {/* Customer Delivery Route */}
            <div className="space-y-3 bg-gray-50 p-3 md:p-4 rounded-xl border border-gray-100">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                  <RouteIcon size={14} className="text-indigo-500" /> {t('routes.deliveryRoute')}
                </label>
                <div className="flex items-center gap-2 flex-wrap justify-end">
                  {/* View Map Button - Only correct logic for visibility */}
                  {destinations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowMap(true)}
                      className="text-xs flex items-center gap-1 text-gray-600 hover:text-indigo-600 bg-white border border-gray-200 hover:bg-indigo-50 px-2 py-1 rounded transition-colors"
                      title="View Route Map"
                    >
                      <MapIcon size={12} /> Map
                    </button>
                  )}

                  {destinations.length > 2 && canEditDetails && (
                    <button
                      type="button"
                      onClick={optimizeRoute}
                      className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
                      title="Optimize route based on location"
                    >
                      <RouteIcon size={12} /> Optimize
                    </button>
                  )}
                  <span className="text-xs text-gray-500">{destinations.filter(d => d.isCompleted).length}/{destinations.length} {t('routes.done')}</span>
                </div>
              </div>

              {/* Add Destination (Manager Only) */}
              {canEditDetails && (
                <div className="flex gap-2 items-center">
                  <div className="flex-1">
                    <AsyncCustomerSelect
                      onSelect={handleAddDestination}
                      placeholder={t('routes.selectCustomer', 'Search Customer...')}
                    />
                  </div>
                </div>
              )}

              {/* Destinations List */}
              <div className="space-y-2">
                {destinations.length === 0 && (
                  <div className="text-xs text-center text-gray-400 py-2 italic">{t('routes.noCustomers')}</div>
                )}
                {destinations.map((dest, index) => {
                  const customer = getCustomerInfo(dest.customerId);

                  // Motion controls
                  const controls = useAnimation();

                  return (
                    <div key={dest.id} className="relative overflow-hidden rounded-lg mb-2">
                      {/* Swipe Backgrounds */}
                      {/* Swipe Backgrounds */}
                      <div className="absolute inset-0 flex z-0">
                        {/* Left Side (Complete/Undo) - Green/Amber */}
                        <div className={`flex-1 flex items-center justify-start pl-4 gap-2 text-white font-bold ${dest.isCompleted ? 'bg-amber-500' : 'bg-green-500'}`}>
                          {dest.isCompleted ? (
                            <>
                              <CircleDashed size={20} />
                              <span>Undo</span>
                            </>
                          ) : (
                            <>
                              <CheckSquare size={20} />
                              <span>Complete</span>
                            </>
                          )}
                        </div>

                        {/* Right Side (Delete) - Red */}
                        <div className={`flex-1 flex items-center justify-end pr-4 gap-2 text-white font-bold ${canEditDetails ? 'bg-red-500' : 'bg-gray-100'}`}>
                          {canEditDetails && (
                            <>
                              <span>Delete</span>
                              <Trash2 size={20} />
                            </>
                          )}
                        </div>
                      </div>

                      <motion.div
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        onDragEnd={async (event, info) => {
                          const offset = info.offset.x;
                          const threshold = 100;

                          if (offset > threshold && canEditStatus) {
                            // Swiped Right -> Complete/Undo
                            handleToggleDestination(dest.id);
                          } else if (offset < -threshold && canEditDetails) {
                            // Swiped Left -> Delete
                            handleRemoveDestination(event as any, dest.id);
                          }
                        }}
                        className="relative z-10 bg-white p-2.5 rounded-lg border border-gray-200 shadow-sm flex items-start gap-3"
                        style={{ x: 0 }}
                        whileDrag={{ scale: 1.02, cursor: 'grabbing' }}
                      >
                        <button
                          type="button"
                          disabled={!canEditStatus}
                          onClick={() => handleToggleDestination(dest.id)}
                          className={`mt-0.5 transition-colors shrink-0 ${canEditStatus ? 'text-indigo-600 hover:text-indigo-700 w-10 h-10 flex items-center justify-center' : 'text-gray-300 cursor-not-allowed w-10 h-10 flex items-center justify-center'}`}
                        >
                          {dest.isCompleted ? <CheckSquare size={18} /> : <Square size={18} />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className={`flex items-center gap-2 ${dest.isCompleted ? 'opacity-50' : ''}`}>
                            <span className="text-xs font-bold bg-gray-100 text-gray-600 px-1.5 rounded">#{index + 1}</span>
                            <span className={`font-medium text-sm truncate ${dest.isCompleted ? 'line-through' : 'text-gray-800'}`}>
                              {customer?.name || 'Unknown Customer'}
                            </span>
                            {customer && (
                              <div className={`w-2 h-2 rounded-full ${TAILWIND_COLORS[customer.color]?.bg500 || 'bg-gray-500'} shrink-0`} />
                            )}
                            {dest.isCompleted && dest.completedAt && (
                              <span className="text-[10px] text-gray-400 ml-auto">
                                {format(dest.completedAt, 'MMM d, HH:mm')}
                              </span>
                            )}
                          </div>
                          {customer?.address && (
                            <div className={`text-xs text-gray-500 flex items-center gap-1 mt-0.5 ${dest.isCompleted ? 'line-through opacity-75' : ''}`}>
                              <MapPin size={10} /> {customer.address}
                            </div>
                          )}

                          {/* Comment Input */}
                          <div className="mt-2 relative">
                            <MessageSquare size={12} className="absolute left-2 top-2 text-gray-400" />
                            <input
                              type="text"
                              value={dest.comments || ''}
                              onChange={(e) => handleDestinationCommentChange(dest.id, e.target.value)}
                              placeholder={t('routes.commentPlaceholder')}
                              disabled={!canEditStatus}
                              className="w-full pl-7 pr-3 py-1.5 text-xs rounded-md border border-gray-200 bg-gray-50 focus:bg-white focus:border-indigo-500 outline-none transition-colors placeholder-gray-400"
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>

                          {/* Photo Section */}
                          {(enableCamera || (dest.photos && dest.photos.length > 0) || (pendingUploads[dest.id] && pendingUploads[dest.id].length > 0)) && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {/* Existing Photos */}
                              {dest.photos && dest.photos.map((photoUrl, pIdx) => (
                                <div key={`existing-${pIdx}`} className="relative group w-12 h-12 rounded-lg overflow-hidden border border-gray-200 cursor-pointer">
                                  {/* Click image to View */}
                                  <img
                                    src={photoUrl}
                                    alt="Shelf"
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform group-hover:scale-110"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      window.open(photoUrl, '_blank');
                                    }}
                                  />

                                  {/* Delete Button (Overlay) */}
                                  {canEditDetails && (
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); handleRemoveExistingPhoto(dest.id, photoUrl); }}
                                      className="absolute top-0 right-0 p-1 bg-red-500/80 hover:bg-red-600 text-white rounded-bl-lg transition-opacity"
                                      title="Delete Photo"
                                    >
                                      <Trash2 size={10} />
                                    </button>
                                  )}
                                </div>
                              ))}

                              {/* Pending Photos */}
                              {pendingUploads[dest.id] && pendingUploads[dest.id].map((p, pIdx) => (
                                <div key={`pending-${pIdx}`} className="relative group w-12 h-12 rounded-lg overflow-hidden border border-indigo-200 ring-1 ring-indigo-500">
                                  <img src={p.previewUrl} alt="Pending" className="w-full h-full object-cover" />
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); handleRemovePendingPhoto(dest.id, pIdx); }}
                                    className="absolute top-0 right-0 p-1 bg-red-500/80 hover:bg-red-600 text-white rounded-bl-lg transition-opacity mb-4"
                                  >
                                    <X size={12} />
                                  </button>
                                  {/* Uploading Spinner if submitting */}
                                  {isUploading && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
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
                                    if (blockUploads) {
                                      alert("Storage Limit Reached. Uploads are currently disabled by Administrator.");
                                      return;
                                    }

                                    // NEW: Check per-destination limit (Max 3)
                                    const currentCount = (dest.photos?.length || 0) + (pendingUploads[dest.id]?.length || 0);
                                    if (currentCount >= 3) {
                                      alert("Limit Reached: Maximum 3 photos per stop.");
                                      return;
                                    }

                                    handleCameraOpen(dest.id);
                                  }}
                                  className={`w-12 h-12 rounded-lg border border-dashed flex flex-col items-center justify-center transition-colors ${blockUploads
                                    ? 'border-red-300 bg-red-50 text-red-400 cursor-not-allowed'
                                    : 'border-gray-300 text-gray-400 hover:text-indigo-600 hover:border-indigo-300 hover:bg-indigo-50'
                                    }`}
                                  title={blockUploads ? "Uploads Disabled" : "Take Photo (Max 3)"}
                                >
                                  {blockUploads ? <Lock size={16} /> : <Camera size={16} />}
                                  <span className="text-[9px] mt-0.5">{blockUploads ? 'Full' : 'Add'}</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {canEditDetails && (
                          <button
                            type="button"
                            onClick={(e) => handleRemoveDestination(e, dest.id)}
                            className="text-gray-400 hover:text-red-500 transition-colors shrink-0 p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}

                        {/* Products / Packing List Section */}
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">📦 {t('routes.packing.title')}</span>
                            {dest.isPacked && <span className="text-[10px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-medium">{t('routes.packing.packed')}</span>}
                          </div>

                          {/* Existing Items */}
                          <div className="space-y-1.5 mb-2">
                            {dest.items?.map((item: any, i: number) => (
                              <div key={i} className={`flex justify-between items-center text-sm px-2 py-1.5 rounded-md border transition-colors ${item.isVerified ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleItemVerify(dest.id, i)}
                                    disabled={!canEditStatus}
                                    className={`transition-colors ${item.isVerified ? 'text-green-600' : 'text-gray-300 hover:text-gray-400'}`}
                                  >
                                    {item.isVerified ? <CheckCircle size={16} /> : <Circle size={16} />}
                                  </button>
                                  <span className={`font-medium ${item.isVerified ? 'text-green-900' : 'text-gray-900'}`}>{item.quantity} {item.unit}</span>
                                  <span className={item.isVerified ? 'text-green-700' : 'text-gray-600'}>{item.name}</span>
                                </div>
                                {canEditDetails && (
                                  <button onClick={() => handleRemoveItem(dest.id, i)} className="text-gray-400 hover:text-red-500">
                                    <X size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                            {(!dest.items || dest.items.length === 0) && (
                              <div className="text-xs text-gray-400 italic pl-1">{t('routes.packing.noItems')}</div>
                            )}
                          </div>

                          {/* Add Item Form */}
                          {canEditDetails && (
                            <div className="flex items-center gap-2 mt-2">
                              <select
                                className="flex-1 text-xs px-2 py-1.5 border border-gray-200 rounded-md outline-none focus:border-indigo-500 bg-white"
                                value={productInputs[dest.id]?.productId || ''}
                                onChange={(e) => setProductInputs(prev => ({
                                  ...prev,
                                  [dest.id]: { ...(prev[dest.id] || { quantity: 1 }), productId: e.target.value }
                                }))}
                              >
                                <option value="">{t('routes.packing.selectProduct')}</option>
                                {products.map(p => (
                                  <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                                ))}
                              </select>
                              <input
                                type="number"
                                min="1"
                                className="w-16 text-xs px-2 py-1.5 border border-gray-200 rounded-md outline-none focus:border-indigo-500"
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
                                className={`p-1.5 rounded-md transition-colors ${productInputs[dest.id]?.productId ? 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200' : 'bg-gray-100 text-gray-300'}`}
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          )}
                        </div>

                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Assignee */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                  <UserIcon size={14} /> {t('routes.assignee')}
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  disabled={!canEditDetails}
                  className={`w-full px-3 py-2 rounded-lg border border-gray-200 outline-none ${canEditDetails ? 'bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200' : 'bg-gray-50 text-gray-500 cursor-not-allowed'
                    }`}
                >
                  <option value="">{t('routes.selectDriver', 'Select Driver...')}</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{formatName(u.name)}</option>
                  ))}
                </select>
              </div>

              {/* Created By */}
              {existingRoute && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                    <UserIcon size={14} className="text-gray-400" /> {t('routes.createdBy', 'Created By')}
                  </label>
                  <input
                    type="text"
                    value={allUsers.find(u => u.id === existingRoute.createdBy)?.name || t('common.unknown', 'Unknown')}
                    readOnly
                    disabled
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none"
                  />
                </div>
              )}

              {/* Due Date */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                  <CalendarIcon size={14} /> {t('routes.dueDate')}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  disabled={!canEditDetails}
                  className={`w-full px-3 py-2 rounded-lg border border-gray-200 outline-none ${canEditDetails ? 'bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200' : 'bg-gray-50 text-gray-500 cursor-not-allowed'
                    }`}
                />
              </div>
            </div>

            {/* Status - Read Only or Manual Override */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">{t('routes.status')}</label>
              <div className="flex gap-2">
                {(Object.values(Status) as Status[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={!canEditStatus}
                    onClick={() => setStatus(s)}
                    className={`flex-1 py-2 text-xs font-medium rounded-lg border transition-colors ${status === s
                      ? s === Status.COMPLETED
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-amber-50 border-amber-200 text-amber-700'
                      : canEditStatus
                        ? 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                        : 'bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed opacity-60'
                      }`}
                  >
                    {s.charAt(0) + s.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-gray-400 italic">
                {t('routes.statusNote')}
              </p>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 flex flex-wrap gap-3 shrink-0 pb-safe">
              {/* Fix: Added delete button if task exists and onDelete provided */}
              {canSave && existingRoute && onDelete && (
                <button
                  type="button"
                  onClick={handleDeleteClick}
                  className="px-3 py-2 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center"
                  title={t('common.delete')}
                >
                  <Trash2 size={18} />
                </button>
              )}
              <button
                type="button"
                onClick={handleSafeClose}
                className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors"
              >
                {canSave ? t('common.cancel') : t('common.close')}
              </button>
              {canSave && (
                <button
                  type="submit"
                  disabled={isUploading}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium shadow-lg transition-all flex items-center justify-center gap-2 ${isUploading
                    ? 'bg-indigo-400 text-indigo-100 cursor-wait'
                    : 'bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white shadow-md hover:shadow-xl hover:scale-[1.02]'
                    }`}
                >
                  {isUploading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>{existingRoute ? t('common.saving', 'Updating...') : t('common.creating', 'Creating...')}</span>
                    </>
                  ) : (
                    existingRoute ? t('routes.update') : t('routes.create')
                  )}
                </button>
              )}
            </div>
          </form>

          {/* Camera Modal Overlay */}
          {showCamera && activeDestinationId && currentUser && (
            <CameraCapture
              isOpen={showCamera}
              onClose={() => setShowCamera(false)}
              onCapture={handleCameraCapture}
              currentUser={currentUser}
              gpsLocation={
                customers.find(c => c.id === destinations.find(d => d.id === activeDestinationId)?.customerId)?.coordinates
                  ? customers.find(c => c.id === destinations.find(d => d.id === activeDestinationId)?.customerId)?.coordinates
                  : undefined
              }
              locationName={customers.find(c => c.id === destinations.find(d => d.id === activeDestinationId)?.customerId)?.name}
              maxPhotos={3 - ((destinations.find(d => d.id === activeDestinationId)?.photos?.length || 0) + (pendingUploads[activeDestinationId]?.length || 0))}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default RouteEditor;
