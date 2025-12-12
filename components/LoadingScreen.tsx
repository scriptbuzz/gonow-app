import React from 'react';

const LoadingScreen: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center h-screen bg-gray-50 font-sans">
            <div className="w-12 h-12 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <h2 className="mt-4 text-gray-700 font-semibold">GoNow Planner</h2>
            <p className="mt-2 text-sm text-gray-500">Loading application...</p>
        </div>
    );
};

export default LoadingScreen;
