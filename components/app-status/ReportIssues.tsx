import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageSquare, Clock, User, Send, Activity, Trash2, Edit2, Ticket } from 'lucide-react';
import { collection, addDoc, query, where, getDocs, orderBy, updateDoc, deleteDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { AppIssue, Role } from '../../types';
import { format } from 'date-fns';
import { enUS, ar } from 'date-fns/locale';

interface ReportIssuesProps {
    onConfirm?: (title: string, message: string, onConfirm: () => void, variant?: 'info' | 'danger' | 'warning', confirmLabel?: string) => void;
}

const ReportIssues: React.FC<ReportIssuesProps> = ({ onConfirm, tenants }) => {
    const { t, i18n } = useTranslation();
    const dateLocale = i18n.language === 'ar' ? ar : enUS;
    const { currentUser, userRole } = useAuth();

    const handleDeleteIssue = async (issueId: string) => {
        if (!onConfirm) return;

        onConfirm(
            t('appStatus.deleteIssue'),
            t('appStatus.deleteIssueConfirm'),
            async () => {
                try {
                    await deleteDoc(doc(db, 'app_issues', issueId));
                    fetchIssues();
                } catch (error) {
                    console.error('Error deleting issue:', error);
                }
            },
            'danger',
            t('common.delete')
        );
    };

    // Issue Reporting State
    const [issues, setIssues] = useState<AppIssue[]>([]);
    const [newIssueDescription, setNewIssueDescription] = useState('');
    const [newIssueSeverity, setNewIssueSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('LOW');
    const [loadingIssues, setLoadingIssues] = useState(false);
    const [submittingIssue, setSubmittingIssue] = useState(false);
    const [commentText, setCommentText] = useState<{ [key: string]: string }>({});

    // Editing State
    const [editingIssue, setEditingIssue] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<{
        description: string;
        severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
        status: 'PENDING' | 'CLOSED';
    }>({ description: '', severity: 'LOW', status: 'PENDING' });

    useEffect(() => {
        fetchIssues();
    }, [currentUser, userRole]);

    const fetchIssues = async () => {
        if (!currentUser) return;
        setLoadingIssues(true);
        try {
            let q;
            if (userRole === Role.SUPER_ADMIN) {
                // Super Admin sees ALL issues
                q = query(collection(db, 'app_issues'), orderBy('reportedAt', 'desc'));
            } else if (userRole === Role.MANAGER || userRole === Role.ADMINISTRATOR) {
                q = query(collection(db, 'app_issues'), where('tenantId', '==', currentUser.tenantId), orderBy('reportedAt', 'desc'));
            } else {
                // Removing orderBy to avoid "Missing Index" error for compound query (userId + reportedAt)
                q = query(collection(db, 'app_issues'), where('tenantId', '==', currentUser.tenantId), where('userId', '==', currentUser.uid));
            }

            const querySnapshot = await getDocs(q);
            const issuesList: AppIssue[] = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data() as any;
                issuesList.push({
                    id: doc.id,
                    ticketNumber: data.ticketNumber || 'N/A',
                    userId: data.userId,
                    userName: data.userName,
                    reportedAt: data.reportedAt.toDate(),
                    issueDescription: data.issueDescription,
                    severity: data.severity || 'LOW',
                    status: data.status,
                    developerComment: data.developerComment,
                    tenantId: data.tenantId
                });
            });

            // Client-side sort to ensure correct order (especially for filtered queries)
            issuesList.sort((a, b) => b.reportedAt.getTime() - a.reportedAt.getTime());

            setIssues(issuesList);
        } catch (error) {
            console.error('Error fetching issues:', error);
        } finally {
            setLoadingIssues(false);
        }
    };

    const generateTicketNumber = () => {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `TKT - ${timestamp}${random} `;
    };

    const handleSubmitIssue = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newIssueDescription.trim() || !currentUser) return;

        setSubmittingIssue(true);
        try {
            const newIssue = {
                ticketNumber: generateTicketNumber(),
                userId: currentUser.uid,
                userName: currentUser.displayName || currentUser.email || 'Unknown User',
                reportedAt: Timestamp.now(),
                issueDescription: newIssueDescription,
                severity: newIssueSeverity,
                status: 'PENDING',
                tenantId: currentUser.tenantId
            };
            await addDoc(collection(db, 'app_issues'), newIssue);
            setNewIssueDescription('');
            setNewIssueSeverity('LOW');
            fetchIssues();
        } catch (error) {
            console.error('Error submitting issue:', error);
        } finally {
            setSubmittingIssue(false);
        }
    };

    const handleUpdateIssue = async (issueId: string, updates: Partial<AppIssue>) => {
        try {
            const issueRef = doc(db, 'app_issues', issueId);
            await updateDoc(issueRef, updates);
            fetchIssues();
            setCommentText(prev => ({ ...prev, [issueId]: '' }));
        } catch (error) {
            console.error('Error updating issue:', error);
        }
    };

    const startEditing = (issue: AppIssue) => {
        setEditingIssue(issue.id);
        setEditForm({
            description: issue.issueDescription,
            severity: issue.severity,
            status: issue.status
        });
    };

    const saveEdit = async () => {
        if (!editingIssue) return;
        try {
            await handleUpdateIssue(editingIssue, {
                issueDescription: editForm.description,
                severity: editForm.severity,
                status: editForm.status
            });
            setEditingIssue(null);
        } catch (error) {
            console.error('Error saving edit:', error);
        }
    };

    const cancelEdit = () => {
        const issue = issues.find(i => i.id === editingIssue);
        const hasChanges = issue && (
            issue.issueDescription !== editForm.description ||
            issue.severity !== editForm.severity ||
            issue.status !== editForm.status
        );

        if (hasChanges && onConfirm) {
            onConfirm(
                t('common.unsavedChanges'),
                t('common.confirmDiscard'),
                () => setEditingIssue(null),
                'warning',
                t('common.discard')
            );
        } else {
            setEditingIssue(null);
        }
    };

    const getSeverityColor = (severity: string) => {
        switch (severity) {
            case 'CRITICAL': return 'bg-red-100 text-red-800 border-red-200';
            case 'HIGH': return 'bg-orange-100 text-orange-800 border-orange-200';
            case 'MEDIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'LOW': return 'bg-blue-100 text-blue-800 border-blue-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const handleCancelReport = () => {
        if (!newIssueDescription.trim()) {
            setNewIssueSeverity('LOW');
            return;
        }

        if (onConfirm) {
            onConfirm(
                t('common.unsavedChanges'),
                t('common.confirmDiscard'),
                () => {
                    setNewIssueDescription('');
                    setNewIssueSeverity('LOW');
                },
                'warning',
                t('common.discard')
            );
        } else {
            setNewIssueDescription('');
            setNewIssueSeverity('LOW');
        }
    };

    return (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Ticket size={20} className="text-indigo-600" />
                {userRole === 'SUPER_ADMIN' ? t('appStatus.globalIssueTracker') : t('appStatus.reportIssue')}
            </h3>
            {userRole !== Role.SUPER_ADMIN && (
                <form onSubmit={handleSubmitIssue} className="mb-8">
                    <div className="flex flex-col md:flex-row gap-4 mb-3">
                        <div className="flex-1">
                            <textarea
                                value={newIssueDescription}
                                onChange={(e) => setNewIssueDescription(e.target.value)}
                                placeholder={t('appStatus.issueDescription')}
                                className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                rows={3}
                                required
                            />
                        </div>
                        <div className="w-full md:w-48">
                            <label className="block text-sm font-medium text-gray-700 mb-1">{t('appStatus.severity')}</label>
                            <select
                                value={newIssueSeverity}
                                onChange={(e) => setNewIssueSeverity(e.target.value as any)}
                                className="w-full p-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            >
                                <option value="LOW">{t('appStatus.low')}</option>
                                <option value="MEDIUM">{t('appStatus.medium')}</option>
                                <option value="HIGH">{t('appStatus.high')}</option>
                                <option value="CRITICAL">{t('appStatus.critical')}</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex justify-end gap-3">
                        {newIssueDescription.trim().length > 0 && (
                            <button
                                type="button"
                                onClick={handleCancelReport}
                                disabled={submittingIssue}
                                className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 disabled:opacity-50 font-medium transition-colors"
                            >
                                {t('common.cancel')}
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={submittingIssue}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                        >
                            {submittingIssue ? <Activity className="animate-spin" size={16} /> : <Send size={16} />}
                            {t('appStatus.submitIssue')}
                        </button>
                    </div>
                </form>
            )}

            <h3 className="text-md font-semibold text-gray-800 mb-4">{t('appStatus.issueHistory')}</h3>

            {loadingIssues ? (
                <div className="text-center py-4 text-gray-500">{t('common.loading')}</div>
            ) : issues.length === 0 ? (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                    {t('appStatus.noIssuesReported')}
                </div>
            ) : (
                <div className="space-y-4">
                    {issues.map((issue) => {
                        const tenantName = tenants?.find(t => t.id === issue.tenantId)?.name || issue.tenantId;

                        return (
                            <div key={issue.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                                {editingIssue === issue.id ? (
                                    // Edit Mode
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="font-mono text-sm font-bold text-gray-500">{issue.ticketNumber}</span>
                                            <span className="text-xs text-gray-400">{t('common.editing')}</span>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">{t('appStatus.description')}</label>
                                            <textarea
                                                value={editForm.description}
                                                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                                rows={3}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">{t('appStatus.severity')}</label>
                                                <select
                                                    value={editForm.severity}
                                                    onChange={(e) => setEditForm({ ...editForm, severity: e.target.value as any })}
                                                    className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                                >
                                                    <option value="LOW">{t('appStatus.low')}</option>
                                                    <option value="MEDIUM">{t('appStatus.medium')}</option>
                                                    <option value="HIGH">{t('appStatus.high')}</option>
                                                    <option value="CRITICAL">{t('appStatus.critical')}</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">{t('appStatus.status')}</label>
                                                <select
                                                    value={editForm.status}
                                                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                                                    className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                                >
                                                    <option value="PENDING">{t('appStatus.pending')}</option>
                                                    <option value="CLOSED">{t('appStatus.closed')}</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap justify-end gap-2 mt-2">
                                            <button
                                                onClick={cancelEdit}
                                                className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                                            >
                                                {t('common.cancel')}
                                            </button>
                                            <button
                                                onClick={saveEdit}
                                                className="px-3 py-1.5 text-sm bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg"
                                            >
                                                {t('appStatus.saveChanges')}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    // View Mode
                                    <>
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                                    <span className="font-mono text-xs font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                                                        {issue.ticketNumber}
                                                    </span>
                                                    <span className={`px - 2 py - 0.5 text - xs font - bold rounded border ${getSeverityColor(issue.severity)} `}>
                                                        {t(`appStatus.${issue.severity.toLowerCase()} `)}
                                                    </span>
                                                    <span className={`px - 2 py - 0.5 text - xs font - bold rounded - full ${issue.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                                                        } `}>
                                                        {issue.status === 'PENDING' ? t('appStatus.pending') : t('appStatus.closed')}
                                                    </span>
                                                    <span className="text-xs text-gray-500 flex items-center gap-1 ml-auto md:ml-0">
                                                        <Clock size={12} />
                                                        {format(issue.reportedAt, 'MMM d, yyyy HH:mm', { locale: dateLocale })}
                                                    </span>
                                                </div>
                                            </div>

                                            {(userRole === Role.MANAGER || userRole === Role.ADMINISTRATOR || userRole === Role.SUPER_ADMIN || currentUser?.uid === issue.userId) && (
                                                <div className="flex gap-2 ml-2 shrink-0">
                                                    <button
                                                        onClick={() => startEditing(issue)}
                                                        className="text-xs bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-2 py-1.5 md:px-3 rounded-lg transition-colors flex items-center justify-center h-8 md:h-auto w-8 md:w-auto"
                                                        title={t('appStatus.editIssue')}
                                                    >
                                                        <Edit2 size={14} className="md:hidden" />
                                                        <span className="hidden md:inline">{t('appStatus.editIssue')}</span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteIssue(issue.id)}
                                                        className="text-xs bg-white border border-red-200 hover:bg-red-50 text-red-600 px-2 py-1.5 md:px-3 rounded-lg transition-colors flex items-center justify-center h-8 md:h-auto w-8 md:w-auto"
                                                        title={t('appStatus.deleteIssue')}
                                                    >
                                                        <Trash2 size={14} className="md:hidden" />
                                                        <span className="hidden md:inline">{t('appStatus.deleteIssue')}</span>
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        <p className="text-gray-800 font-medium mb-1 whitespace-pre-wrap">{issue.issueDescription}</p>
                                        {(userRole === Role.MANAGER || userRole === Role.ADMINISTRATOR || userRole === Role.SUPER_ADMIN) && (
                                            <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                                <User size={12} />
                                                {t('appStatus.reportedBy')}: {issue.userName}
                                            </div>
                                        )}

                                        {/* Developer Comment Section */}
                                        {issue.developerComment && (
                                            <div className="mt-3 bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                                                <p className="text-xs font-bold text-indigo-800 mb-1">{t('appStatus.developerComment')}</p>
                                                <p className="text-sm text-indigo-700">{issue.developerComment}</p>
                                            </div>
                                        )}

                                        {/* Add Comment (Manager Only) */}
                                        {(userRole === Role.MANAGER || userRole === Role.ADMINISTRATOR || userRole === Role.SUPER_ADMIN) && !issue.developerComment && (
                                            <div className="mt-3 flex flex-col md:flex-row gap-2">
                                                <input
                                                    type="text"
                                                    value={commentText[issue.id] || ''}
                                                    onChange={(e) => setCommentText({ ...commentText, [issue.id]: e.target.value })}
                                                    placeholder={t('appStatus.addComment')}
                                                    className="flex-1 text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                                />
                                                <button
                                                    onClick={() => handleUpdateIssue(issue.id, { developerComment: commentText[issue.id] })}
                                                    disabled={!commentText[issue.id]}
                                                    className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors self-end md:self-auto"
                                                >
                                                    {t('common.save')}
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ReportIssues;
