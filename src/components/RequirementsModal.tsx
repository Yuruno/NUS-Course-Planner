import { useState } from 'react';
import type { RequirementBucket } from '../domain/types';

interface RequirementsModalProps {
  buckets: RequirementBucket[];
  onSave: (buckets: RequirementBucket[]) => void;
  onReset: () => void;
  onClose: () => void;
}

interface DraftBucket {
  bucket: RequirementBucket;
  patternsText: string;
}

function parsePatterns(raw: string): string[] {
  return raw
    .split(',')
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);
}

export function RequirementsModal({
  buckets,
  onSave,
  onReset,
  onClose,
}: RequirementsModalProps) {
  const [draft, setDraft] = useState<DraftBucket[]>(() =>
    buckets.map((bucket) => ({
      bucket,
      patternsText: bucket.patterns.join(', '),
    })),
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Customize Course Requirements</h3>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {draft.map((item, idx) => {
          const b = item.bucket;
          return (
            <div key={b.id} className="req-editor-row">
              <div className="form-grid">
                <input
                  type="text"
                  className="text-input"
                  value={b.name}
                  placeholder="Bucket Name"
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = { ...item, bucket: { ...b, name: e.target.value } };
                    setDraft(next);
                  }}
                />
                <input
                  type="number"
                  min={0}
                  className="text-input"
                  value={b.targetMcs}
                  placeholder="Target MCs"
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    const targetMcs = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
                    const next = [...draft];
                    next[idx] = { ...item, bucket: { ...b, targetMcs } };
                    setDraft(next);
                  }}
                />
              </div>
              <div className="form-row">
                <input
                  type="text"
                  className="text-input"
                  style={{ flex: 1 }}
                  value={item.patternsText}
                  placeholder="Patterns (e.g. CS1101S, CS3%, *)"
                  onChange={(e) => {
                    const next = [...draft];
                    next[idx] = { ...item, patternsText: e.target.value };
                    setDraft(next);
                  }}
                />
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setDraft(draft.filter((_, i) => i !== idx))}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}

        <div className="form-row">
          <button
            type="button"
            className="btn"
            onClick={() =>
              setDraft([
                ...draft,
                {
                  bucket: {
                    id: `bucket-${Date.now()}`,
                    name: 'New Requirement',
                    targetMcs: 16,
                    patterns: [],
                  },
                  patternsText: '',
                },
              ])
            }
          >
            + Add Bucket
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onReset();
              onClose();
            }}
          >
            Reset to Template
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onSave(
                draft.map((item) => ({
                  ...item.bucket,
                  patterns: parsePatterns(item.patternsText),
                })),
              );
              onClose();
            }}
          >
            Save Requirements
          </button>
        </div>
      </div>
    </div>
  );
}
