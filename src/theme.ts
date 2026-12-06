export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'nus_planner_theme';

export function resolveInitialTheme(storageValue: string | null | undefined): Theme {
  return storageValue === 'light' ? 'light' : 'dark';
}

export function toggleTheme(current: Theme): Theme {
  return current === 'dark' ? 'light' : 'dark';
}
