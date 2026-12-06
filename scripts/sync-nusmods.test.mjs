import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  buildSnapshotFiles,
  compactModuleRecord,
  getCurrentApiAcadYear,
  getDefaultSyncYears,
  syncAcademicYear,
} from './sync-nusmods.mjs';

describe('compactModuleRecord and buildSnapshotFiles', () => {
  it('strips heavy timetable arrays and shards modules by prefix', () => {
    const raw = [
      {
        moduleCode: 'CS2040S',
        title: 'Data Structures and Algorithms',
        moduleCredit: '4',
        workload: [3, 0, 1, 3, 3],
        semesterData: [
          {
            semester: 1,
            examDate: '2025-11-25T05:00:00.000Z',
            examDuration: 120,
            timetable: [{ classNo: '1', day: 'Monday' }],
          },
        ],
      },
      {
        moduleCode: 'MA1521',
        title: 'Calculus for Computing',
        moduleCredit: '4',
        semesterData: [{ semester: 1 }, { semester: 2 }],
      },
    ];

    const compacted = compactModuleRecord(raw[0]);
    expect(compacted.semesterData[0]).toEqual({
      semester: 1,
      examDate: '2025-11-25T05:00:00.000Z',
      examDuration: 120,
    });
    expect('timetable' in compacted.semesterData[0]).toBe(false);

    const { manifest, moduleList, prefixes } = buildSnapshotFiles(
      raw,
      '2025-2026',
      '2026-12-06',
    );
    expect(manifest).toEqual({
      acadYear: '2025-2026',
      fetchedDate: '2026-12-06',
      moduleCount: 2,
      prefixCount: 2,
    });
    expect(moduleList.map((m) => m.moduleCode)).toEqual(['CS2040S', 'MA1521']);
    expect(Object.keys(prefixes.CS)).toEqual(['CS2040S']);
    expect(Object.keys(prefixes.MA)).toEqual(['MA1521']);
  });
});

describe('syncAcademicYear', () => {
  it('writes snapshot once per day and skips duplicate same-day syncs', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'nusmods-sync-'));
    try {
      const fetchImpl = vi.fn(async () =>
        new Response(
          JSON.stringify([
            {
              moduleCode: 'CS1101S',
              title: 'Programming Methodology',
              moduleCredit: '4',
              semesterData: [{ semester: 1 }],
            },
          ]),
          { status: 200 },
        ),
      );

      const first = await syncAcademicYear('2025-2026', {
        outRoot: tempDir,
        today: '2026-12-06',
        fetchImpl,
      });
      expect(first.skipped).toBe(false);
      expect(fetchImpl).toHaveBeenCalledTimes(1);

      const second = await syncAcademicYear('2025-2026', {
        outRoot: tempDir,
        today: '2026-12-06',
        fetchImpl,
      });
      expect(second.skipped).toBe(true);
      expect(fetchImpl).toHaveBeenCalledTimes(1);

      const manifest = JSON.parse(
        readFileSync(join(tempDir, '2025-2026', 'manifest.json'), 'utf8'),
      );
      expect(manifest.fetchedDate).toBe('2026-12-06');
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});

describe('getCurrentApiAcadYear and getDefaultSyncYears', () => {
  it('derives the current NUSMods API academic year dynamically', () => {
    expect(getCurrentApiAcadYear(new Date('2026-05-15T00:00:00Z'))).toBe('2025-2026');
    expect(getCurrentApiAcadYear(new Date('2026-08-15T00:00:00Z'))).toBe('2026-2027');
    expect(getDefaultSyncYears(new Date('2026-08-15T00:00:00Z'))).toEqual(['2026-2027']);
  });
});
