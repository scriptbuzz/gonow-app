import { describe, it, expect } from 'vitest';
import { getInitials, formatName } from '../utils';

describe('utils', () => {
    describe('getInitials', () => {
        it('returns initials for two names', () => {
            expect(getInitials('John Doe')).toBe('JD');
        });

        it('returns first two chars for single name', () => {
            expect(getInitials('John')).toBe('JO');
        });

        it('returns empty string for empty input', () => {
            expect(getInitials('')).toBe('');
        });
    });

    describe('formatName', () => {
        it('formats full name correctly', () => {
            expect(formatName('John Doe')).toBe('John Doe');
        });

        it('formats name with multiple parts', () => {
            expect(formatName('John Von Neumann')).toBe('John Von Neumann');
        });

        it('returns original if only one part', () => {
            expect(formatName('John')).toBe('John');
        });
    });
});
