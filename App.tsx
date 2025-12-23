
import React, { useState, useMemo, useEffect } from 'react';

import {

  Calendar as CalendarIcon,
  Plus,
  ChevronLeft,
  ChevronRight,
  Users,
  LogOut,
  Building2,
  Menu,
  X,
  BarChart,
  Filter,
  HelpCircle,
  Info,
  Settings,
  Activity,
  Package,
  Box,
  ClipboardList
} from 'lucide-react';
import { format, addMonths, subMonths, addWeeks, subWeeks, addDays, subDays, startOfDay, isAfter, isBefore, endOfDay } from 'date-fns';
import { enUS, ar } from 'date-fns/locale';
import { User, Role, Route, Status, ViewMode, Customer, DeliveryDestination } from './types';
import { ModalVariant } from './components/ConfirmationModal';
const CalendarView = React.lazy(() => import('./components/CalendarView'));
const RouteEditor = React.lazy(() => import('./components/RouteEditor').then(module => ({ default: module.RouteEditor })));
const UserManagement = React.lazy(() => import('./components/UserManagement'));
const CustomerManagement = React.lazy(() => import('./components/CustomerManagement'));
const UserModal = React.lazy(() => import('./components/UserModal'));
const ConfirmationModal = React.lazy(() => import('./components/ConfirmationModal'));
const Auth = React.lazy(() => import('./components/Auth'));
import { useAuth } from './contexts/AuthContext';
const Reporting = React.lazy(() => import('./components/Reporting'));
const About = React.lazy(() => import('./components/About'));
const AppStatus = React.lazy(() => import('./components/AppStatus'));
const SystemSettings = React.lazy(() => import('./components/SystemSettings'));
import { ProductManagement } from './components/ProductManagement';
import { WarehouseView } from './components/WarehouseView';
import { db, auth } from './services/firebase';
import { collection, onSnapshot, doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';

import { getInitials, formatName, getFriendlyErrorMessage } from './utils';
import LanguageSwitcher from './components/LanguageSwitcher';
const HelpModal = React.lazy(() => import('./components/HelpModal'));
import { useTranslation } from 'react-i18next';
import { version } from './package.json';
import { getNextRouteId } from './services/RouteService';
import LoadingScreen from './components/LoadingScreen';







type AppView = 'CALENDAR' | 'TEAM' | 'CUSTOMERS' | 'REPORTS' | 'ABOUT' | 'APP_STATUS' | 'SETTINGS' | 'PRODUCTS' | 'WAREHOUSE' | 'ROUTE_EDITOR';

const App = () => {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language === 'ar' ? ar : enUS;

  // --- State ---
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const { currentUser: firebaseUser, loading } = useAuth();

  const [routes, setRoutes] = useState<Route[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Navigation state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState(true);
  const [currentView, setCurrentView] = useState<AppView>('CALENDAR');
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.WEEK);
  const [currentDate, setCurrentDate] = useState(new Date());

  // --- Filters ---
  const [statusFilter, setStatusFilter] = useState<'ALL' | Status>('ALL');
  const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
  const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);


  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [initialAssigneeId, setInitialAssigneeId] = useState<string | null>(null);
  const [initialDestinations, setInitialDestinations] = useState<DeliveryDestination[]>([]);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // Subscribe to users collection
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = onSnapshot(collection(db, 'users'), (snapshot) => {
      const fetchedUsers: User[] = [];
      snapshot.forEach((doc) => {
        fetchedUsers.push(doc.data() as User);
      });
      setUsers(fetchedUsers);
    });

    return () => unsubscribe();
  }, [firebaseUser]);

  // Sync current user to Firestore
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const syncUser = async () => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);

        unsubscribe = onSnapshot(userRef, async (userSnap) => {
          if (userSnap.exists()) {
            const userData = userSnap.data() as User;
            setCurrentUser(userData);

            // Only redirect if this is the first load (to avoid jumping around on updates)
            // For now, we keep the simple logic, as updates are rare
          } else {
            // Only create if it truly doesn't exist AND we haven't already locally
            // But usually Auth.tsx handles creation now. 
            // For safety, checks should be careful not to overwrite meaningful data from Auth.tsx
            // If Auth.tsx writes it, snapshot will fire again.

            // However, if we are here, it means doc doesn't exist.
            // We create it.
            const newUser: User = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || firebaseUser.phoneNumber || 'New User',
              email: firebaseUser.email || '',
              phoneNumber: firebaseUser.phoneNumber || '',
              password: '',
              role: Role.PENDING // Default role for new signups
            };
            await setDoc(userRef, newUser);
            // Snapshot will fire again with the new user
          }
        });
      } else {
        setCurrentUser(null);
      }
    };

    syncUser();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [firebaseUser]);
  // Subscribe to customers
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = onSnapshot(collection(db, 'customers'), (snapshot) => {
      const fetchedCustomers: Customer[] = [];
      snapshot.forEach((doc) => {
        fetchedCustomers.push(doc.data() as Customer);
      });
      setCustomers(fetchedCustomers);
    });
    return () => unsubscribe();
  }, [firebaseUser]);

  // Subscribe to routes
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = onSnapshot(collection(db, 'routes'), (snapshot) => {
      const fetchedRoutes: Route[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        fetchedRoutes.push({
          ...data,
          dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : new Date(data.dueDate),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt),
          destinations: data.destinations?.map((d: any) => ({
            ...d,
            completedAt: d.completedAt?.toDate ? d.completedAt.toDate() : (d.completedAt ? new Date(d.completedAt) : undefined)
          })) || []
        } as Route);
      });
      setRoutes(fetchedRoutes);
    });
    return () => unsubscribe();
  }, [firebaseUser]);



  // --- Generic Modal State ---
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: ModalVariant;
    showCancel: boolean;
    confirmLabel?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'info',
    showCancel: true,
    onConfirm: () => { },
  });

  const showAlert = (title: string, message: string, variant: ModalVariant = 'info') => {
    setModalConfig({
      isOpen: true,
      title,
      message,
      variant,
      showCancel: false,
      confirmLabel: 'OK',
      onConfirm: () => setModalConfig(prev => ({ ...prev, isOpen: false })),
    });
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void, variant: ModalVariant = 'warning', confirmLabel = 'Confirm') => {
    setModalConfig({
      isOpen: true,
      title,
      message,
      variant,
      showCancel: true,
      confirmLabel,
      onConfirm,
    });
  };

  // --- Helpers ---
  const isManager = currentUser?.role === Role.MANAGER || currentUser?.role === Role.ADMINISTRATOR;

  // ... (visibleTodos logic)

  // ... (handleLogin, handleLogout, handlePrev, handleNext)

  // --- Task CRUD ---
  // ... (handleSaveTask, handleDeleteTask, handleTaskClick)

  // Pre-fill task modal from selected customers
  // Pre-fill route modal from selected customers
  const handleCreateRouteFromCustomers = (customerIds: string[]) => {
    // Logic to open modal with selected customers
    // We can pass this as initial destinations
    const initialDests: DeliveryDestination[] = customerIds.map(id => ({
      id: crypto.randomUUID(),
      customerId: id,
      isCompleted: false
    }));

    setInitialDestinations(initialDests);
    setInitialAssigneeId(undefined); // Or current user?
    setSelectedRoute(null);
    setCurrentView('ROUTE_EDITOR');
  };

  const handleCreateRouteClick = (assigneeId?: string) => {
    setInitialDestinations([]);
    setInitialAssigneeId(assigneeId);
    setSelectedRoute(null);
    setCurrentView('ROUTE_EDITOR');
  };

  // Filter routes based on user role, status and optional date range
  const visibleRoutes = useMemo(() => {
    if (!currentUser) return [];

    // Start from role-based visibility
    let list = routes;
    if (currentUser.role === Role.EMPLOYEE) {
      list = list.filter(t => t.assignedTo === currentUser.id);
    }

    // Apply status filter
    if (statusFilter !== 'ALL') {
      list = list.filter(t => t.status === statusFilter);
    }

    // Apply date range (inclusive)
    if (filterStartDate) {
      const s = startOfDay(filterStartDate);
      list = list.filter(t => !isBefore(t.dueDate, s));
    }
    if (filterEndDate) {
      const e = endOfDay(filterEndDate);
      list = list.filter(t => !isAfter(t.dueDate, e));
    }

    return list;
  }, [routes, currentUser, statusFilter, filterStartDate, filterEndDate]);

  // Derived list of business users (excluding Administrators)
  const businessUsers = useMemo(() => {
    return users.filter(user => user.role !== Role.ADMINISTRATOR);
  }, [users]);

  // --- Authentication ---
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setCurrentView('CALENDAR');
    // Reset date to today
    setCurrentDate(new Date());

    // Default to WEEK view for all users
    setViewMode(ViewMode.WEEK);
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      setCurrentUser(null);
      setCurrentView('CALENDAR');
      setIsMobileMenuOpen(false);
    } catch (error) {
      console.error("Error logging out", error);
    }
  };

  // --- Calendar Nav Handlers ---
  const handlePrev = () => {
    if (viewMode === ViewMode.MONTH) setCurrentDate(subMonths(currentDate, 1));
    else if (viewMode === ViewMode.WEEK) setCurrentDate(subWeeks(currentDate, 1));
    else setCurrentDate(subDays(currentDate, 1));
  };

  const handleNext = () => {
    if (viewMode === ViewMode.MONTH) setCurrentDate(addMonths(currentDate, 1));
    else if (viewMode === ViewMode.WEEK) setCurrentDate(addWeeks(currentDate, 1));
    else setCurrentDate(addDays(currentDate, 1));
  };

  // --- Route CRUD ---
  const handleSaveRoute = async (routeData: Omit<Route, 'id' | 'createdAt'> | Route) => {
    try {
      // Sanitize destinations to remove undefined values
      const sanitizedDestinations = routeData.destinations.map(d => ({
        ...d,
        comments: d.comments || null,
        completedAt: d.completedAt || null
      }));

      // Auto-generate title if empty
      let finalTitle = routeData.title;
      if (!finalTitle || finalTitle.trim() === '') {
        // Use Atomic Counter for Route ID
        try {
          // Only generate ID for new routes or if explicitly empty on edit (rare)
          // Ideally we only want to burn an ID for NEW routes.
          // But here we are in handleSaveRoute.
          // If it's an existing route and title is cleared, do we generate a NEW ID?
          // Probably better to only do this for NEW routes to avoid re-numbering old routes accidentally.
          // But the user logic is "autogenerate content".

          if (!('id' in routeData)) {
            // It is a new route
            const routeId = await getNextRouteId();
            const stopCount = sanitizedDestinations.length;

            const assigneeUser = users.find(u => u.id === routeData.assignedTo);
            let assigneeName = 'Unassigned';
            if (assigneeUser && assigneeUser.name) {
              const parts = assigneeUser.name.trim().split(/\s+/);
              if (parts.length >= 2) {
                assigneeName = `${parts[0].charAt(0)}.${parts[parts.length - 1]}`;
              } else {
                assigneeName = assigneeUser.name;
              }
            } else if (routeData.assignedTo) {
              // Fallback if user not found in local 'users' state yet, but ID exists
              assigneeName = 'Assigned';
            }

            const dateStr = format(new Date(), 'MMM.dd.yy');
            finalTitle = `Rt#${routeId} | ${dateStr} | ${stopCount} Stops | ${assigneeName}`;
          } else {
            // Existing route with empty title - fallback to date fallback or keep old behavior?
            // Let's stick to the requested format but maybe we shouldn't burn a new ID?
            // If we are editing, we probably shouldn't change the Route ID if it was already set.
            // But if it was empty, we need something.
            // Let's assume for editing we use a timestamp fallback to avoid burning transaction IDs,
            // OR we just assume this flows mostly for new routes.
            // Let's use the date fallback for EDITS to be safe, or fetch the next ID if they really want it.
            // User Query: "autogen IDs... for the next delivery route". Implies creation.

            // For safety: If editing and empty, use Date fallback.
            const dateToUse = new Date();
            const dateStr = format(dateToUse, 'EEE MMM dd yyyy hh:mm a');
            if (sanitizedDestinations.length > 0) {
              const firstCustomer = customers.find(c => c.id === sanitizedDestinations[0].customerId);
              const customerName = firstCustomer ? firstCustomer.name : 'Unknown';
              finalTitle = `Delivery for ${customerName} - ${dateStr}`;
            } else {
              finalTitle = `Daily route manifest for ${dateStr}`;
            }
          }
        } catch (e) {
          console.error("Failed to generate route ID", e);
          const dateToUse = new Date();
          finalTitle = `Route ${format(dateToUse, 'yyyyMMdd-HHmm')} (Fallback)`;
        }
      }

      // Auto-generate description if empty
      let finalDescription = routeData.description;
      if ((!finalDescription || finalDescription.trim() === '') && sanitizedDestinations.length > 0) {
        const routeList = sanitizedDestinations.map((d, index) => {
          const customer = customers.find(c => c.id === d.customerId);
          const name = customer ? customer.name : 'Unknown Customer';
          return `${index + 1}. ${name}`;
        }).join('\n');
        finalDescription = `Original Route:\n${routeList}`;
      }

      const sanitizedRouteData = {
        ...routeData,
        title: finalTitle,
        description: finalDescription,
        destinations: sanitizedDestinations
      };

      if ('id' in routeData) {
        // Update existing route
        const routeRef = doc(db, 'routes', routeData.id);
        await setDoc(routeRef, {
          ...sanitizedRouteData,
          dueDate: routeData.dueDate, // Firestore handles Date objects
        }, { merge: true });
      } else {
        // Create new route with auto-generated ID
        const newRouteId = doc(collection(db, 'routes')).id;
        const newRoute: Route = {
          ...sanitizedRouteData,
          id: newRouteId,
          createdAt: new Date(),
          createdBy: currentUser?.id || 'system'
        } as Route;

        await setDoc(doc(db, 'routes', newRouteId), newRoute);
      }

      // Switch to calendar view and set date to route's due date
      setCurrentView('CALENDAR');
      setCurrentDate(routeData.dueDate);
      setViewMode(ViewMode.DAY); // Switch to Day view for better visibility

      setSelectedRoute(null);
      showAlert('Success', 'Delivery route saved successfully', 'success');
    } catch (error) {
      console.error("Error saving route:", error);
      showAlert("Error", getFriendlyErrorMessage(error), 'danger');
    }
  };

  const handleDeleteRoute = (routeId: string) => {
    showConfirm(
      'Delete Route',
      'Are you sure you want to delete this route?',
      async () => {
        try {
          await deleteDoc(doc(db, 'routes', routeId));
          setCurrentView('CALENDAR');
          setSelectedRoute(null);
          showAlert('Success', 'Route deleted successfully', 'success');
        } catch (error) {
          console.error("Error deleting route:", error);
          showAlert('Error', getFriendlyErrorMessage(error), 'danger');
        }
      },
      'danger',
      'Delete'
    );
  };

  const handleRouteClick = (route: Route) => {
    setSelectedRoute(route);
    setInitialAssigneeId(null);
    setInitialDestinations([]);
    setCurrentView('ROUTE_EDITOR');
  };



  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // --- User CRUD ---
  const handleSaveUser = async (userData: Omit<User, 'id'> | User) => {
    try {
      if ('id' in userData) {
        // Update existing user
        const userRef = doc(db, 'users', userData.id);
        await setDoc(userRef, userData, { merge: true });

        // Optimistic update (though subscription will handle it)
        setUsers(prev => prev.map(u => u.id === userData.id ? { ...u, ...userData } : u));
        if (currentUser && currentUser.id === userData.id) {
          setCurrentUser({ ...currentUser, ...userData } as User);
        }
      } else {
        // Create new user
        // 1. Create in Firebase Auth
        const { createSecondaryUser } = await import('./services/adminService');
        // Use a default password if not provided (should be handled in UI ideally)
        const password = userData.password || 'password123';
        const newUserAuth = await createSecondaryUser(userData.email, password, userData.name);

        // 2. Create in Firestore
        const newUser: User = {
          ...userData,
          id: newUserAuth.uid,
          password: '', // Don't store password in Firestore
        };

        await setDoc(doc(db, 'users', newUser.id), newUser);

        // Optimistic update
        setUsers(prev => [...prev, newUser]);
      }
      setSelectedUser(null);
    } catch (error: any) {
      console.error("Error saving user:", error);
      showAlert("Error", getFriendlyErrorMessage(error), 'danger');
    }
  };

  const handleDeleteUser = (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      setUserToDelete(user);
      setIsDeleteModalOpen(true);
    }
  };

  const confirmDeleteUser = async () => {
    if (userToDelete) {
      try {
        await deleteDoc(doc(db, 'users', userToDelete.id));
        // Optimistic update
        setUsers(prev => prev.filter(u => u.id !== userToDelete.id));
        showAlert('Success', 'Team member deleted successfully', 'success');
      } catch (error) {
        console.error("Error deleting user:", error);
        showAlert('Error', getFriendlyErrorMessage(error), 'danger');
      } finally {
        setUserToDelete(null);
        setIsDeleteModalOpen(false);
      }
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsUserModalOpen(true);
  };

  const handleAddUserClick = () => {
    setSelectedUser(null);
    setIsUserModalOpen(true);
  };

  // --- Customer CRUD ---
  const handleAddCustomer = async (customer: Omit<Customer, 'id'>) => {
    try {
      const newCustId = doc(collection(db, 'customers')).id;
      const newCustomer: Customer = {
        ...customer,
        id: newCustId
      };
      await setDoc(doc(db, 'customers', newCustId), newCustomer);
    } catch (error: any) {
      console.error("Error adding customer:", error);
      showAlert("Error", getFriendlyErrorMessage(error), 'danger');
    }
  };

  const handleUpdateCustomer = async (customer: Customer) => {
    try {
      const custRef = doc(db, 'customers', customer.id);
      await setDoc(custRef, customer, { merge: true });
    } catch (error) {
      console.error("Error updating customer:", error);
    }
  };

  const handleDeleteCustomer = (id: string) => {
    showConfirm(
      'Delete Customer',
      'Delete this customer? Tasks associated with them will lose the customer label.',
      async () => {
        try {
          await deleteDoc(doc(db, 'customers', id));
          showAlert('Success', 'Customer deleted successfully', 'success');
        } catch (error) {
          console.error("Error deleting customer:", error);
          showAlert('Error', getFriendlyErrorMessage(error), 'danger');
        }
      },
      'danger',
      'Delete'
    );
  };

  // --- Sidebar Content (Reusable) ---
  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b border-gray-100 flex justify-between items-center">
        <div className="flex items-center gap-3 text-indigo-600 font-bold text-xl">
          <img src="/logo.png" alt="GoNow Logo" className="w-8 h-8 object-contain" />
          <div className="flex flex-col">
            <span>{t('appTitle')}</span>
            <span className="text-[10px] text-gray-400 font-normal">v{version}</span>
          </div>
        </div>
        <button className="md:hidden text-gray-500" onClick={() => setIsMobileMenuOpen(false)}>
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 p-4 space-y-8 overflow-y-auto">
        {/* User Profile Snippet */}
        <div className="flex items-center gap-3 px-2 py-3 bg-gray-50 rounded-xl border border-gray-100">
          <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm border border-indigo-200 shrink-0">
            {currentUser && getInitials(currentUser.name)}
          </div>
          <div className="overflow-hidden">
            <div className="text-sm font-bold truncate">{currentUser && formatName(currentUser.name)}</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wide font-medium">{currentUser?.role}</div>
          </div>
        </div>

        {/* Main Navigation */}
        <div className="space-y-1">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">Menu</p>
          <button
            onClick={() => { setCurrentView('CALENDAR'); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CALENDAR' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <CalendarIcon size={18} />
            {t('nav.calendar')}
          </button>
          {isManager && (
            <button
              onClick={() => { setCurrentView('TEAM'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'TEAM' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Users size={18} />
              {t('nav.team')}
            </button>
          )}
          {(isManager || currentUser?.role === Role.EMPLOYEE) && (
            <button
              onClick={() => { setCurrentView('CUSTOMERS'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'CUSTOMERS' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Building2 size={18} />
              {t('nav.customers')}
            </button>
          )}
          {isManager && (
            <button
              onClick={() => { setCurrentView('REPORTS'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'REPORTS' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <BarChart size={18} />
              {t('nav.reports')}
            </button>
          )}
          {isManager && (
            <div className="space-y-1">
              <button
                onClick={() => { setIsInventoryOpen(!isInventoryOpen); }}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'WAREHOUSE' || currentView === 'PRODUCTS' ? 'text-indigo-600 bg-indigo-50/50' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                <div className="flex items-center gap-3">
                  <Box size={18} />
                  <span>{t('nav.inventory', 'Inventory')}</span>
                </div>
                <ChevronRight size={16} className={`transition-transform duration-200 ${isInventoryOpen ? 'rotate-90' : ''}`} />
              </button>

              {isInventoryOpen && (
                <div className="pl-4 space-y-1 animate-fadeIn">
                  <button
                    onClick={() => { setCurrentView('WAREHOUSE'); setIsMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'WAREHOUSE' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
                  >
                    <ClipboardList size={18} />
                    {t('nav.warehouse')}
                  </button>
                  <button
                    onClick={() => { setCurrentView('PRODUCTS'); setIsMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'PRODUCTS' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
                  >
                    <Package size={18} />
                    {t('nav.products')}
                  </button>
                </div>
              )}
            </div>
          )}
          {/* App Status (Issues, Health) - Available to all approved users */}
          <button
            onClick={() => { setCurrentView('APP_STATUS'); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'APP_STATUS' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Activity size={18} />
            {t('nav.appStatus')}
          </button>
          {isManager && (
            <button
              onClick={() => { setCurrentView('SETTINGS'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'SETTINGS' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Settings size={18} />
              {t('nav.settings') || 'Settings'}
            </button>
          )}
          <button
            onClick={() => { setCurrentView('ABOUT'); setIsMobileMenuOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${currentView === 'ABOUT' ? 'bg-indigo-50 text-indigo-600' : 'text-gray-600 hover:bg-gray-50'}`}
          >
            <Info size={18} />
            {t('nav.about')}
          </button>
        </div>
      </div>

      <div className="p-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-500 cursor-pointer hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut size={16} />
          <span>{t('login.signOut')}</span>
        </button>
      </div>
    </div >
  );

  // --- Login Guard ---
  if (loading) {
    return <LoadingScreen />;
  }

  if (!currentUser) {
    return <Auth onLoginSuccess={() => { }} />;
  }

  // --- Pending Approval View ---
  if (currentUser.role === Role.PENDING) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50 p-4 font-sans text-center">
        <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full border border-gray-100">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Activity className="text-amber-600" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">{t('login.pendingTitle') || 'Approval Pending'}</h1>
          <p className="text-gray-500 mb-8 leading-relaxed">
            {t('login.pendingMessage', { name: currentUser.name }) || 'Your account has been created but requires administrator approval before you can access the system. Please contact your manager.'}
          </p>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-600 border border-gray-200">
              <p className="font-semibold mb-1">Account Details:</p>
              <p>{currentUser.name}</p>
              <p>{currentUser.email || currentUser.phoneNumber}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              <LogOut size={18} />
              <span>{t('login.signOut')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Main App Render ---
  return (
    <React.Suspense fallback={<LoadingScreen />}>
      <div className="flex h-screen bg-gray-50 text-gray-900 font-sans overflow-hidden">

        {/* Desktop Sidebar */}
        <aside className="w-64 bg-white border-r border-gray-200 flex-col hidden md:flex">
          <SidebarContent />
        </aside>

        {/* Mobile Sidebar Overlay */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-4/5 max-w-xs bg-white shadow-2xl animate-slide-in-left">
              <SidebarContent />
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 flex flex-col h-full overflow-hidden relative w-full">
          {/* Header */}
          <header className="bg-white border-b border-gray-200 h-auto min-h-[64px] flex flex-col md:flex-row items-center justify-between px-4 md:px-8 py-2 md:py-0 shrink-0 gap-2 md:gap-0">
            <div className="flex items-center justify-between w-full md:w-auto gap-4">
              <div className="flex items-center gap-2">
                <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                  <Menu size={24} />
                </button>
                <h1 className="text-lg md:text-xl font-bold text-gray-800 truncate">
                  {currentView === 'CALENDAR' ? (
                    viewMode === ViewMode.DAY
                      ? format(currentDate, 'MMM d', { locale: dateLocale })
                      : format(currentDate, 'MMMM yyyy', { locale: dateLocale })
                  ) : currentView === 'TEAM' ? t('nav.team')
                    : currentView === 'CUSTOMERS' ? t('nav.customers')
                      : currentView === 'ABOUT' ? t('nav.about')
                        : currentView === 'APP_STATUS' ? t('nav.appStatus')
                          : currentView === 'SETTINGS' ? (t('nav.settings') || 'System Settings')
                            : currentView === 'PRODUCTS' ? t('products.title')
                              : currentView === 'WAREHOUSE' ? t('warehouse.title')
                                : t('nav.reports')}
                </h1>
              </div>

              {/* Mobile New Task Button (Icon Only) */}
              {currentView === 'CALENDAR' && (
                <button
                  onClick={() => handleCreateRouteClick()}
                  className="md:hidden bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white p-2 rounded-lg shadow-md hover:shadow-lg transition-all"
                >
                  <Plus size={20} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 md:gap-4 w-full md:w-auto justify-between md:justify-end">
              <button
                onClick={() => setIsHelpOpen(true)}
                className="p-1.5 md:p-2 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title={t('help.title')}
              >
                <HelpCircle size={18} className="md:w-5 md:h-5" />
              </button>
              <LanguageSwitcher />
              {currentView === 'CALENDAR' && (
                <>
                  <div className="flex items-center gap-0.5 md:gap-1 bg-gray-100 rounded-lg p-0.5 md:p-1">
                    <button onClick={handlePrev} className="p-0.5 md:p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronLeft size={14} className="md:w-4 md:h-4" /></button>
                    <button onClick={() => setCurrentDate(new Date())} className="text-[10px] md:text-xs font-medium px-1.5 md:px-2 text-gray-600 hover:text-indigo-600">{t('view.today')}</button>
                    <button onClick={handleNext} className="p-0.5 md:p-1 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-600"><ChevronRight size={14} className="md:w-4 md:h-4" /></button>
                  </div>

                  <div className="flex bg-gray-100 p-0.5 md:p-1 rounded-lg overflow-x-auto">
                    {[ViewMode.MONTH, ViewMode.WEEK, ViewMode.DAY].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setViewMode(mode)}
                        className={`px-1.5 md:px-3 py-1 md:py-1.5 text-[10px] md:text-xs font-medium rounded-md transition-all capitalize ${viewMode === mode ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                          }`}
                      >
                        {t(`view.${mode.toLowerCase()}`)}
                      </button>
                    ))}
                  </div>
                  {/* Filters - status + date range (desktop) */}
                  {/* Filters Toggle */}
                  <div className="relative ms-2 hidden md:block">
                    <button
                      onClick={() => setIsFilterOpen(!isFilterOpen)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${isFilterOpen || statusFilter !== 'ALL' || filterStartDate || filterEndDate
                        ? 'bg-indigo-50 text-indigo-600'
                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                      <Filter size={16} />
                      <span>{t('filters.title')}</span>
                      {(statusFilter !== 'ALL' || filterStartDate || filterEndDate) && (
                        <span className="flex h-2 w-2 rounded-full bg-indigo-600"></span>
                      )}
                    </button>

                    {isFilterOpen && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setIsFilterOpen(false)} />
                        <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-xl border border-gray-100 p-4 z-20 flex flex-col gap-3 animate-scale-in origin-top-right">
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase">{t('filters.status')}</label>
                            <select
                              value={statusFilter}
                              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Status)}
                              className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-white outline-none focus:ring-2 focus:ring-indigo-100"
                            >
                              <option value="ALL">{t('filters.allStatuses')}</option>
                              <option value={Status.PENDING}>{t('filters.pending')}</option>
                              <option value={Status.COMPLETED}>{t('filters.completed')}</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase">{t('filters.dateRange')}</label>
                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-0.5">
                                <span className="text-[10px] text-gray-400">{t('filters.from')}</span>
                                <input
                                  type="date"
                                  value={filterStartDate ? format(filterStartDate, 'yyyy-MM-dd') : ''}
                                  onChange={(e) => setFilterStartDate(e.target.value ? new Date(e.target.value) : null)}
                                  className="w-full text-sm px-2 py-1.5 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-100"
                                />
                              </div>
                              <div className="space-y-0.5">
                                <span className="text-[10px] text-gray-400">{t('filters.to')}</span>
                                <input
                                  type="date"
                                  value={filterEndDate ? format(filterEndDate, 'yyyy-MM-dd') : ''}
                                  onChange={(e) => setFilterEndDate(e.target.value ? new Date(e.target.value) : null)}
                                  className="w-full text-sm px-2 py-1.5 rounded-lg border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-100"
                                />
                              </div>
                            </div>
                          </div>

                          {(statusFilter !== 'ALL' || filterStartDate || filterEndDate) && (
                            <button
                              onClick={() => { setStatusFilter('ALL'); setFilterStartDate(null); setFilterEndDate(null); }}
                              className="text-xs text-red-500 hover:text-red-600 font-medium py-1 text-center border-t border-gray-50 mt-1"
                            >
                              {t('filters.clear')}
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}

              {currentView === 'CALENDAR' && (
                <button
                  onClick={() => handleCreateRouteClick()}
                  className="hidden md:flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-all shadow-lg shadow-indigo-200 hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <Plus size={18} />
                  <span>{t('routes.newRoute')}</span>
                </button>
              )}
            </div>
          </header>

          {/* View Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-gray-50">
            {currentView === 'CALENDAR' && (
              <CalendarView
                currentDate={currentDate}
                routes={visibleRoutes}
                customers={customers}
                users={users}
                viewMode={viewMode}
                onRouteClick={handleRouteClick}
              />
            )}
            {currentView === 'TEAM' && (
              <UserManagement
                users={users}
                currentUser={currentUser}
                routes={visibleRoutes}
                customers={customers}
                onAddUser={handleAddUserClick}
                onEditUser={handleEditUser}
                onDeleteUser={handleDeleteUser}
                onRouteClick={handleRouteClick}
                onAddRoute={handleCreateRouteClick}
              />
            )}
            {currentView === 'CUSTOMERS' && (
              <CustomerManagement
                customers={customers}
                currentUser={currentUser}
                onAdd={handleAddCustomer}
                onUpdate={handleUpdateCustomer}
                onDelete={handleDeleteCustomer}
                onCreateRoute={handleCreateRouteFromCustomers}
              />
            )}
            {currentView === 'PRODUCTS' && isManager && (
              <ProductManagement />
            )}
            {currentView === 'WAREHOUSE' && isManager && (
              <WarehouseView users={users} />
            )}
            {currentView === 'REPORTS' && (
              <Reporting
                customers={customers}
                routes={routes}
                users={businessUsers}
              />
            )}
            {currentView === 'ROUTE_EDITOR' && (
              <RouteEditor
                onClose={() => setCurrentView('CALENDAR')}
                onSave={handleSaveRoute}
                onDelete={handleDeleteRoute}
                users={businessUsers}
                allUsers={users}
                customers={customers}
                currentUser={currentUser}
                existingRoute={selectedRoute}
                initialAssigneeId={initialAssigneeId}
                initialDestinations={initialDestinations}
                onConfirm={showConfirm}
                onAlert={showAlert}
              />
            )}
            {currentView === 'ABOUT' && (
              <About />
            )}
            {currentView === 'APP_STATUS' && (
              <AppStatus onConfirm={showConfirm} />
            )}
            {currentView === 'SETTINGS' && isManager && (
              <SystemSettings onShowAlert={showAlert} />
            )}
          </div>
        </main>

        {/* Modals */}


        <UserModal
          isOpen={isUserModalOpen}
          onClose={() => setIsUserModalOpen(false)}
          onSave={handleSaveUser}
          existingUser={selectedUser}
        />

        <ConfirmationModal
          isOpen={isDeleteModalOpen}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={confirmDeleteUser}
          title={t('userModal.deleteTitle')}
          message={t('userModal.deleteMessage', { name: userToDelete?.name })}
          confirmLabel="Delete User"
          variant="danger"
        />

        <HelpModal
          isOpen={isHelpOpen}
          onClose={() => setIsHelpOpen(false)}
          currentView={currentView}
        />

        <ConfirmationModal
          isOpen={modalConfig.isOpen}
          onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
          onConfirm={modalConfig.onConfirm}
          title={modalConfig.title}
          message={modalConfig.message}
          variant={modalConfig.variant}
          showCancel={modalConfig.showCancel}
          confirmLabel={modalConfig.confirmLabel}
        />
      </div>
    </React.Suspense>
  );
};

export default App;
