import { describe, expect, it } from 'vitest';
import { resolveInitialTheme, toggleTheme } from './theme';

describe('theme helpers', () => {
  it('defaults to dark mode when storage is empty or invalid', () => {
    expect(resolveInitialTheme(null)).toBe('dark');
    expect(resolveInitialTheme(undefined)).toBe('dark');
    expect(resolveInitialTheme('invalid')).toBe('dark');
  });

  it('respects explicit saved light or dark preference', () => {
    expect(resolveInitialTheme('light')).toBe('light');
    expect(resolveInitialTheme('dark')).toBe('dark');
  });

  it('toggles between dark and light mode', () => {
    expect(toggleTheme('dark')).toBe('light');
    expect(toggleTheme('light')).toBe('dark');
  });
});
