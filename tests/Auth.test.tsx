import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Auth from '../components/Auth';
import * as firebaseAuth from 'firebase/auth'; // Import namespace to mock

// Mock Firebase services
vi.mock('../services/firebase', () => ({
    auth: {},
    db: {},
}));

// Mock Audit service
vi.mock('../services/audit', () => ({
    logUserLogin: vi.fn(),
}));

// Mock Firestore
vi.mock('firebase/firestore', () => ({
    doc: vi.fn(),
    setDoc: vi.fn(),
}));

// Mock Firebase Auth functions
const signInWithEmailAndPasswordMock = vi.fn();
const createUserWithEmailAndPasswordMock = vi.fn();
const signInWithPhoneNumberMock = vi.fn();

vi.mock('firebase/auth', async () => {
    const actual = await vi.importActual('firebase/auth');
    return {
        ...actual,
        signInWithEmailAndPassword: (...args: any[]) => signInWithEmailAndPasswordMock(...args),
        createUserWithEmailAndPassword: (...args: any[]) => createUserWithEmailAndPasswordMock(...args),
        signInWithPhoneNumber: (...args: any[]) => signInWithPhoneNumberMock(...args),
        RecaptchaVerifier: vi.fn().mockImplementation(() => ({
            render: vi.fn(),
            clear: vi.fn(),
        })),
        updateProfile: vi.fn(),
    };
});

// Mock react-i18next
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => str,
        i18n: {
            language: 'en',
            changeLanguage: vi.fn(),
        },
    }),
}));

// Global Window Mock for ReCaptcha
window.recaptchaVerifier = {
    clear: vi.fn(),
};


describe('Auth Component', () => {
    const onLoginSuccessMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders email login form by default', () => {
        render(<Auth onLoginSuccess={onLoginSuccessMock} />);
        expect(screen.getByText('Sign In')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('you@company.com')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    });

    it('switches to phone authentication', () => {
        render(<Auth onLoginSuccess={onLoginSuccessMock} />);

        const phoneButton = screen.getByText('Phone');
        fireEvent.click(phoneButton);

        expect(screen.getByPlaceholderText('+1 555 000 0000')).toBeInTheDocument();
        expect(screen.queryByPlaceholderText('you@company.com')).not.toBeInTheDocument();
    });

    it('handles email login success', async () => {
        const mockUser = { uid: '123', email: 'test@example.com' };
        signInWithEmailAndPasswordMock.mockResolvedValueOnce({ user: mockUser });

        render(<Auth onLoginSuccess={onLoginSuccessMock} />);

        fireEvent.change(screen.getByPlaceholderText('you@company.com'), { target: { value: 'test@example.com' } });
        fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password123' } });

        const submitButton = screen.getByRole('button', { name: /sign in/i });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(signInWithEmailAndPasswordMock).toHaveBeenCalledWith(expect.anything(), 'test@example.com', 'password123');
            expect(onLoginSuccessMock).toHaveBeenCalledWith(mockUser);
        });
    });

    it('handles email login failure', async () => {
        signInWithEmailAndPasswordMock.mockRejectedValueOnce(new Error('Invalid password'));

        render(<Auth onLoginSuccess={onLoginSuccessMock} />);

        fireEvent.change(screen.getByPlaceholderText('you@company.com'), { target: { value: 'test@example.com' } });
        fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'wrongpass' } });

        const submitButton = screen.getByRole('button', { name: /sign in/i });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(screen.getByText('Invalid password')).toBeInTheDocument();
            expect(onLoginSuccessMock).not.toHaveBeenCalled();
        });
    });
});
