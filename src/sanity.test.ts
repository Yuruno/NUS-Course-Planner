import { describe, expect, it } from 'vitest';

describe('test runner sanity', () => {
  it('runs vitest assertions', () => {
    expect(4 + 4).toBe(8);
  });
});
