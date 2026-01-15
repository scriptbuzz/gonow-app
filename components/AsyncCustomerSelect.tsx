
import React, { useState, useEffect, useRef } from 'react';
import { Search, X, Loader2, Building2 } from 'lucide-react';
import { Customer } from '../types';
import { CustomerService } from '../services/customerService';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';

interface AsyncCustomerSelectProps {
    onSelect: (customer: Customer) => void;
    placeholder?: string;
    className?: string;
}

const AsyncCustomerSelect: React.FC<AsyncCustomerSelectProps> = ({ onSelect, placeholder, className }) => {
    const { t } = useTranslation();
    const { currentUser } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [results, setResults] = useState<Customer[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const timeoutId = setTimeout(async () => {
            if (searchTerm.trim().length >= 2) {
                if (!currentUser?.tenantId) return;

                setIsLoading(true);
                setIsOpen(true);
                try {
                    const customers = await CustomerService.searchCustomers(searchTerm, currentUser.tenantId);
                    setResults(customers);
                } catch (error) {
                    console.error("Search failed", error);
                    setResults([]);
                } finally {
                    setIsLoading(false);
                }
            } else {
                setResults([]);
                if (!searchTerm) setIsOpen(false);
            }
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [searchTerm, currentUser]);

    const handleSelect = (customer: Customer) => {
        onSelect(customer);
        setSearchTerm('');
        setIsOpen(false);
    };

    return (
        <div className={`relative ${className}`} ref={wrapperRef}>
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={placeholder || t('common.search', 'Search...')}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all text-sm"
                />
                {isLoading ? (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-indigo-500 animate-spin" size={18} />
                ) : searchTerm && (
                    <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            {isOpen && (searchTerm.length >= 2) && (
                <div className="absolute z-50 w-full mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-60 overflow-y-auto animate-fadeIn">
                    {results.length > 0 ? (
                        results.map(customer => (
                            <button
                                key={customer.id}
                                onClick={() => handleSelect(customer)}
                                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 border-b border-gray-50 last:border-0 transition-colors"
                            >
                                <div className={`shrink-0 w-8 h-8 rounded-lg bg-${customer.color}-100 text-${customer.color}-600 flex items-center justify-center`}>
                                    <Building2 size={16} />
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-gray-900">{customer.name}</div>
                                    <div className="text-xs text-gray-500 truncate">
                                        {[customer.city, customer.address].filter(Boolean).join(', ')}
                                    </div>
                                </div>
                            </button>
                        ))
                    ) : (
                        <div className="px-4 py-6 text-center text-gray-400 text-sm">
                            {!isLoading && t('common.noResults', 'No results found')}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AsyncCustomerSelect;
