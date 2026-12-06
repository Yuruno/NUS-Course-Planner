import { describe, expect, it } from 'vitest';
import { getProgrammeForCohort } from './templates';

describe('getProgrammeForCohort', () => {
  it('selects the latest matching revision on or before the cohort year', () => {
    const cs2022 = getProgrammeForCohort('cs-honours', '2022/2023');
    expect(cs2022.effectiveFrom).toBe('2021/2022');
    expect(cs2022.buckets.find((b) => b.id === 'cs-foundation')?.targetMcs).toBe(32);

    const cs2024 = getProgrammeForCohort('cs-honours', '2024/2025');
    expect(cs2024.effectiveFrom).toBe('2024/2025');
    expect(cs2024.buckets.find((b) => b.id === 'cs-foundation')?.targetMcs).toBe(36);

    const cs2026 = getProgrammeForCohort('cs-honours', '2026/2027');
    expect(cs2026.effectiveFrom).toBe('2024/2025');
  });

  it('falls back to the earliest revision if cohort is older than all revisions', () => {
    const cs2019 = getProgrammeForCohort('cs-honours', '2019/2020');
    expect(cs2019.effectiveFrom).toBe('2021/2022');
  });

  it('returns the base programme when no revisions are defined', () => {
    const dsa = getProgrammeForCohort('dsa-honours', '2023/2024');
    expect(dsa.id).toBe('dsa-honours');
    expect(dsa.buckets.length).toBeGreaterThan(0);
  });
});
