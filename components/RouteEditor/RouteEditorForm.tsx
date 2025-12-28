import React from 'react';
import { Calendar as CalendarIcon, User as UserIcon, AlignLeft, Hash } from 'lucide-react';
import { User, Role, Status } from '../../types';

interface RouteEditorFormProps {
    t: (key: string, defaultValue?: string) => string;
    canEditDetails: boolean;
    title: string;
    setTitle: (val: string) => void;
    description: string;
    setDescription: (val: string) => void;
    assignedTo: string;
    setAssigneeId: (val: string) => void;
    dueDate: string;
    setDueDate: (val: string) => void;
    status: Status;
    setStatus: (val: Status) => void;
    businessUsers: User[];
    isManager: boolean;
    isNewRoute: boolean;
}

export const RouteEditorForm: React.FC<RouteEditorFormProps> = ({
    t,
    canEditDetails,
    title,
    setTitle,
    description,
    setDescription,
    assignedTo,
    setAssigneeId,
    dueDate,
    setDueDate,
    status,
    setStatus,
    businessUsers,
    isManager,
    isNewRoute
}) => {
    return (
        <div className="bg-gray-50 border-b border-gray-100 p-4 md:p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Title */}
                <div className="space-y-1 md:col-span-2 lg:col-span-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                        <Hash size={10} /> {t('routes.titleProp', 'Route Task Title')}
                    </label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={t('routes.autoIdPlaceholder', 'Auto-generated ID (if empty)')}
                        disabled={!canEditDetails}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm font-medium bg-white disabled:bg-gray-50 disabled:text-gray-500"
                    />
                </div>

                {/* Assignee */}
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                        <UserIcon size={10} /> {t('routes.assignee', 'Assign Driver')}
                    </label>
                    <select
                        value={assignedTo}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        disabled={!canEditDetails}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm font-medium bg-white disabled:bg-gray-50 disabled:text-gray-500 appearance-none cursor-pointer"
                    >
                        <option value="">{t('routes.selectDriver', 'Select a driver...')}</option>
                        {businessUsers.map(user => (
                            <option key={user.id} value={user.id}>{user.name}</option>
                        ))}
                    </select>
                </div>

                {/* Due Date */}
                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                        <CalendarIcon size={10} /> {t('routes.dueDate', 'Schedule For')}
                    </label>
                    <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        disabled={!canEditDetails}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm font-medium bg-white disabled:bg-gray-50 disabled:text-gray-500 cursor-pointer"
                    />
                </div>

                {/* Status (Only for editing/Manager) */}
                {!isNewRoute && (
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                            Status
                        </label>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value as Status)}
                            disabled={!isManager}
                            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm font-medium bg-white disabled:bg-gray-50 disabled:text-gray-500 appearance-none cursor-pointer"
                        >
                            <option value={Status.PENDING}>{t('status.pending', 'Pending')}</option>
                            <option value={Status.COMPLETED}>{t('status.completed', 'Completed')}</option>
                        </select>
                    </div>
                )}
            </div>

            {/* Description */}
            <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-1 flex items-center gap-1">
                    <AlignLeft size={10} /> {t('routes.description', 'Internal Notes / Packing List Overview')}
                </label>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('routes.descPlaceholder', 'Add instructions or load details...')}
                    rows={2}
                    disabled={!canEditDetails}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm bg-white disabled:bg-gray-50 disabled:text-gray-500 resize-none"
                />
            </div>
        </div>
    );
};
