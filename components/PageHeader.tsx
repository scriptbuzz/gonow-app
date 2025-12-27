import React, { ReactNode } from 'react';

interface PageHeaderProps {
    title: ReactNode;
    subtitle?: string;
    actions?: ReactNode;
    mobileActions?: ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, actions, mobileActions }) => {
    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="min-w-0"> {/* Added min-w-0 for truncation to work inside */}
                <h1 className="text-xl md:text-2xl font-bold text-gray-900 flex flex-wrap items-center gap-2">{title}</h1>
                {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
            </div>

            <div className="flex items-center gap-3 shrink-0">
                {/* Desktop Actions */}
                <div className="hidden md:flex items-center gap-3">
                    {actions}
                </div>

                {/* Mobile Actions - can be same as desktop or simplified */}
                <div className="flex md:hidden items-center gap-2 w-full">
                    {mobileActions || actions}
                </div>
            </div>
        </div>
    );
};
