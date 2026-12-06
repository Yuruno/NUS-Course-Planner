import { describe, expect, it } from 'vitest';
import {
  compareAcadYears,
  formatAcadYear,
  getAvailableAcadYears,
  getCatalogKey,
  getCurrentAcadYear,
  getStudyYearAcadYear,
  normalizeAcadYear,
  parseAcadYearStart,
  resolveSemesterAcadYear,
  toApiAcadYear,
} from './acadYear';

describe('acadYear helpers', () => {
  it('parses, formats, and normalizes academic years', () => {
    expect(parseAcadYearStart('2025/2026')).toBe(2025);
    expect(parseAcadYearStart('2024-2025')).toBe(2024);
    expect(parseAcadYearStart('2024/2026')).toBeNull();
    expect(parseAcadYearStart('invalid')).toBeNull();

    expect(formatAcadYear(2025)).toBe('2025/2026');
    expect(formatAcadYear(2025, '-')).toBe('2025-2026');
    expect(toApiAcadYear('2025/2026')).toBe('2025-2026');
    expect(normalizeAcadYear('2025-2026')).toBe('2025/2026');
    expect(compareAcadYears('2023/2024', '2025/2026')).toBeLessThan(0);
    expect(getCatalogKey('2024/2025', ' cs1101s ')).toBe('2024-2025:CS1101S');
  });

  it('computes current AY based on SGT June rollover', () => {
    expect(getCurrentAcadYear(new Date('2026-05-31T15:59:59Z'))).toBe('2025/2026');
    expect(getCurrentAcadYear(new Date('2026-05-31T16:00:00Z'))).toBe('2026/2027');
    expect(getCurrentAcadYear(new Date('2026-01-15T00:00:00Z'))).toBe('2025/2026');
    expect(getCurrentAcadYear(new Date('2026-08-10T00:00:00Z'))).toBe('2026/2027');
  });

  it('builds a rolling window of available academic years', () => {
    const years = getAvailableAcadYears(new Date('2026-08-10T00:00:00Z'), 3);
    expect(years).toEqual(['2026/2027', '2025/2026', '2024/2025', '2023/2024']);
  });

  it('computes unclamped display AY and clamped catalog AY per study year', () => {
    expect(getStudyYearAcadYear('2023/2024', 1)).toBe('2023/2024');
    expect(getStudyYearAcadYear('2023/2024', 4)).toBe('2026/2027');

    expect(resolveSemesterAcadYear('2023/2024', 1, '2025/2026')).toBe('2023/2024');
    expect(resolveSemesterAcadYear('2023/2024', 2, '2025/2026')).toBe('2024/2025');
    expect(resolveSemesterAcadYear('2023/2024', 3, '2025/2026')).toBe('2025/2026');
    expect(resolveSemesterAcadYear('2023/2024', 4, '2025/2026')).toBe('2025/2026');
  });
});
