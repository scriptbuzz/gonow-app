import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from '../App';
import { AuthProvider } from '../contexts/AuthContext';
import React from 'react';

// Mock Firebase
vi.mock('../services/firebase', () => ({
    auth: {
        currentUser: null,
        onAuthStateChanged: vi.fn((callback) => {
            callback(null); // Simulate no user logged in initially
            return () => { };
        }),
        signOut: vi.fn(),
    },
    db: {},
}));

// Mock other methods if needed
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    onSnapshot: vi.fn(() => () => { }),
    doc: vi.fn(),
    setDoc: vi.fn(),
    getDoc: vi.fn(),
    deleteDoc: vi.fn(),
}));

// Mock Translations
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => str,
        i18n: {
            language: 'en',
            changeLanguage: vi.fn(),
        },
    }),
    initReactI18next: {
        type: '3rdParty',
        init: vi.fn(),
    },
}));

// Mock Icon components to avoid Lucide issues in tests if any (usually fine, but safer)
vi.mock('lucide-react', async () => {
    const actual = await vi.importActual('lucide-react');
    return actual;
});

describe('App Integration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the login screen content by default', async () => {
        render(
            <AuthProvider>
                <App />
            </AuthProvider>
        );

        // Initial load shows spinner
        // Then it should show the Auth Screen
        // Using findByText which has built-in waitFor
        const titleElement = await screen.findByText(/GoNow Planner/i, {}, { timeout: 3000 });
        expect(titleElement).toBeInTheDocument();

        // Wait for Loading Screen to disappear and Auth screen to appear
        // We look for 'Sign In' or 'Create Account' using regex
        const authButtons = await screen.findAllByText(/Sign In|Create Account/i, {}, { timeout: 3000 });
        expect(authButtons.length).toBeGreaterThan(0);
    });
});
