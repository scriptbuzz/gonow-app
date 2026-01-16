import React, { useState, useEffect } from 'react';
import { auth, db } from '../services/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { Role } from '../types';
import { logUserLogin } from '../services/audit';
import { getFriendlyErrorMessage } from '../utils';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPhoneNumber,
    RecaptchaVerifier,
    ConfirmationResult,
    updateProfile,
    getAdditionalUserInfo,
    User as FirebaseUser
} from 'firebase/auth';
import { Mail, Phone, Lock, User as UserIcon, ArrowRight, Loader2, AlertCircle, Info, X, Scale, Building2 } from 'lucide-react';
import { TenantService } from '../services/tenantService';
import About from './About';
import TermsModal from './TermsModal';

interface AuthProps {
    onLoginSuccess: (user: any) => void;
}

const Auth: React.FC<AuthProps> = ({ onLoginSuccess }) => {
    const [method, setMethod] = useState<'email' | 'phone'>('email');
    const [isSignUp, setIsSignUp] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form states
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
    const [pendingUser, setPendingUser] = useState<FirebaseUser | null>(null);
    const [workspaceId, setWorkspaceId] = useState('');



    useEffect(() => {
        if (method === 'phone') {
            // Clear existing verifier if it exists (it might be stale)
            if (window.recaptchaVerifier) {
                try {
                    window.recaptchaVerifier.clear();
                } catch (e) {
                    console.warn("Failed to clear old recaptcha", e);
                }
                window.recaptchaVerifier = undefined;
            }

            try {
                window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                    'size': 'invisible',
                    'callback': (response: any) => {
                        // reCAPTCHA solved, allow signInWithPhoneNumber.
                    },
                    'expired-callback': () => {
                        // Response expired. Ask user to solve reCAPTCHA again.
                    }
                });
                window.recaptchaVerifier.render(); // Explicitly render
            } catch (err) {
                console.error("Recaptcha Init Error:", err);
            }
        }

        return () => {
            if (window.recaptchaVerifier) {
                try {
                    window.recaptchaVerifier.clear();
                } catch (e) {
                    // ignore element removed error
                }
                window.recaptchaVerifier = undefined;
            }
        };
    }, [method]);

    const [organizationName, setOrganizationName] = useState('');
    const [workspaceMode, setWorkspaceMode] = useState<'create' | 'join'>('create');

    const createUserProfile = async (user: FirebaseUser, userName: string, tenantId: string, orgName: string) => {
        const userRef = doc(db, 'users', user.uid);
        await setDoc(userRef, {
            id: user.uid,
            tenantId,
            organizationName: orgName,
            name: userName,
            searchKey: userName.toLowerCase(),
            email: user.email || '',
            phoneNumber: user.phoneNumber || '',
            password: '',
            role: Role.PENDING
        }, { merge: true });
    };

    const handleCompleteProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!pendingUser || !name.trim()) return;

        setLoading(true);
        try {
            if (!workspaceId) {
                throw new Error('Workspace ID is required.');
            }

            // Verify tenant exists
            const tenant = await TenantService.getTenant(workspaceId);
            if (!tenant) {
                throw new Error('Invalid Workspace ID. Please check and try again.');
            }

            await updateProfile(pendingUser, { displayName: name });
            await createUserProfile(pendingUser, name, workspaceId, tenant.name);
            await logUserLogin('SUCCESS', pendingUser);

            setPendingUser(null);
            onLoginSuccess(pendingUser);
        } catch (err: any) {
            console.error("Profile Completion Error:", err);
            setError(getFriendlyErrorMessage(err));
            setLoading(false);
        }
    };

    // ... (useEffect Recaptcha)

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            let userCredential;
            if (isSignUp) {
                let finalTenantId = workspaceId;
                let finalOrgName = organizationName;

                if (workspaceMode === 'join') {
                    if (!workspaceId) {
                        setError('Workspace ID is required to join an organization.');
                        setLoading(false);
                        return;
                    }
                    // Verify tenant exists
                    const tenant = await TenantService.getTenant(workspaceId);
                    if (!tenant) {
                        setError('Invalid Workspace ID. Please check and try again.');
                        setLoading(false);
                        return;
                    }
                    finalOrgName = tenant.name;
                }

                // Proceed with Auth creation first
                userCredential = await createUserWithEmailAndPassword(auth, email, password);

                // If Create Mode, NOW create the tenant (so we have a user creator)
                if (workspaceMode === 'create') {
                    if (!organizationName) {
                        // Should be caught by required attribute but good to be safe
                        setError('Organization Name is required.');
                        setLoading(false); // Can't rollback user easily without admin, but flow is okay
                        return;
                    }
                    finalTenantId = await TenantService.createTenant(organizationName, userCredential.user.uid);
                }

                if (name) {
                    await updateProfile(userCredential.user, { displayName: name });
                    await createUserProfile(userCredential.user, name, finalTenantId, finalOrgName);
                }
                await logUserLogin('SUCCESS', userCredential.user);
            } else {
                userCredential = await signInWithEmailAndPassword(auth, email, password);
                await logUserLogin('SUCCESS', userCredential.user);
            }
            onLoginSuccess(userCredential.user);
        } catch (err: any) {
            console.error("Auth Error:", err);
            setError(getFriendlyErrorMessage(err));
            await logUserLogin('FAILURE', email, err.message);
            setLoading(false);
        }
    };

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const appVerifier = window.recaptchaVerifier;
            const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
            setConfirmationResult(confirmation);
        } catch (err: any) {
            setError(getFriendlyErrorMessage(err));
            if (window.recaptchaVerifier) {
                window.recaptchaVerifier.clear();
                window.recaptchaVerifier = undefined;
            }
            await logUserLogin('FAILURE', phoneNumber, `OTP Send Failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        if (!confirmationResult) return;

        try {
            const result = await confirmationResult.confirm(otp);
            const user = result.user;
            const additionalInfo = getAdditionalUserInfo(result);
            const isNew = additionalInfo?.isNewUser;

            // If explicit sign up with name, update it
            if (isSignUp && name) {
                if (!workspaceId) {
                    setError('Workspace ID is required.');
                    setLoading(false);
                    return;
                }

                // Verify tenant exists
                const tenant = await TenantService.getTenant(workspaceId);
                if (!tenant) {
                    setError('Invalid Workspace ID. Please check and try again.');
                    setLoading(false);
                    return;
                }

                await updateProfile(user, { displayName: name });
                await createUserProfile(user, name, workspaceId, tenant.name);
                await logUserLogin('SUCCESS', user);
                onLoginSuccess(user);
                return;
            }

            // If new user (or missing name) and no name provided, force profile completion
            if ((isNew || !user.displayName) && !name) {
                setPendingUser(user);
                setLoading(false);
                return;
            }

            await logUserLogin('SUCCESS', user);
            onLoginSuccess(user);
            // Intentionally do NOT set loading to false on success
        } catch (err: any) {
            console.error("OTP Verify Error:", err);
            setError(getFriendlyErrorMessage(err));
            await logUserLogin('FAILURE', phoneNumber, `OTP Verify Failed: ${err.message}`);
            setLoading(false);
        }
    };

    const [isAboutOpen, setIsAboutOpen] = useState(false);
    const [isTermsOpen, setIsTermsOpen] = useState(false);

    if (pendingUser) {
        // ... (keep existing pendingUser return)
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in">
                    <div className="p-8">
                        {/* ... keep existing content ... */}
                        <div className="text-center mb-8">
                            <div className="bg-indigo-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                <UserIcon className="text-indigo-600" size={32} />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Complete Profile</h2>
                            <p className="text-gray-500">Please enter your workspace details and name.</p>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 text-red-600 text-sm">
                                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleCompleteProfile} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Workspace ID</label>
                                <div className="relative">
                                    <Building2 className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        value={workspaceId}
                                        onChange={(e) => setWorkspaceId(e.target.value.toLowerCase())}
                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                        placeholder="company-slug"
                                        required
                                    />
                                </div>
                                <p className="text-[10px] text-gray-400 mt-1">Found in your invite email.</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                <div className="relative">
                                    <UserIcon className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-medium py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                            >
                                {loading ? <Loader2 className="animate-spin" size={20} /> : 'Complete Setup'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative z-10">
                <div className="p-8">
                    <div className="text-center mb-8">
                        <img src="/logo.png" alt="GoNow Logo" className="w-16 h-16 mx-auto mb-2 object-contain" />
                        <div className="mb-6">
                            <h1 className="text-sm font-semibold uppercase tracking-wider text-indigo-600">GoNow Logistics Systems</h1>
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">
                            {isSignUp ? 'Join Workspace' : 'Sign In'}
                        </h2>
                        <p className="text-gray-500">
                            {isSignUp ? 'Connect to your organization' : 'Enter your credentials to continue'}
                        </p>
                    </div>

                    {/* Method Toggle */}
                    <div className="flex bg-gray-100 p-1 rounded-lg mb-6">
                        <button
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${method === 'email' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                }`}
                            onClick={() => { setMethod('email'); setError(null); }}
                        >
                            Email
                        </button>
                        <button
                            className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${method === 'phone' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                }`}
                            onClick={() => { setMethod('phone'); setError(null); }}
                        >
                            Phone
                        </button>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-lg flex items-start gap-3 text-red-600 text-sm">
                            <AlertCircle size={18} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {method === 'email' ? (
                        <form onSubmit={handleEmailAuth} className="space-y-4">
                            {isSignUp && (
                                <>
                                    <div>
                                        <div className="flex gap-2 mb-4 p-1 bg-gray-100 rounded-lg">
                                            <button
                                                type="button"
                                                onClick={() => { setWorkspaceMode('create'); setWorkspaceId(''); }}
                                                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${workspaceMode === 'create' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
                                            >
                                                New Workspace
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => { setWorkspaceMode('join'); setOrganizationName(''); }}
                                                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${workspaceMode === 'join' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
                                            >
                                                Join Existing
                                            </button>
                                        </div>

                                        {workspaceMode === 'create' ? (
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
                                                <div className="relative">
                                                    <Building2 className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                    <input
                                                        type="text"
                                                        value={organizationName}
                                                        onChange={(e) => setOrganizationName(e.target.value)}
                                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="My Company LLC"
                                                        required={workspaceMode === 'create'}
                                                    />
                                                </div>
                                                <p className="text-[10px] text-gray-400 mt-1">We'll create a unique ID for you.</p>
                                            </div>
                                        ) : (
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Workspace ID</label>
                                                <div className="relative">
                                                    <Building2 className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                    <input
                                                        type="text"
                                                        value={workspaceId}
                                                        onChange={(e) => setWorkspaceId(e.target.value)}
                                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="e.g. 550e8400-e29b..."
                                                        required={workspaceMode === 'join'}
                                                    />
                                                </div>
                                                <p className="text-[10px] text-gray-400 mt-1">Ask your admin for the Workspace ID.</p>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                        <div className="relative">
                                            <UserIcon className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                placeholder="John Doe"
                                                required
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                        placeholder="you@company.com"
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                <div className="relative">
                                    <Lock className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-medium py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                            >
                                {loading ? (
                                    <Loader2 className="animate-spin" size={20} />
                                ) : (
                                    <>
                                        {isSignUp ? 'Create Account' : 'Sign In'}
                                        <ArrowRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>
                    ) : (
                        <div className="space-y-4">
                            {!confirmationResult ? (
                                <form onSubmit={handleSendOtp} className="space-y-4">
                                    <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg flex items-start gap-2 text-amber-700 text-sm mb-4">
                                        <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                        <span>Phone authentication is currently in beta and may not be fully operational.</span>
                                    </div>

                                    {isSignUp && (
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Workspace ID</label>
                                                <div className="relative">
                                                    <Building2 className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                    <input
                                                        type="text"
                                                        value={workspaceId}
                                                        onChange={(e) => setWorkspaceId(e.target.value.toLowerCase())}
                                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="company-slug"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                                <div className="relative">
                                                    <UserIcon className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                                    <input
                                                        type="text"
                                                        value={name}
                                                        onChange={(e) => setName(e.target.value)}
                                                        className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                        placeholder="John Doe"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        </>
                                    )}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                                        <div className="relative">
                                            <Phone className="absolute start-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input
                                                type="tel"
                                                value={phoneNumber}
                                                onChange={(e) => setPhoneNumber(e.target.value)}
                                                className="w-full ps-10 pe-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                                                placeholder="+1 555 000 0000"
                                                required
                                            />
                                        </div>
                                        <p className="text-xs text-gray-500 mt-1">Include country code (e.g., +1)</p>
                                    </div>

                                    <div id="recaptcha-container"></div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-medium py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                                    >
                                        {loading ? (
                                            <Loader2 className="animate-spin" size={20} />
                                        ) : (
                                            <>
                                                {isSignUp ? 'Send Verification Code' : 'Send Code'}
                                                <ArrowRight size={18} />
                                            </>
                                        )}
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleVerifyOtp} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                                        <input
                                            type="text"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-center tracking-widest text-lg"
                                            placeholder="000000"
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-medium py-2.5 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                                    >
                                        {loading ? (
                                            <Loader2 className="animate-spin" size={20} />
                                        ) : (
                                            'Verify & Sign In'
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setConfirmationResult(null)}
                                        className="w-full text-sm text-gray-500 hover:text-gray-700"
                                    >
                                        Change Phone Number
                                    </button>
                                </form>
                            )}
                        </div>
                    )}

                    <div className="mt-6 text-center pt-6 border-t border-gray-100">
                        <button
                            onClick={() => { setIsSignUp(!isSignUp); setError(null); }}
                            className="text-indigo-600 font-medium hover:text-indigo-800 transition-colors text-sm"
                        >
                            {isSignUp ? 'Already have an account? Sign In' : 'Don\'t have an account? Sign Up'}
                        </button>
                    </div>

                    <div className="mt-6 flex items-center justify-center gap-4 text-xs text-gray-400">
                        <button
                            onClick={() => setIsAboutOpen(true)}
                            className="flex items-center gap-1 hover:text-indigo-600 transition-colors"
                        >
                            <Info size={14} />
                            About GoNow
                        </button>
                        <span>•</span>
                        <button
                            onClick={() => setIsTermsOpen(true)}
                            className="hover:text-indigo-600 transition-colors"
                        >
                            Terms
                        </button>
                        <span>•</span>
                        <span>v{__APP_VERSION__}</span>
                    </div>
                </div>
            </div>

            {/* Terms Modal */}
            <TermsModal isOpen={isTermsOpen} onClose={() => setIsTermsOpen(false)} />

            {/* About Modal */}
            {isAboutOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
                    <div className="bg-white w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-scale-in">
                        <div className="flex justify-between items-center p-4 border-b border-gray-100 shrink-0">
                            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <Info className="text-indigo-600" size={20} />
                                About Application
                            </h2>
                            <button onClick={() => setIsAboutOpen(false)} className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-100 rounded-full transition-colors" aria-label="Close">
                                <X size={24} />
                            </button>
                        </div>
                        <div className="overflow-y-auto flex-1 bg-gray-50">
                            <About />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

declare global {
    interface Window {
        recaptchaVerifier: any;
    }
}

export default Auth;
