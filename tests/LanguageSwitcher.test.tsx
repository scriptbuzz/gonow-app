import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import LanguageSwitcher from '../components/LanguageSwitcher';

// Mock react-i18next
const changeLanguageMock = vi.fn();

// We can make the return value dynamic if needed, but for now simple mock is enough
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (str: string) => str,
        i18n: {
            language: 'en',
            changeLanguage: changeLanguageMock,
        },
    }),
}));

describe('LanguageSwitcher', () => {
    beforeEach(() => {
        changeLanguageMock.mockClear();
    });

    it('renders correctly', () => {
        render(<LanguageSwitcher />);
        expect(screen.getByText('العربية')).toBeInTheDocument();
    });

    it('toggles language on click', () => {
        render(<LanguageSwitcher />);
        const button = screen.getByRole('button');
        fireEvent.click(button);
        expect(changeLanguageMock).toHaveBeenCalledWith('ar');
    });
});
