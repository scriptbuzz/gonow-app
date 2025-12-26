import React from 'react';

interface LoadingScreenProps {
    fullScreen?: boolean;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ fullScreen = true }) => {
    return (
        <div className={`flex flex-col items-center justify-center ${fullScreen ? 'h-screen' : 'h-full flex-1 py-20'} bg-gray-50 font-sans`}>
            <div className="w-12 h-12 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <h2 className="mt-4 text-gray-700 font-semibold">GoNow Planner</h2>
            <p className="mt-2 text-sm text-gray-500">Loading application...</p>
        </div>
    );
};

export default LoadingScreen;
