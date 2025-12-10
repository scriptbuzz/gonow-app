import React, { useState, useEffect } from 'react';
import { X, Calendar as CalendarIcon, User as UserIcon, Lock, MapPin, Plus, Trash2, CheckSquare, Square, Route, MessageSquare, Map as MapIcon, Maximize2, Minimize2 } from 'lucide-react';
import { Todo, User, Status, Role, TaskCategory, DeliveryDestination } from '../types';
import { format } from 'date-fns';
import { formatName } from '../utils';
import { useTranslation } from 'react-i18next';
import { ModalVariant } from './ConfirmationModal';
import { getDeliveryConfig } from '../services/TaskService';
import RouteMap from './RouteMap';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Omit<Todo, 'id' | 'createdAt'> | Todo) => void;
  onDelete?: (id: string) => void;
  users: User[];
  categories: TaskCategory[];
  currentUser: User;
  existingTask?: Todo | null;
  initialAssigneeId?: string | null;
  initialDestinations?: DeliveryDestination[];
  onConfirm: (title: string, message: string, onConfirm: () => void, variant?: ModalVariant, confirmLabel?: string) => void;
}

const TAILWIND_COLORS: Record<string, { bg500: string }> = {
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

const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, onSave, onDelete, users, categories, currentUser, existingTask, initialAssigneeId, initialDestinations, onConfirm }) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [status, setStatus] = useState<Status>(Status.PENDING);
  const [destinations, setDestinations] = useState<DeliveryDestination[]>([]);
  const [selectedCustomerToAdd, setSelectedCustomerToAdd] = useState('');

  // New State for Map Features
  const [originalDestinations, setOriginalDestinations] = useState<DeliveryDestination[]>([]);
  const [showMap, setShowMap] = useState(false);
  const [warehouseLocation, setWarehouseLocation] = useState<{ lat: number, lng: number } | null>(null);
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  // Fetch warehouse config on open
  useEffect(() => {
    if (isOpen) {
      getDeliveryConfig().then(config => {
        if (config?.warehouseLocation?.coordinates) {
          setWarehouseLocation(config.warehouseLocation.coordinates);
        }
      });
    }
  }, [isOpen]);

  // Reset or populate form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (existingTask) {
        setTitle(existingTask.title);
        setDescription(existingTask.description);
        setAssigneeId(existingTask.assigneeId);
        setDueDate(format(existingTask.dueDate, 'yyyy-MM-dd'));
        setStatus(existingTask.status);
        setDestinations(existingTask.destinations || []);
        // If we are editing, we treat the current state as "original" until optimized again
        setOriginalDestinations(existingTask.destinations || []);
      } else {
        setTitle('');
        setDescription('');
        // If current user is Employee, default to them. Otherwise use initialAssigneeId or find first employee.
        // Default assignee to current user
        setAssigneeId(initialAssigneeId || currentUser.id);
        setDueDate(format(new Date(), 'yyyy-MM-dd'));
        setStatus(Status.PENDING);
        setDestinations(initialDestinations || []);
        setOriginalDestinations(initialDestinations || []);
      }
      setSelectedCustomerToAdd('');
      setShowMap(false);
      setIsMapExpanded(false);
    }
  }, [isOpen, existingTask, users, initialAssigneeId, initialDestinations]);

  // ... (keep existing effects and handlers) ...

  // (This needs to be updated to match the existing component's internal logic, 
  // but for a replace_file_content I can just provide the top block if I match carefully.
  // The issue is I need to replace the Map Overlay part too.
  // I will skip the unchanged middle parts in my instruction if possible but `replace_file_content` 
  // requires a contiguous block.
  // I'll assume the imports and state setup is safe to replace as above.

  // Actually, I can use two replace calls or one big one. 
  // Let's scroll down to the Map Overlay in the render.)

  // Wait, I can't use "..." comments in ReplacementContent effectively if I am replacing the WHOLE top block.
  // I must provide valid code.
  // I will just replace the top block first to fix imports.

  // Reset or populate form when modal opens
  useEffect(() => {
    if (isOpen) {
      if (existingTask) {
        setTitle(existingTask.title);
        setDescription(existingTask.description);
        setAssigneeId(existingTask.assigneeId);
        setDueDate(format(existingTask.dueDate, 'yyyy-MM-dd'));
        setStatus(existingTask.status);
        setDestinations(existingTask.destinations || []);
        // If we are editing, we treat the current state as "original" until optimized again
        setOriginalDestinations(existingTask.destinations || []);
      } else {
        setTitle('');
        setDescription('');
        // If current user is Employee, default to them. Otherwise use initialAssigneeId or find first employee.
        // Default assignee to current user
        setAssigneeId(initialAssigneeId || currentUser.id);
        setDueDate(format(new Date(), 'yyyy-MM-dd'));
        setStatus(Status.PENDING);
        setDestinations(initialDestinations || []);
        setOriginalDestinations(initialDestinations || []);
      }
      setSelectedCustomerToAdd('');
      setShowMap(false);
    }
  }, [isOpen, existingTask, users, initialAssigneeId, initialDestinations]);

  // Auto-update status based on destinations completion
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

  const handleAddDestination = () => {
    if (!selectedCustomerToAdd) return;

    const newDest: DeliveryDestination = {
      id: Math.random().toString(36).substr(2, 9),
      customerId: selectedCustomerToAdd,
      isCompleted: false
    };
    setDestinations([...destinations, newDest]);
    setSelectedCustomerToAdd('');
  };

  const handleRemoveDestination = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    onConfirm(
      'Remove Stop',
      t('tasks.removeStopConfirm'),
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

  // Calculate straight-line distance (Haversine formula)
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

  // 2-Opt Swap Heuristic to untangle routes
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

  const optimizeRoute = async () => {
    if (destinations.length < 2) return;

    setOriginalDestinations([...destinations]);

    // 1. Prepare Data
    const validDestinations = destinations.map(d => {
      const cat = categories.find(c => c.id === d.customerId);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const taskData = {
      title,
      description,
      assigneeId,
      dueDate: new Date(dueDate),
      status,
      destinations,
      ...(existingTask && { id: existingTask.id, createdAt: existingTask.createdAt })
    };

    onSave(taskData as any);
    onClose();
  };

  // Fix: Handler for delete button
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (existingTask && onDelete) {
      // onDelete in App.tsx already calls showConfirm, so we can just call it directly.
      // Wait, onDelete in App.tsx calls showConfirm.
      // If I call onDelete(id), it will trigger the confirmation modal from App.tsx.
      // So I don't need to wrap it in another confirm here IF onDelete handles it.
      // Let's check App.tsx again.
      // App.tsx: handleDeleteTask calls showConfirm.
      // So here I should just call onDelete.
      onDelete(existingTask.id);
    }
  };

  // Helper to get customer info
  const getCustomerInfo = (customerId: string) => {
    return categories.find(c => c.id === customerId);
  };

  if (!isOpen) return null;

  // Permissions Logic
  const isManager = currentUser.role === Role.MANAGER || currentUser.role === Role.ADMINISTRATOR;
  const isViewer = currentUser.role === Role.VIEWER;
  const isAssignee = existingTask?.assigneeId === currentUser.id;
  const isNewTask = !existingTask;

  // Allow editing if:
  // 1. User is Manager
  // 2. It is a new task (and user is not Viewer)
  // 3. User is the Assignee (and user is not Viewer)
  const canEditDetails = !isViewer && (isManager || isNewTask || isAssignee);

  // Manager can always edit status.
  // Assigned Employee can toggle checkboxes which edits status indirectly.
  // Creator of new task can set initial status.
  const canEditStatus = !isViewer && (isManager || isAssignee || isNewTask);

  const canSave = canEditDetails;
  const readOnlyMode = !canSave;

  const closeMap = () => {
    setShowMap(false);
    setIsMapExpanded(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-sm md:p-4 transition-all duration-300">
      <div className={`bg-white w-full h-full md:h-auto md:max-h-[90vh] md:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-slide-up-mobile md:animate-fade-in relative transition-all duration-300 ${isMapExpanded ? 'md:max-w-6xl w-full' : 'md:max-w-md'}`}>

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
                  <RouteMap destinations={destinations} categories={categories} warehouseLocation={warehouseLocation} variant="optimized" />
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
                  <RouteMap destinations={originalDestinations} categories={categories} warehouseLocation={warehouseLocation} variant="original" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-100 shrink-0">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            {existingTask ? t('tasks.editTask') : t('tasks.createNew')}
            {readOnlyMode && <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full flex items-center gap-1"><Lock size={10} /> {t('tasks.readOnly')}</span>}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {/* Title Input - Read Only (Auto-Generated) */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">{t('tasks.title')}</label>
            <div className="relative">
              <input
                type="text"
                value={existingTask ? title : ''}
                readOnly
                disabled
                placeholder={existingTask ? '' : '(Auto-generated upon save)'}
                className="w-full px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none"
              />
              {!existingTask && (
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
              <label className="block text-sm font-medium text-gray-700">{t('tasks.description')}</label>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!canEditDetails}
              rows={3}
              className={`w-full px-4 py-2 rounded-lg border border-gray-200 outline-none transition-all resize-none ${canEditDetails ? 'focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200' : 'bg-gray-50 text-gray-500 cursor-not-allowed'
                }`}
              placeholder={t('tasks.descriptionPlaceholder')}
            />
          </div>

          {/* Customer Delivery Route */}
          <div className="space-y-3 bg-gray-50 p-3 md:p-4 rounded-xl border border-gray-100">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                <Route size={14} className="text-indigo-500" /> {t('tasks.deliveryRoute')}
              </label>
              <div className="flex items-center gap-2">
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
                    <Route size={12} /> Optimize
                  </button>
                )}
                <span className="text-xs text-gray-500">{destinations.filter(d => d.isCompleted).length}/{destinations.length} {t('tasks.done')}</span>
              </div>
            </div>

            {/* Add Destination (Manager Only) */}
            {canEditDetails && (
              <div className="flex gap-2">
                <select
                  value={selectedCustomerToAdd}
                  onChange={(e) => setSelectedCustomerToAdd(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-200 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 bg-white min-w-0"
                >
                  <option value="">{t('tasks.selectCustomer')}</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddDestination}
                  disabled={!selectedCustomerToAdd}
                  className={`px-3 py-2 rounded-lg transition-colors ${selectedCustomerToAdd ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                >
                  <Plus size={18} />
                </button>
              </div>
            )}

            {/* Destinations List */}
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {destinations.length === 0 && (
                <div className="text-xs text-center text-gray-400 py-2 italic">{t('tasks.noCustomers')}</div>
              )}
              {destinations.map((dest, index) => {
                const customer = getCustomerInfo(dest.customerId);
                return (
                  <div key={dest.id} className="flex items-start gap-3 bg-white p-2.5 rounded-lg border border-gray-200 shadow-sm">
                    <button
                      type="button"
                      disabled={!canEditStatus}
                      onClick={() => handleToggleDestination(dest.id)}
                      className={`mt-0.5 transition-colors shrink-0 ${canEditStatus ? 'text-indigo-600 hover:text-indigo-700' : 'text-gray-300 cursor-not-allowed'}`}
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
                          placeholder={t('tasks.commentPlaceholder')}
                          disabled={!canEditStatus}
                          className="w-full pl-7 pr-3 py-1.5 text-xs rounded-md border border-gray-200 bg-gray-50 focus:bg-white focus:border-indigo-500 outline-none transition-colors placeholder-gray-400"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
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
                <UserIcon size={14} /> {t('tasks.assignee')}
              </label>
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={!canEditDetails}
                className={`w-full px-3 py-2 rounded-lg border border-gray-200 outline-none ${canEditDetails ? 'bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200' : 'bg-gray-50 text-gray-500 cursor-not-allowed'
                  }`}
              >
                {users.map(u => (
                  <option key={u.id} value={u.id}>{formatName(u.name)}</option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 flex items-center gap-1">
                <CalendarIcon size={14} /> {t('tasks.dueDate')}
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
            <label className="block text-sm font-medium text-gray-700">{t('tasks.status')}</label>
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
              {t('tasks.statusNote')}
            </p>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 flex gap-3 shrink-0 pb-safe">
            {/* Fix: Added delete button if task exists and onDelete provided */}
            {canSave && existingTask && onDelete && (
              <button
                type="button"
                onClick={handleDeleteClick}
                className="px-3 py-2 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors flex items-center justify-center"
                title="Delete Task"
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition-colors"
            >
              {canSave ? t('common.cancel') : t('common.close')}
            </button>
            {canSave && (
              <button
                type="submit"
                className="flex-1 px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:scale-[1.02]"
              >
                {existingTask ? t('tasks.update') : t('tasks.create')}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
