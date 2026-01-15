import React from 'react';
import { ArrowRight, Check, MapPin, BarChart3, Users, Truck } from 'lucide-react';
import { motion } from 'framer-motion';

interface LandingPageProps {
    onLoginClick: () => void;
    onRegisterClick: (tier?: string) => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLoginClick, onRegisterClick }) => {
    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
            {/* Navbar */}
            <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center gap-2">
                            <img src="/logo.png" alt="GoNow Logo" className="w-8 h-8 object-contain" />
                            <span className="font-bold text-xl text-gray-900">GoNow</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <button
                                onClick={onLoginClick}
                                className="text-gray-600 hover:text-gray-900 font-medium text-sm transition-colors"
                            >
                                Sign In
                            </button>
                            <button
                                onClick={() => onRegisterClick()}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center gap-1"
                            >
                                Start Free <ArrowRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <div className="relative overflow-hidden pt-16 pb-24 lg:pt-32 lg:pb-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <motion.h1
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-4xl md:text-6xl font-extrabold tracking-tight text-gray-900 mb-6"
                        >
                            Logistics Simplified for <span className="text-indigo-600">Growing Teams</span>
                        </motion.h1>
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                            className="text-xl text-gray-500 mb-10 max-w-2xl mx-auto"
                        >
                            Route optimization, fleet management, and real-time tracking in one powerful platform.
                        </motion.p>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="flex justify-center gap-4"
                        >
                            <button
                                onClick={() => onRegisterClick()}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-indigo-500/25 transition-all flex items-center gap-2"
                            >
                                Get Started for Free <ArrowRight className="w-5 h-5" />
                            </button>
                        </motion.div>
                    </div>
                </div>
            </div>

            {/* Features Grid */}
            <div className="py-24 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-gray-900">Everything you need to deliver</h2>
                    </div>
                    <div className="grid md:grid-cols-3 gap-12">
                        {[
                            { icon: MapPin, title: 'Smart Routing', desc: 'Optimize delivery routes automatically to save time and fuel.' },
                            { icon: Truck, title: 'Fleet Management', desc: 'Track vehicle maintenance, assignments, and capacity.' },
                            { icon: BarChart3, title: 'Analytics', desc: 'Real-time insights into delivery performance and costs.' },
                        ].map((f, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: i * 0.1 }}
                                className="p-8 rounded-2xl bg-gray-50 border border-gray-100 hover:border-indigo-100 transition-colors"
                            >
                                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 mb-6">
                                    <f.icon size={24} />
                                </div>
                                <h3 className="text-xl font-bold text-gray-900 mb-3">{f.title}</h3>
                                <p className="text-gray-500 leading-relaxed">{f.desc}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Pricing Section */}
            <div className="py-24 bg-gray-50" id="pricing">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold text-gray-900">Simple, transparent pricing</h2>
                        <p className="mt-4 text-gray-500">Choose the plan that fits your business size.</p>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        {/* Trial Plan */}
                        <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm flex flex-col">
                            <div className="mb-4">
                                <span className="text-sm font-bold text-indigo-600 uppercase tracking-wide">Discovery</span>
                                <div className="mt-2 flex items-baseline gap-1">
                                    <span className="text-4xl font-bold text-gray-900">Free</span>
                                    <span className="text-gray-500">/ 14 Days</span>
                                </div>
                                <p className="text-sm text-gray-500 mt-2">Full access to test drive the platform.</p>
                            </div>
                            <ul className="space-y-3 mb-8 flex-1">
                                {['Up to 5 Drivers', 'Smart Route Optimization', 'Proof of Delivery (Photos)', 'Real-time Tracking'].map((feat, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm text-gray-600">
                                        <Check size={16} className="text-green-500 shrink-0" /> {feat}
                                    </li>
                                ))}
                            </ul>
                            <button
                                onClick={() => onRegisterClick('starter')}
                                className="w-full py-3 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl transition-colors"
                            >
                                Start 14-Day Trial
                            </button>
                        </div>

                        {/* Pro Plan */}
                        <div className="bg-white rounded-2xl p-8 border-2 border-indigo-600 shadow-xl flex flex-col relative scale-105">
                            <div className="absolute top-0 right-0 bg-indigo-600 text-white text-xs font-bold px-3 py-1 rounded-bl-xl rounded-tr-lg">BEST VALUE</div>
                            <div className="mb-4">
                                <span className="text-sm font-bold text-indigo-600 uppercase tracking-wide">Pro</span>
                                <div className="mt-2 flex items-baseline gap-1">
                                    <span className="text-4xl font-bold text-gray-900">$29</span>
                                    <span className="text-gray-500">/mo</span>
                                </div>
                                <p className="text-sm text-gray-500 mt-2">Everything you need to scale.</p>
                            </div>
                            <ul className="space-y-3 mb-8 flex-1">
                                {[
                                    'Up to 50 Drivers',
                                    'Advanced Route Optimization',
                                    'Live GPS Tracking',
                                    'Proof of Delivery (Signatures)',
                                    'Customer Notifications (SMS/Email)',
                                    'Fleet & Maintenance Management',
                                    '30-Day History & Analytics'
                                ].map((feat, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm text-gray-600">
                                        <Check size={16} className="text-indigo-600 shrink-0" /> {feat}
                                    </li>
                                ))}
                            </ul>
                            <button
                                onClick={() => onRegisterClick('pro')}
                                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors"
                            >
                                Get Started
                            </button>
                        </div>

                        {/* Enterprise Plan */}
                        <div className="bg-white rounded-2xl p-8 border border-gray-200 shadow-sm flex flex-col">
                            <div className="mb-4">
                                <span className="text-sm font-bold text-indigo-600 uppercase tracking-wide">Enterprise</span>
                                <div className="mt-2 flex items-baseline gap-1">
                                    <span className="text-4xl font-bold text-gray-900">Custom</span>
                                </div>
                                <p className="text-sm text-gray-500 mt-2">For large scale operations.</p>
                            </div>
                            <ul className="space-y-3 mb-8 flex-1">
                                {['Unlimited Drivers & Users', 'API Access & Integrations', 'White Labeling', 'Multiple Warehouse Support', 'Dedicated Account Manager', 'SLA Support'].map((feat, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm text-gray-600">
                                        <Check size={16} className="text-green-500 shrink-0" /> {feat}
                                    </li>
                                ))}
                            </ul>
                            <button
                                onClick={() => onRegisterClick('enterprise')}
                                className="w-full py-3 px-4 bg-white border-2 border-indigo-100 hover:border-indigo-200 text-indigo-700 font-bold rounded-xl transition-colors"
                            >
                                Contact Sales
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="bg-white border-t border-gray-100 py-12">
                <div className="max-w-7xl mx-auto px-4 text-center text-gray-500 text-sm">
                    <p>© {new Date().getFullYear()} GoNow Logistics Systems. All rights reserved.</p>
                </div>
            </div>
        </div>
    );
};

export default LandingPage;
