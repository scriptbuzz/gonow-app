import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Activity, Server, Database, ExternalLink, Wifi, WifiOff, CheckCircle, AlertCircle, MessageSquare, Clock, User, Send } from 'lucide-react';
import { version } from '../package.json';
import { collection, getCountFromServer, addDoc, query, where, getDocs, orderBy, updateDoc, doc, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { AppIssue, Role } from '../types';
import { format } from 'date-fns';

const AppStatus = () => {
    const { t } = useTranslation();
    const { currentUser, userRole } = useAuth();
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [stats, setStats] = useState({
        users: 0,
        tasks: 0,
        customers: 0
    });
    const [loading, setLoading] = useState(true);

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
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        fetchStats();
        fetchIssues();

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [currentUser, userRole]);

    const fetchStats = async () => {
        try {
            const [usersSnap, tasksSnap, customersSnap] = await Promise.all([
                getCountFromServer(collection(db, 'users')),
                getCountFromServer(collection(db, 'todos')),
                getCountFromServer(collection(db, 'categories'))
            ]);

            setStats({
                users: usersSnap.data().count,
                tasks: tasksSnap.data().count,
                customers: customersSnap.data().count
            });
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchIssues = async () => {
        if (!currentUser) return;
        setLoadingIssues(true);
        try {
            let q;
            if (userRole === Role.MANAGER) {
                q = query(collection(db, 'app_issues'), orderBy('reportedAt', 'desc'));
            } else {
                q = query(collection(db, 'app_issues'), where('userId', '==', currentUser.uid), orderBy('reportedAt', 'desc'));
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
                    developerComment: data.developerComment
                });
            });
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
        return `TKT-${timestamp}${random}`;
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
        setEditingIssue(null);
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

    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gonow-web';

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                    <Activity className="text-indigo-600" />
                    {t('appStatus.title')}
                </h1>
                <p className="text-gray-500 mt-1">{t('appStatus.subtitle')}</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mb-8">
                {/* System Health */}
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Server size={20} className="text-gray-500" />
                        {t('appStatus.systemHealth')}
                    </h2>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-600">{t('appStatus.version')}</span>
                            <span className="text-sm font-bold text-gray-900">v{version}</span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-600">{t('appStatus.connectivity')}</span>
                            <div className={`flex items-center gap-2 text-sm font-bold ${isOnline ? 'text-green-600' : 'text-red-600'}`}>
                                {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
                                {isOnline ? t('appStatus.online') : t('appStatus.offline')}
                            </div>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <span className="text-sm font-medium text-gray-600">{t('appStatus.database')}</span>
                            <div className="flex items-center gap-2 text-sm font-bold text-green-600">
                                <CheckCircle size={16} />
                                {t('appStatus.connected')}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Resource Usage */}
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Database size={20} className="text-gray-500" />
                        {t('appStatus.resourceUsage')}
                    </h2>

                    {loading ? (
                        <div className="animate-pulse space-y-4">
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-medium text-gray-600">{t('appStatus.totalUsers')}</span>
                                <span className="text-sm font-bold text-gray-900">{stats.users}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-medium text-gray-600">{t('appStatus.totalTasks')}</span>
                                <span className="text-sm font-bold text-gray-900">{stats.tasks}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-medium text-gray-600">{t('appStatus.totalCustomers')}</span>
                                <span className="text-sm font-bold text-gray-900">{stats.customers}</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Infrastructure & Billing */}
                <div className="md:col-span-2 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <ExternalLink size={20} className="text-gray-500" />
                        {t('appStatus.infrastructure')}
                    </h2>

                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={20} />
                            <div>
                                <h3 className="text-sm font-bold text-blue-800 mb-1">{t('appStatus.billingNoteTitle')}</h3>
                                <p className="text-sm text-blue-600">
                                    {t('appStatus.billingNoteDesc')}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <a
                            href={`https://console.firebase.google.com/project/${projectId}/usage/details`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors group"
                        >
                            <div>
                                <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{t('appStatus.firebaseConsole')}</div>
                                <div className="text-xs text-gray-500">{t('appStatus.viewUsage')}</div>
                            </div>
                            <ExternalLink size={18} className="text-gray-400 group-hover:text-indigo-600" />
                        </a>

                        <a
                            href={`https://console.cloud.google.com/billing/linkedaccount?project=${projectId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors group"
                        >
                            <div>
                                <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{t('appStatus.billingDashboard')}</div>
                                <div className="text-xs text-gray-500">{t('appStatus.viewCosts')}</div>
                            </div>
                            <ExternalLink size={18} className="text-gray-400 group-hover:text-indigo-600" />
                        </a>
                    </div>
                </div>
            </div>

            {/* Report Issue Section */}
            <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <MessageSquare size={20} className="text-gray-500" />
                    {t('appStatus.reportIssue')}
                </h2>

                <form onSubmit={handleSubmitIssue} className="mb-8">
                    <div className="flex gap-4 mb-3">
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
                        <div className="w-48">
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
                    <div className="flex justify-end">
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

                <h3 className="text-md font-semibold text-gray-800 mb-4">{t('appStatus.issueHistory')}</h3>

                {loadingIssues ? (
                    <div className="text-center py-4 text-gray-500">{t('common.loading')}</div>
                ) : issues.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                        No issues reported yet.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {issues.map((issue) => (
                            <div key={issue.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                                {editingIssue === issue.id ? (
                                    // Edit Mode
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="font-mono text-sm font-bold text-gray-500">{issue.ticketNumber}</span>
                                            <span className="text-xs text-gray-400">Editing...</span>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                                            <textarea
                                                value={editForm.description}
                                                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                                className="w-full p-2 border border-gray-300 rounded-lg text-sm"
                                                rows={3}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Severity</label>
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
                                                <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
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
                                        <div className="flex justify-end gap-2 mt-2">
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
                                                    <span className={`px-2 py-0.5 text-xs font-bold rounded border ${getSeverityColor(issue.severity)}`}>
                                                        {t(`appStatus.${issue.severity.toLowerCase()}`)}
                                                    </span>
                                                    <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${issue.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                                                        }`}>
                                                        {issue.status === 'PENDING' ? t('appStatus.pending') : t('appStatus.closed')}
                                                    </span>
                                                    <span className="text-xs text-gray-500 flex items-center gap-1 ml-auto md:ml-0">
                                                        <Clock size={12} />
                                                        {format(issue.reportedAt, 'MMM d, yyyy HH:mm')}
                                                    </span>
                                                </div>
                                                <p className="text-gray-800 font-medium mb-1 whitespace-pre-wrap">{issue.issueDescription}</p>
                                                {userRole === Role.MANAGER && (
                                                    <div className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                                        <User size={12} />
                                                        {t('appStatus.reportedBy')}: {issue.userName}
                                                    </div>
                                                )}
                                            </div>

                                            {userRole === Role.MANAGER && (
                                                <button
                                                    onClick={() => startEditing(issue)}
                                                    className="ml-2 text-xs bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-3 py-1.5 rounded-lg transition-colors"
                                                >
                                                    {t('appStatus.editIssue')}
                                                </button>
                                            )}
                                        </div>

                                        {/* Developer Comment Section */}
                                        {issue.developerComment && (
                                            <div className="mt-3 bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                                                <p className="text-xs font-bold text-indigo-800 mb-1">{t('appStatus.developerComment')}</p>
                                                <p className="text-sm text-indigo-700">{issue.developerComment}</p>
                                            </div>
                                        )}

                                        {/* Add Comment (Manager Only) */}
                                        {userRole === Role.MANAGER && !issue.developerComment && (
                                            <div className="mt-3 flex gap-2">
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
                                                    className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                                                >
                                                    {t('common.save')}
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AppStatus;
