import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2, ArrowRight, ArrowLeft, Building2, User, CreditCard, AlertCircle } from 'lucide-react';
import { tenantService } from '../services/tenantService';

interface TenantRegistrationProps {
    initialTier?: string;
    onSuccess: (user: any) => void;
    onBack: () => void;
}

const TenantRegistration: React.FC<TenantRegistrationProps> = ({ initialTier = 'starter', onSuccess, onBack }) => {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form State
    const [adminName, setAdminName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [orgName, setOrgName] = useState('');
    const [slug, setSlug] = useState('');
    const [phone, setPhone] = useState('');
    const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);

    const [tier, setTier] = useState(initialTier);

    // Auto-generate slug from org name
    useEffect(() => {
        if (orgName && step === 2) {
            const suggested = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
            setSlug(suggested);
        }
    }, [orgName, step]);

    const checkSlug = async () => {
        if (!slug || slug.length < 3) return;
        const available = await tenantService.checkAvailability(slug);
        setSlugAvailable(available);
    };

    const validateStep1 = () => {
        if (password.length < 8) {
            setError('Password must be at least 8 characters long.');
            return false;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return false;
        }
        // Basic email regex
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError('Please enter a valid email address.');
            return false;
        }
        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (step === 1) {
            if (!validateStep1()) return;
            setStep(2);
            return;
        }

        if (step === 2) {
            setStep(3);
            return;
        }

        if (step === 3) {
            setLoading(true);
            try {
                const { user } = await tenantService.registerTenant(
                    { name: orgName, slug, phone, tier },
                    { name: adminName, email, password }
                );
                onSuccess(user);
            } catch (err: any) {
                console.error(err);
                setError(err.message || 'Registration failed. Please try again.');
                setLoading(false);
            }
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <button onClick={onBack} className="flex items-center text-gray-500 hover:text-gray-900 mb-6 transition-colors">
                    <ArrowLeft size={16} className="mr-1" /> Back to Home
                </button>
                <h2 className="text-center text-3xl font-extrabold text-gray-900">
                    Create your account
                </h2>
                <p className="mt-2 text-center text-sm text-gray-600">
                    Step {step} of 3
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 relative overflow-hidden">

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg flex items-start gap-2 text-red-600 text-sm">
                            <AlertCircle size={16} className="mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <AnimatePresence mode="wait">
                            {step === 1 && (
                                <motion.div
                                    key="step1"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="space-y-4"
                                >
                                    <div className="mb-4">
                                        <div className="text-lg font-medium text-gray-900 flex items-center gap-2">
                                            <User className="text-indigo-600" /> Account Owner
                                        </div>
                                        <p className="text-sm text-gray-500 mt-1">
                                            This user will have <strong>full administrative access</strong> to manage the organization, users, and billing.
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Full Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={adminName}
                                            onChange={e => setAdminName(e.target.value)}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Email Address</label>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={e => setEmail(e.target.value)}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Password</label>
                                        <input
                                            type="password"
                                            required
                                            minLength={8}
                                            value={password}
                                            onChange={e => setPassword(e.target.value)}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                            placeholder="Min. 8 characters"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
                                        <input
                                            type="password"
                                            required
                                            minLength={8}
                                            value={confirmPassword}
                                            onChange={e => setConfirmPassword(e.target.value)}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                </motion.div>
                            )}

                            {step === 2 && (
                                <motion.div
                                    key="step2"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="space-y-4"
                                >
                                    <div className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                                        <Building2 className="text-indigo-600" /> Organization Info
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Company Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={orgName}
                                            onChange={e => setOrgName(e.target.value)}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Workspace URL</label>
                                        <div className="mt-1 flex rounded-md shadow-sm">
                                            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                                                gonow.app/
                                            </span>
                                            <input
                                                type="text"
                                                required
                                                value={slug}
                                                onChange={e => { setSlug(e.target.value.toLowerCase()); setSlugAvailable(null); }}
                                                onBlur={checkSlug}
                                                className={`flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border-gray-300 ${slugAvailable === true ? 'border-green-500 ring-green-500' :
                                                    slugAvailable === false ? 'border-red-500 ring-red-500' : ''
                                                    }`}
                                            />
                                        </div>
                                        {slugAvailable === false && <p className="mt-1 text-xs text-red-600">That URL is already taken.</p>}
                                        {slugAvailable === true && <p className="mt-1 text-xs text-green-600">Available!</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Phone Number</label>
                                        <input
                                            type="tel"
                                            required
                                            value={phone}
                                            onChange={e => setPhone(e.target.value)}
                                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                        />
                                    </div>
                                </motion.div>
                            )}

                            {step === 3 && (
                                <motion.div
                                    key="step3"
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    className="space-y-4"
                                >
                                    <div className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
                                        <CreditCard className="text-indigo-600" /> Confirm Plan
                                    </div>

                                    <div className="grid grid-cols-1 gap-3">
                                        {['starter', 'pro', 'enterprise'].map((t) => (
                                            <div
                                                key={t}
                                                onClick={() => setTier(t)}
                                                className={`
                            relative rounded-lg border p-4 cursor-pointer flex justify-between items-center hover:border-indigo-500 transition-all
                            ${tier === t ? 'border-indigo-600 ring-1 ring-indigo-600 bg-indigo-50' : 'border-gray-300'}
                          `}
                                            >
                                                <div>
                                                    <h3 className="text-sm font-medium text-gray-900 uppercase">{t}</h3>
                                                    <p className="text-xs text-gray-500">
                                                        {t === 'starter' && '14-Day Free Trial'}
                                                        {t === 'pro' && '$29/mo'}
                                                        {t === 'enterprise' && 'Custom pricing'}
                                                    </p>
                                                </div>
                                                {tier === t && <Check className="text-indigo-600" size={20} />}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-4 bg-gray-50 p-4 rounded-md">
                                        <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Summary</h4>
                                        <dl className="text-sm">
                                            <div className="flex justify-between py-1">
                                                <dt className="text-gray-600">Admin</dt>
                                                <dd className="font-medium text-gray-900">{adminName}</dd>
                                            </div>
                                            <div className="flex justify-between py-1">
                                                <dt className="text-gray-600">Company</dt>
                                                <dd className="font-medium text-gray-900">{orgName}</dd>
                                            </div>
                                            <div className="flex justify-between py-1">
                                                <dt className="text-gray-600">URL</dt>
                                                <dd className="font-medium text-gray-900">gonow.app/{slug}</dd>
                                            </div>
                                        </dl>
                                    </div>

                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="flex justify-between pt-4">
                            {step > 1 && (
                                <button
                                    type="button"
                                    onClick={() => setStep(s => s - 1)}
                                    className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Back
                                </button>
                            )}
                            <button
                                type="submit"
                                disabled={loading || (step === 2 && slugAvailable === false)}
                                className={`
                    w-full inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700
                    ${step > 1 ? 'ml-3' : ''}
                  `}
                            >
                                {loading ? (
                                    <Loader2 className="animate-spin" size={20} />
                                ) : step === 3 ? (
                                    'Create Account'
                                ) : (
                                    'Next'
                                )}
                            </button>
                        </div>

                    </form>
                </div>
            </div>
        </div>
    );
};

export default TenantRegistration;
