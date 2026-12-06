import { useState } from 'react';
import type { RequirementBucket } from '../domain/types';

interface RequirementsModalProps {
  buckets: RequirementBucket[];
  onSave: (buckets: RequirementBucket[]) => void;
  onReset: () => void;
  onClose: () => void;
}

export function RequirementsModal({
  buckets,
  onSave,
  onReset,
  onClose,
}: RequirementsModalProps) {
  const [draft, setDraft] = useState<RequirementBucket[]>(buckets);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Customize Course Requirements</h3>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>

        {draft.map((b, idx) => (
          <div key={b.id} className="req-editor-row">
            <div className="form-grid">
              <input
                type="text"
                className="text-input"
                value={b.name}
                placeholder="Bucket Name"
                onChange={(e) => {
                  const next = [...draft];
                  next[idx] = { ...b, name: e.target.value };
                  setDraft(next);
                }}
              />
              <input
                type="number"
                className="text-input"
                value={b.targetMcs}
                placeholder="Target MCs"
                onChange={(e) => {
                  const next = [...draft];
                  next[idx] = { ...b, targetMcs: Number(e.target.value) || 0 };
                  setDraft(next);
                }}
              />
            </div>
            <div className="form-row">
              <input
                type="text"
                className="text-input"
                style={{ flex: 1 }}
                value={b.patterns.join(', ')}
                placeholder="Patterns (e.g. CS1101S, CS3%, *)"
                onChange={(e) => {
                  const next = [...draft];
                  next[idx] = {
                    ...b,
                    patterns: e.target.value
                      .split(',')
                      .map((p) => p.trim().toUpperCase())
                      .filter(Boolean),
                  };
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
        ))}

        <div className="form-row">
          <button
            type="button"
            className="btn"
            onClick={() =>
              setDraft([
                ...draft,
                {
                  id: `bucket-${Date.now()}`,
                  name: 'New Requirement',
                  targetMcs: 16,
                  patterns: [],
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
              onSave(draft);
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
