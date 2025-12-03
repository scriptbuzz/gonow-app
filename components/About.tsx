import React from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Truck, Users, Calendar, BarChart3, Smartphone, CheckCircle } from 'lucide-react';

const About = () => {
    const { t } = useTranslation();

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-8">
            <div className="text-center mb-12">
                <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">GoNow Planner</h1>
                <p className="text-sm text-gray-500 mb-4">© 2025 Hazim Bitar</p>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                    A comprehensive solution for delivery management, team coordination, and route planning.
                </p>
            </div>

            <div className="space-y-12">
                {/* Authentication & User Management */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl">
                            <Shield size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Authentication & Team Management</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Secure Access:</strong> Enterprise-grade security with role-based access control.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Roles:</strong> Distinct permissions for Managers (full access), Employees (task management), and Viewers (read-only).</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Team Control:</strong> Managers can easily add, edit, and manage team members directly from the dashboard.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Task Management */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
                            <Truck size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Smart Delivery Planning</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Delivery Tasks:</strong> Create and manage detailed delivery tasks with auto-assignment to creators.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Quick Route Creation:</strong> Select multiple customers from the 'Manage Delivery' list to instantly create a route.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>AI Assistance:</strong> Generate detailed task descriptions and instructions automatically.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Progress Tracking:</strong> Mark individual stops as completed with automatic timestamps.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Delivery Notes:</strong> Add specific comments and observations for each delivery destination.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Customer Management */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
                            <Users size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Manage Delivery & Customers</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Centralized Profiles:</strong> Store complete details including location, contact persons, and phone numbers.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Search & Sort:</strong> Quickly find customers by name, phone, or region, and sort by newest or name.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Visual Coding:</strong> Assign unique colors to customers for quick identification on the calendar.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Geo-Location:</strong> Integrated map links for precise navigation.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Calendar & Planning */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-purple-100 text-purple-600 rounded-xl">
                            <Calendar size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Interactive Calendar</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Flexible Views:</strong> Switch seamlessly between Month, Week, and Day views.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Smart Filtering:</strong> Filter tasks by status, date range, or assignee.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Visual Indicators:</strong> Color-coded tasks help you identify routes and priorities at a glance.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Reporting */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-rose-100 text-rose-600 rounded-xl">
                            <BarChart3 size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Analytics & Reporting</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Delivery Status:</strong> Track delivered vs. not delivered customers with 'Delivery Status Report'.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Employee Performance:</strong> Monitor team efficiency with the 'Employee Delivery Performance' report.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Data Export:</strong> Download detailed CSV reports for offline analysis.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Visit History:</strong> View detailed history of customer visits, sorted by date or name.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Mobile First */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-teal-100 text-teal-600 rounded-xl">
                            <Smartphone size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Mobile-First Experience</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Fully Responsive:</strong> Optimized for smartphones, tablets, and desktops.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Touch Optimized:</strong> Designed for easy navigation on touch screens.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Real-Time Sync:</strong> Changes update instantly across all your devices.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* App Status */}
                <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-gray-100">
                    <div className="flex items-start gap-4">
                        <div className="p-3 bg-cyan-100 text-cyan-600 rounded-xl">
                            <BarChart3 size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">System Health & Support</h2>
                            <ul className="space-y-3 text-gray-600">
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>App Health:</strong> Monitor system connectivity, database status, and resource usage.</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle size={18} className="text-green-500 mt-1 shrink-0" />
                                    <span><strong>Report Issues:</strong> Submit bug reports with severity levels, track ticket status, and view developer comments.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>
            </div >

            <div className="mt-12 text-center text-gray-400 text-sm">
                <p>© 2025 All Rights Reserved</p>
            </div>
        </div >
    );
};

export default About;
