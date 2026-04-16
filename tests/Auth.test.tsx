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
        getAdditionalUserInfo: vi.fn(),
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

// Mock About Component
vi.mock('../components/About', () => ({
    default: () => <div>Mock About Content</div>
}));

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

    it('handles email sign up flow', async () => {
        const mockUser = { uid: 'new123', email: 'new@example.com' };
        createUserWithEmailAndPasswordMock.mockResolvedValueOnce({ user: mockUser });

        render(<Auth onLoginSuccess={onLoginSuccessMock} />);

        // Switch to Sign Up
        const signUpLink = screen.getByText(/Don't have an account\? Sign Up/i);
        fireEvent.click(signUpLink);

        // Expect heading
        expect(screen.getByRole('heading', { name: 'Create Account' })).toBeInTheDocument();
        expect(screen.getByPlaceholderText('John Doe')).toBeInTheDocument();

        // Fill Form
        fireEvent.change(screen.getByPlaceholderText('John Doe'), { target: { value: 'New User' } });
        fireEvent.change(screen.getByPlaceholderText('you@company.com'), { target: { value: 'new@example.com' } });
        fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'newpassword' } });

        // Submit
        const submitButton = screen.getByRole('button', { name: /create account/i });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(createUserWithEmailAndPasswordMock).toHaveBeenCalledWith(expect.anything(), 'new@example.com', 'newpassword');
            // updateProfile should be called
            // setDoc should be called to create user profile
            expect(onLoginSuccessMock).toHaveBeenCalledWith(mockUser);
        });
    });

    it('handles phone authentication flow', async () => {
        const mockUser = { uid: 'phone123', phoneNumber: '+15551234567', displayName: 'Phone User' };
        const confirmMock = vi.fn().mockResolvedValue({
            user: mockUser
        });

        signInWithPhoneNumberMock.mockResolvedValueOnce({
            confirm: confirmMock
        });

        // Mock getAdditionalUserInfo to return isNewUser: false
        const { getAdditionalUserInfo } = await import('firebase/auth');
        (getAdditionalUserInfo as any).mockReturnValue({ isNewUser: false });

        render(<Auth onLoginSuccess={onLoginSuccessMock} />);

        // Switch to Phone
        fireEvent.click(screen.getByText('Phone'));
        fireEvent.change(screen.getByPlaceholderText('+1 555 000 0000'), { target: { value: '+15551234567' } });
        fireEvent.click(screen.getByRole('button', { name: /send code/i }));

        await waitFor(() => expect(signInWithPhoneNumberMock).toHaveBeenCalled());

        const otpInput = await screen.findByPlaceholderText('000000');
        fireEvent.change(otpInput, { target: { value: '123456' } });
        fireEvent.click(screen.getByRole('button', { name: /verify/i }));

        await waitFor(() => {
            expect(confirmMock).toHaveBeenCalledWith('123456');
            expect(onLoginSuccessMock).toHaveBeenCalledWith(mockUser);
        });
    });

    it('opens and closes about modal', async () => {
        render(<Auth onLoginSuccess={onLoginSuccessMock} />);

        const aboutButton = screen.getByText(/About GoNow/i);
        fireEvent.click(aboutButton);

        await waitFor(() => {
            expect(screen.getByText('Mock About Content')).toBeInTheDocument();
        });

        // Close using aria-label
        const closeButton = screen.getByLabelText('Close');
        fireEvent.click(closeButton);

        await waitFor(() => {
            expect(screen.queryByText('Mock About Content')).not.toBeInTheDocument();
        });
    });
});
