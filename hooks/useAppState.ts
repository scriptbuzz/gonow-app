import { useState, useMemo, useEffect } from 'react';
import { startOfDay, endOfDay, isBefore, isAfter, subMonths, subWeeks, subDays, addMonths, addWeeks, addDays } from 'date-fns';
import { User, Role, Route, Status, ViewMode, DeliveryDestination } from '../types';
import { ModalVariant } from '../components/ConfirmationModal';

export type AppView = 'DASHBOARD' | 'CALENDAR' | 'TEAM' | 'CUSTOMERS' | 'REPORTS' | 'ABOUT' | 'APP_STATUS' | 'SETTINGS' | 'PRODUCTS' | 'WAREHOUSE' | 'ROUTE_EDITOR' | 'FLEET' | 'SUPER_ADMIN_DASHBOARD';

interface ModalConfig {
    isOpen: boolean;
    title: string;
    message: string;
    variant: ModalVariant;
    showCancel: boolean;
    confirmLabel?: string;
    onConfirm: () => void;
}

export const useAppState = (currentUser: User | null, routes: Route[]) => {
    // Navigation state
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [currentView, setCurrentView] = useState<AppView>(() => {
        const saved = localStorage.getItem('gonow_current_view');
        return (saved as AppView) || 'DASHBOARD';
    });

    useEffect(() => {
        localStorage.setItem('gonow_current_view', currentView);
    }, [currentView]);

    const [isReportsMenuOpen, setIsReportsMenuOpen] = useState(false);
    const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.WEEK);
    const [currentDate, setCurrentDate] = useState(new Date());

    // Filter state
    const [statusFilter, setStatusFilter] = useState<'ALL' | Status>('ALL');
    const [filterStartDate, setFilterStartDate] = useState<Date | null>(null);
    const [filterEndDate, setFilterEndDate] = useState<Date | null>(null);

    // Modal & Selection state
    const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
    const [initialAssigneeId, setInitialAssigneeId] = useState<string | null>(null);
    const [initialDestinations, setInitialDestinations] = useState<DeliveryDestination[]>([]);
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [isHelpOpen, setIsHelpOpen] = useState(false);

    // Generic Modal
    const [modalConfig, setModalConfig] = useState<ModalConfig>({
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
            onConfirm: () => {
                onConfirm();
                setModalConfig(prev => ({ ...prev, isOpen: false }));
            },
        });
    };

    // Responsive default view mode
    useEffect(() => {
        if (window.innerWidth < 768) {
            setViewMode(ViewMode.DAY);
        }
    }, []);

    // Auto-expand reports menu
    useEffect(() => {
        if (currentView === 'REPORTS' || currentView === 'WAREHOUSE') {
            setIsReportsMenuOpen(true);
        }
    }, [currentView]);

    const handlePrev = () => {
        if (viewMode === ViewMode.MONTH) setCurrentDate(subMonths(currentDate, 1));
        else if (viewMode === ViewMode.WEEK) setCurrentDate(subWeeks(currentDate, 1));
        else if (viewMode === ViewMode.DAY) setCurrentDate(subDays(currentDate, 1));
    };

    const handleNext = () => {
        if (viewMode === ViewMode.MONTH) setCurrentDate(addMonths(currentDate, 1));
        else if (viewMode === ViewMode.WEEK) setCurrentDate(addWeeks(currentDate, 1));
        else if (viewMode === ViewMode.DAY) setCurrentDate(addDays(currentDate, 1));
    };

    const handleToday = () => {
        setCurrentDate(new Date());
    };

    const visibleRoutes = useMemo(() => {
        if (!currentUser) return [];

        let list = routes;
        if (currentUser.role === Role.EMPLOYEE) {
            list = list.filter(t => t.assignedTo === currentUser.id);
        }

        if (statusFilter !== 'ALL') {
            list = list.filter(t => t.status === statusFilter);
        }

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

    const isManager = currentUser?.role === Role.MANAGER || currentUser?.role === Role.ADMINISTRATOR || currentUser?.role === Role.SUPER_ADMIN;

    const handleCreateRouteFromCustomers = (customerIds: string[]) => {
        const initialDests: DeliveryDestination[] = customerIds.map(id => ({
            id: crypto.randomUUID(),
            customerId: id,
            isCompleted: false
        }));

        setInitialDestinations(initialDests);
        setInitialAssigneeId(null);
        setInitialDate(currentDate);
        setSelectedRoute(null);
        setCurrentView('ROUTE_EDITOR');
    };

    const [initialDate, setInitialDate] = useState<Date | null>(null);

    const handleCreateRouteClick = (assigneeId?: string | null, date?: Date) => {
        setInitialDestinations([]);
        setInitialAssigneeId(assigneeId || null);
        setInitialDate(date || null);
        setSelectedRoute(null);
        setCurrentView('ROUTE_EDITOR');
    };

    return {
        isMobileMenuOpen, setIsMobileMenuOpen,
        currentView, setCurrentView,
        isReportsMenuOpen, setIsReportsMenuOpen,
        viewMode, setViewMode,
        currentDate, setCurrentDate,
        statusFilter, setStatusFilter,
        filterStartDate, setFilterStartDate,
        filterEndDate, setFilterEndDate,
        selectedRoute, setSelectedRoute,
        initialAssigneeId, setInitialAssigneeId,
        initialDestinations, setInitialDestinations,
        initialDate, setInitialDate,
        isUserModalOpen, setIsUserModalOpen,
        selectedUser, setSelectedUser,
        isFilterOpen, setIsFilterOpen,
        isHelpOpen, setIsHelpOpen,
        modalConfig, setModalConfig,
        showAlert, showConfirm,
        handlePrev, handleNext, handleToday,
        visibleRoutes,
        isManager,
        handleCreateRouteFromCustomers,
        handleCreateRouteClick
    };
}
