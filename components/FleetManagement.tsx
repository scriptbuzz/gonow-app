import React, { useState, useEffect } from 'react';
import { Truck, Plus, Trash2, Edit2, Search, Filter, X, Loader2, User as UserIcon, History, Wrench, CalendarClock, Activity } from 'lucide-react';
import { Vehicle, User, Role, MaintenanceRecord, MaintenanceType } from '../types';
import { db } from '../services/firebase';
import { collection, getDocs, doc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { Toast } from './Toast';
import { useTranslation } from 'react-i18next';
import { PageHeader } from './PageHeader';
import ConfirmationModal, { ModalVariant } from './ConfirmationModal';
import { formatName } from '../utils';

interface FleetManagementProps {
    users: User[];
}

export function FleetManagement({ users }: FleetManagementProps) {
    const { t } = useTranslation();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Filter State
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('ALL');

    // Form State
    const [formData, setFormData] = useState<Partial<Vehicle>>({
        name: '',
        licensePlate: '',
        type: 'VAN',
        status: 'ACTIVE',
        assignedTo: '',
        make: '',
        model: '',
        year: new Date().getFullYear(),
        vin: '',
        mileage: 0,
        maintenanceNotes: ''
    });

    // Maintenance State
    const [activeTab, setActiveTab] = useState<'DETAILS' | 'HISTORY'>('DETAILS');
    const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([]);
    const [isMaintenanceLoading, setIsMaintenanceLoading] = useState(false);
    const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
    const [maintenanceForm, setMaintenanceForm] = useState<Partial<MaintenanceRecord>>({
        type: 'OIL_CHANGE',
        cost: 0,
        provider: '',
        mileageAtService: 0,
        notes: '',
        date: new Date()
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
        loadVehicles();
    }, []);

    const loadVehicles = async () => {
        setIsLoading(true);
        try {
            const q = query(collection(db, 'vehicles'), orderBy('name'));
            const snapshot = await getDocs(q);
            const loaded: Vehicle[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vehicle));
            setVehicles(loaded);
        } catch (err) {
            console.error(err);
            showToast(t('common.error'), 'error');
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
        if (!formData.name || !formData.licensePlate) return;

        setIsSubmitting(true);
        try {
            const payload = { ...formData };
            if (payload.assignedTo === '') delete payload.assignedTo;

            if (editingVehicle) {
                await setDoc(doc(db, 'vehicles', editingVehicle.id), payload, { merge: true });
                showToast(t('fleet.updateSuccess', 'Vehicle updated successfully'), 'success');
            } else {
                const newId = doc(collection(db, 'vehicles')).id;
                await setDoc(doc(db, 'vehicles', newId), {
                    ...payload,
                    id: newId,
                    createdAt: new Date()
                });
                showToast(t('fleet.createSuccess', 'Vehicle added successfully'), 'success');
            }
            setShowModal(false);
            resetForm();
            loadVehicles();
        } catch (err) {
            console.error(err);
            showToast(t('common.error'), 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id: string) => {
        setConfirmModal({
            isOpen: true,
            title: t('fleet.deleteTitle', 'Delete Vehicle'),
            message: t('fleet.deleteConfirm', 'Are you sure you want to delete this vehicle?'),
            variant: 'danger',
            onConfirm: async () => {
                try {
                    await deleteDoc(doc(db, 'vehicles', id));
                    showToast(t('fleet.deleteSuccess', 'Vehicle deleted'), 'success');
                    loadVehicles();
                } catch (err) {
                    console.error(err);
                    showToast(t('common.error'), 'error');
                } finally {
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                }
            }
        });
    };


    const resetForm = () => {
        setEditingVehicle(null);
        setActiveTab('DETAILS');
        setShowMaintenanceForm(false);
        setMaintenanceRecords([]);
        setFormData({
            name: '',
            licensePlate: '',
            type: 'VAN',
            status: 'ACTIVE',
            assignedTo: '',
            make: '',
            model: '',
            year: new Date().getFullYear(),
            vin: '',
            mileage: 0,
            maintenanceNotes: ''
        });
    };

    const openEdit = (v: Vehicle) => {
        setEditingVehicle(v);
        setFormData({ ...v });
        setActiveTab('DETAILS');
        setShowMaintenanceForm(false);
        setShowModal(true);
        loadMaintenanceRecords(v.id);
    };

    const loadMaintenanceRecords = async (vehicleId: string) => {
        setIsMaintenanceLoading(true);
        try {
            const q = query(collection(db, 'vehicles', vehicleId, 'maintenance'), orderBy('date', 'desc'));
            const snapshot = await getDocs(q);
            const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), date: doc.data().date.toDate() } as MaintenanceRecord));
            setMaintenanceRecords(records);
        } catch (err) {
            console.error("Error loading maintenance:", err);
            // Non-blocking error
        } finally {
            setIsMaintenanceLoading(false);
        }
    };

    const handleMaintenanceSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingVehicle) return;

        try {
            const newId = doc(collection(db, 'vehicles', editingVehicle.id, 'maintenance')).id;
            const record: Partial<MaintenanceRecord> = {
                ...maintenanceForm,
                id: newId,
                vehicleId: editingVehicle.id,
                performedBy: 'CURRENT_USER', // In real app, use auth.currentUser.uid
                createdAt: new Date(),
                // Ensure date is a Date object
                date: new Date(maintenanceForm.date || new Date())
            };

            await setDoc(doc(db, 'vehicles', editingVehicle.id, 'maintenance', newId), record);
            showToast('Maintenance record logged', 'success');
            setShowMaintenanceForm(false);
            setMaintenanceForm({
                type: 'OIL_CHANGE',
                cost: 0,
                provider: '',
                mileageAtService: 0,
                notes: '',
                date: new Date()
            });
            loadMaintenanceRecords(editingVehicle.id);
        } catch (err) {
            console.error(err);
            showToast(t('common.error'), 'error');
        }
    };

    const filteredVehicles = vehicles.filter(v => {
        const matchesSearch = v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            v.licensePlate.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === 'ALL' || v.type === typeFilter;
        const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
        return matchesSearch && matchesType && matchesStatus;
    });

    const drivers = users.filter(u => u.role === Role.EMPLOYEE || u.role === Role.MANAGER);

    return (
        <div className="page-container space-y-4 md:space-y-6 animate-fadeIn">
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            <ConfirmationModal
                isOpen={confirmModal.isOpen}
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                onConfirm={confirmModal.onConfirm}
                title={confirmModal.title}
                message={confirmModal.message}
                variant={confirmModal.variant}
                confirmLabel={t('common.delete')}
            />

            <PageHeader
                title={
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-brand/10 rounded-xl">
                            <Truck className="w-8 h-8 text-brand" />
                        </div>
                        <div>
                            <span className="bg-gradient-to-r from-gray-900 via-brand to-gray-600 bg-clip-text text-transparent font-black tracking-tight text-2xl">
                                {t('fleet.title', 'Fleet Management')}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">
                                    {vehicles.length} {t('fleet.activeFleet', 'Active Fleet Units')}
                                </span>
                            </div>
                        </div>
                    </div>
                }
                subtitle={t('fleet.subtitle', 'Manage your delivery fleet vehicles and assignments.')}
                actions={
                    <button
                        onClick={() => { resetForm(); setShowModal(true); }}
                        className="flex items-center gap-2 px-5 py-2.5 bg-brand text-white rounded-xl hover:bg-brand-hover transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-brand/20 font-semibold text-sm"
                    >
                        <Plus className="w-4 h-4 stroke-[3px]" />
                        {t('fleet.add', 'Add Vehicle')}
                    </button>
                }
            />

            {/* KPI Dashboard */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { label: t('fleet.totalVehicles', 'Total'), value: vehicles.length, icon: Truck, color: 'indigo' },
                    { label: t('status.active', 'Active'), value: vehicles.filter(v => v.status === 'ACTIVE').length, icon: Activity, color: 'emerald' },
                    { label: t('status.maintenance', 'Maintenance'), value: vehicles.filter(v => v.status === 'MAINTENANCE').length, icon: Wrench, color: 'amber' },
                    { label: t('status.inactive', 'Inactive'), value: vehicles.filter(v => v.status === 'INACTIVE').length, icon: X, color: 'slate' }
                ].map((stat, i) => (
                    <div key={i} className="bg-white/60 backdrop-blur-md p-4 rounded-3xl border border-white/20 shadow-sm transition-all hover:shadow-md group">
                        <div className="flex items-center justify-between mb-2">
                            <div className={`p-2 rounded-xl transition-transform group-hover:scale-110 ${stat.color === 'indigo' ? 'bg-indigo-50 text-indigo-600' :
                                stat.color === 'emerald' ? 'bg-emerald-50 text-emerald-600' :
                                    stat.color === 'amber' ? 'bg-amber-50 text-amber-600' :
                                        'bg-slate-50 text-slate-600'
                                }`}>
                                <stat.icon size={18} />
                            </div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${stat.color === 'indigo' ? 'text-indigo-600/50' :
                                stat.color === 'emerald' ? 'text-emerald-600/50' :
                                    stat.color === 'amber' ? 'text-amber-600/50' :
                                        'text-slate-600/50'
                                }`}>Live</span>
                        </div>
                        <div className="text-2xl font-black text-gray-900 tabular-nums">{stat.value}</div>
                        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">{stat.label}</div>
                    </div>
                ))}
            </div>

            {/* Glass Filters */}
            <div className="flex flex-col md:flex-row gap-4 bg-white/40 backdrop-blur-xl p-3 rounded-[2rem] border border-white shadow-sm sticky top-4 z-10 mx-0.5">
                <div className="flex-1 relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-brand transition-colors" />
                    <input
                        type="text"
                        placeholder={t('fleet.searchPlaceholder', 'Find vehicle or plate...')}
                        className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-100/50 bg-white/50 focus:bg-white focus:ring-4 focus:ring-brand/5 outline-none text-sm transition-all shadow-inner placeholder:text-gray-400 font-medium"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="px-4 py-2 rounded-2xl border border-gray-100/50 bg-white/50 text-xs font-bold uppercase tracking-wider focus:ring-4 focus:ring-brand/5 outline-none transition-all cursor-pointer"
                    >
                        <option value="ALL">{t('common.allTypes', 'All Types')}</option>
                        <option value="VAN">Van</option>
                        <option value="TRUCK">Truck</option>
                        <option value="BIKE">Bike</option>
                        <option value="CAR">Car</option>
                    </select>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-4 py-2 rounded-2xl border border-gray-100/50 bg-white/50 text-xs font-bold uppercase tracking-wider focus:ring-4 focus:ring-brand/5 outline-none transition-all cursor-pointer"
                    >
                        <option value="ALL">{t('common.allStatus', 'All Status')}</option>
                        <option value="ACTIVE">{t('status.active', 'Active')}</option>
                        <option value="MAINTENANCE">{t('status.maintenance', 'Maintenance')}</option>
                        <option value="INACTIVE">{t('status.inactive', 'Inactive')}</option>
                    </select>
                </div>
            </div>

            {/* Responsive List: Table on Desktop, Cards on Mobile */}
            {isLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-brand" /></div>
            ) : filteredVehicles.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                    <Truck className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">{t('fleet.noVehicles', 'No vehicles found')}</p>
                </div>
            ) : (
                <>
                    {/* Desktop Table View */}
                    <div className="hidden md:block bg-white/80 backdrop-blur-md rounded-[2.5rem] border border-white p-2 shadow-xl shadow-gray-200/50">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-separate border-spacing-y-2">
                                <thead>
                                    <tr className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                                        <th className="px-8 py-4">{t('fleet.vehicleName', 'Vehicle')}</th>
                                        <th className="px-6 py-4">{t('fleet.details', 'Specifications')}</th>
                                        <th className="px-6 py-4">{t('fleet.plate', 'Plate')}</th>
                                        <th className="px-6 py-4">{t('fleet.assignedTo', 'Driver')}</th>
                                        <th className="px-6 py-4 text-center">{t('common.status', 'Status')}</th>
                                        <th className="px-8 py-4 text-right">{t('common.actions', 'Action')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredVehicles.map((v) => {
                                        const driver = users.find(u => u.id === v.assignedTo);
                                        return (
                                            <tr
                                                key={v.id}
                                                onClick={() => openEdit(v)}
                                                className="group cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:z-10 relative"
                                            >
                                                <td className="px-8 py-5 bg-white group-hover:bg-brand/[0.02] border-y border-l border-gray-50 rounded-l-[1.5rem] first:border-l shadow-sm group-hover:shadow-md transition-all">
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2.5 bg-gray-50 text-gray-400 rounded-xl group-hover:bg-brand group-hover:text-white transition-all shadow-inner">
                                                            <Truck size={18} />
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-gray-900 group-hover:text-brand transition-colors text-sm">{v.name}</div>
                                                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{v.make} {v.model}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 bg-white group-hover:bg-brand/[0.02] border-y border-gray-50 shadow-sm group-hover:shadow-md transition-all">
                                                    <div className="flex flex-col gap-1.5">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                                {v.type}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-gray-500 tabular-nums">
                                                                {v.mileage?.toLocaleString()} km
                                                            </span>
                                                        </div>
                                                        <div className="text-[10px] font-medium text-gray-400 font-mono tracking-tighter uppercase truncate max-w-[120px]">
                                                            VIN: {v.vin}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 bg-white group-hover:bg-brand/[0.02] border-y border-gray-50 shadow-sm group-hover:shadow-md transition-all">
                                                    <div className="px-3 py-1.5 bg-gray-50 rounded-xl border border-gray-100 text-[11px] font-black text-gray-700 font-mono tracking-widest group-hover:bg-white transition-colors text-center w-fit shadow-inner">
                                                        {v.licensePlate}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 bg-white group-hover:bg-brand/[0.02] border-y border-gray-50 shadow-sm group-hover:shadow-md transition-all text-sm font-medium">
                                                    {driver ? (
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-full border-2 border-white bg-indigo-500 text-white flex items-center justify-center text-[10px] font-black shadow-sm ring-4 ring-indigo-500/10">
                                                                {driver.name.charAt(0).toUpperCase()}
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-gray-900 text-xs font-bold leading-tight">{formatName(driver.name)}</span>
                                                                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{t('role.employee', 'Driver')}</span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-2 text-gray-300">
                                                            <div className="w-8 h-8 rounded-full border-2 border-dashed border-gray-200 flex items-center justify-center">
                                                                <UserIcon size={12} />
                                                            </div>
                                                            <span className="text-[10px] font-bold uppercase tracking-widest">{t('common.open', 'Open')}</span>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-5 bg-white group-hover:bg-brand/[0.02] border-y border-gray-50 shadow-sm group-hover:shadow-md transition-all text-center">
                                                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 border shadow-sm ${v.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-200/50 ring-4 ring-emerald-500/5' :
                                                        v.status === 'MAINTENANCE' ? 'bg-amber-50 text-amber-600 border-amber-200/50 ring-4 ring-amber-500/5' :
                                                            'bg-gray-50 text-gray-500 border-gray-200/50'
                                                        }`}>
                                                        <span className={`w-1.5 h-1.5 rounded-full ${v.status === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : v.status === 'MAINTENANCE' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                                                        {v.status}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-5 bg-white group-hover:bg-brand/[0.02] border-y border-r border-gray-50 rounded-r-[1.5rem] shadow-sm group-hover:shadow-md transition-all text-right">
                                                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                                                        <button onClick={() => openEdit(v)} className="p-2 text-gray-400 hover:text-brand hover:bg-brand/10 rounded-xl transition-all">
                                                            <Edit2 size={14} />
                                                        </button>
                                                        <button onClick={() => handleDelete(v.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Mobile Card View */}
                    <div className="md:hidden space-y-4">
                        {filteredVehicles.map((v) => {
                            const driver = users.find(u => u.id === v.assignedTo);
                            return (
                                <div
                                    key={v.id}
                                    onClick={() => openEdit(v)}
                                    className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm active:scale-[0.98] transition-transform"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-3 bg-brand/10 text-brand rounded-2xl">
                                                <Truck size={20} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900">{v.name}</h4>
                                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{v.licensePlate}</p>
                                            </div>
                                        </div>
                                        <span className={`px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest flex items-center gap-1.5 border ${v.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                            v.status === 'MAINTENANCE' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                'bg-gray-50 text-gray-500 border-gray-200'
                                            }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${v.status === 'ACTIVE' ? 'bg-emerald-500 animate-pulse' : v.status === 'MAINTENANCE' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                                            {v.status}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 mb-4">
                                        <div className="p-3 bg-gray-50 rounded-2xl">
                                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t('fleet.details', 'Spec')}</p>
                                            <p className="text-xs font-bold text-gray-700">{v.type} • {v.year}</p>
                                        </div>
                                        <div className="p-3 bg-gray-50 rounded-2xl">
                                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t('fleet.mileage', 'Mileage')}</p>
                                            <p className="text-xs font-bold text-gray-700">{v.mileage?.toLocaleString()} km</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            {driver ? (
                                                <>
                                                    <div className="w-6 h-6 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[8px] font-black">
                                                        {driver.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span className="text-xs font-bold text-gray-700">{formatName(driver.name)}</span>
                                                </>
                                            ) : (
                                                <span className="text-xs font-bold text-gray-300 uppercase tracking-widest italic">{t('common.open', 'Driver unassigned')}</span>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={(e) => { e.stopPropagation(); openEdit(v); }} className="p-2 text-gray-400 hover:text-brand bg-slate-50 rounded-xl transition-all">
                                                <Edit2 size={16} />
                                            </button>
                                            <button onClick={(e) => { e.stopPropagation(); handleDelete(v.id); }} className="p-2 text-gray-400 hover:text-red-600 bg-slate-50 rounded-xl transition-all">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 animate-scaleIn overflow-y-auto max-h-[90vh]">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-xl font-bold text-gray-900">
                                {editingVehicle ? t('fleet.edit', 'Edit Vehicle') : t('fleet.add', 'Add Vehicle')}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                                <X size={24} />
                            </button>
                        </div>

                        {/* Tabs for Edit Mode */}
                        {editingVehicle && (
                            <div className="flex bg-gray-50 p-1 rounded-[1.25rem] mb-6">
                                <button
                                    onClick={() => setActiveTab('DETAILS')}
                                    className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${activeTab === 'DETAILS'
                                        ? 'bg-white text-brand shadow-sm ring-1 ring-gray-100'
                                        : 'text-gray-400 hover:text-gray-600'
                                        }`}
                                >
                                    <Truck size={14} />
                                    {t('fleet.details', 'Details')}
                                </button>
                                <button
                                    onClick={() => setActiveTab('HISTORY')}
                                    className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${activeTab === 'HISTORY'
                                        ? 'bg-white text-brand shadow-sm ring-1 ring-gray-100'
                                        : 'text-gray-400 hover:text-gray-600'
                                        }`}
                                >
                                    <CalendarClock size={14} />
                                    {t('fleet.maintenance.title', 'Logs')}
                                </button>
                            </div>
                        )}

                        {activeTab === 'DETAILS' && (
                            <form onSubmit={handleSubmit} className="space-y-4 animate-fadeIn">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.vehicleName', 'Vehicle Name')}</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.plate', 'License Plate')}</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                        value={formData.licensePlate}
                                        onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.make', 'Make')}</label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                            value={formData.make}
                                            onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.model', 'Model')}</label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                            value={formData.model}
                                            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.year', 'Year')}</label>
                                        <input
                                            type="number"
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                            value={formData.year}
                                            onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.mileage', 'Mileage (km)')}</label>
                                        <input
                                            type="number"
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                            value={formData.mileage}
                                            onChange={(e) => setFormData({ ...formData, mileage: parseInt(e.target.value) })}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.vin', 'VIN')}</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                        value={formData.vin}
                                        onChange={(e) => setFormData({ ...formData, vin: e.target.value })}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.type', 'Type')}</label>
                                        <select
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none bg-white"
                                            value={formData.type}
                                            onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                                        >
                                            <option value="VAN">Van</option>
                                            <option value="TRUCK">Truck</option>
                                            <option value="BIKE">Bike</option>
                                            <option value="CAR">Car</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('common.status', 'Status')}</label>
                                        <select
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none bg-white"
                                            value={formData.status}
                                            onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                                        >
                                            <option value="ACTIVE">{t('status.active', 'Active')}</option>
                                            <option value="MAINTENANCE">{t('status.maintenance', 'Maintenance')}</option>
                                            <option value="INACTIVE">{t('status.inactive', 'Inactive')}</option>
                                        </select>
                                    </div>
                                </div>

                                {formData.status === 'MAINTENANCE' && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenanceNotes', 'Maintenance Notes')}</label>
                                        <textarea
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none min-h-[80px]"
                                            value={formData.maintenanceNotes}
                                            onChange={(e) => setFormData({ ...formData, maintenanceNotes: e.target.value })}
                                            placeholder="Describe the maintenance required..."
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.assignedTo', 'Assigned Driver')}</label>
                                    <div className="relative">
                                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <select
                                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none bg-white"
                                            value={formData.assignedTo || ''}
                                            onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                                        >
                                            <option value="">{t('common.unassigned', 'Unassigned')}</option>
                                            {drivers.map(u => (
                                                <option key={u.id} value={u.id}>{formatName(u.name)}</option>
                                            ))}
                                        </select>
                                    </div>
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
                                        className="px-6 py-2 bg-brand text-white rounded-xl hover:bg-brand-hover transition-colors shadow-lg shadow-indigo-200 font-medium flex items-center gap-2"
                                    >
                                        {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                                        {editingVehicle ? t('common.save', 'Save') : t('common.create', 'Create')}
                                    </button>
                                </div>
                            </form>
                        )}

                        {activeTab === 'HISTORY' && (
                            <div className="space-y-4 animate-fadeIn">
                                {!showMaintenanceForm ? (
                                    <>
                                        <div className="flex justify-between items-center">
                                            <h4 className="font-medium text-gray-900">{t('fleet.maintenance.history', 'Service Log')}</h4>
                                            <button
                                                onClick={() => setShowMaintenanceForm(true)}
                                                className="text-xs bg-brand/10 text-brand px-3 py-1.5 rounded-lg font-medium hover:bg-brand/20 transition-colors flex items-center gap-1"
                                            >
                                                <Plus className="w-3 h-3" />
                                                {t('fleet.maintenance.log', 'Log Service')}
                                            </button>
                                        </div>

                                        {isMaintenanceLoading ? (
                                            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-brand" /></div>
                                        ) : maintenanceRecords.length === 0 ? (
                                            <div className="text-center py-8 text-gray-500 text-sm italic">No maintenance records found.</div>
                                        ) : (
                                            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                                {maintenanceRecords.map(record => (
                                                    <div key={record.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100/50">
                                                        <div className="flex justify-between items-start mb-1">
                                                            <div className="flex items-center gap-2">
                                                                <Wrench className="w-3.5 h-3.5 text-gray-400" />
                                                                <span className="font-medium text-gray-900 text-sm">{t(`fleet.maintenance.types.${record.type}`, record.type)}</span>
                                                            </div>
                                                            <span className="text-xs text-gray-500">{record.date.toLocaleDateString()}</span>
                                                        </div>
                                                        <div className="text-xs text-gray-600 mb-1">{record.provider} • {record.mileageAtService.toLocaleString()} km</div>
                                                        {record.notes && <p className="text-xs text-gray-500 italic">"{record.notes}"</p>}
                                                        <div className="mt-2 text-right">
                                                            <span className="text-xs font-bold text-gray-900">${record.cost}</span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <form onSubmit={handleMaintenanceSubmit} className="space-y-4 animate-fadeIn">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenance.type', 'Service Type')}</label>
                                            <select
                                                required
                                                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none bg-white"
                                                value={maintenanceForm.type}
                                                onChange={(e) => setMaintenanceForm({ ...maintenanceForm, type: e.target.value as any })}
                                            >
                                                <option value="OIL_CHANGE">Oil Change</option>
                                                <option value="TIRE_ROTATION">Tire Rotation</option>
                                                <option value="BRAKE_SERVICE">Brake Service</option>
                                                <option value="INSPECTION">Inspection</option>
                                                <option value="BATTERY">Battery</option>
                                                <option value="REPAIR">Repair</option>
                                                <option value="OTHER">Other</option>
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenance.date', 'Date')}</label>
                                                <input
                                                    type="date"
                                                    required
                                                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                                    value={maintenanceForm.date ? new Date(maintenanceForm.date).toISOString().split('T')[0] : ''}
                                                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, date: new Date(e.target.value) })}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenance.cost', 'Cost')}</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    required
                                                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                                    value={maintenanceForm.cost}
                                                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, cost: parseFloat(e.target.value) })}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenance.provider', 'Provider')}</label>
                                                <input
                                                    type="text"
                                                    required
                                                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                                    value={maintenanceForm.provider}
                                                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, provider: e.target.value })}
                                                    placeholder="e.g. Workshop"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenance.mileage', 'Mileage')}</label>
                                                <input
                                                    type="number"
                                                    required
                                                    className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none"
                                                    value={maintenanceForm.mileageAtService}
                                                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, mileageAtService: parseInt(e.target.value) })}
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('fleet.maintenance.notes', 'Notes')}</label>
                                            <textarea
                                                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand outline-none min-h-[60px]"
                                                value={maintenanceForm.notes}
                                                onChange={(e) => setMaintenanceForm({ ...maintenanceForm, notes: e.target.value })}
                                                placeholder="Additional details..."
                                            />
                                        </div>

                                        <div className="flex gap-2 pt-2">
                                            <button
                                                type="button"
                                                onClick={() => setShowMaintenanceForm(false)}
                                                className="flex-1 py-2 text-gray-600 bg-gray-100 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
                                            >
                                                {t('common.cancel')}
                                            </button>
                                            <button
                                                type="submit"
                                                className="flex-1 py-2 bg-brand text-white rounded-xl text-sm font-medium hover:bg-brand-hover transition-colors shadow-md"
                                            >
                                                {t('common.save', 'Save')}
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default FleetManagement;
