import { useState } from 'react';

interface ExemptionsModalProps {
  exemptions: string[];
  onSave: (exemptions: string[]) => void;
  onClose: () => void;
}

export function ExemptionsModal({ exemptions, onSave, onClose }: ExemptionsModalProps) {
  const [items, setItems] = useState<string[]>(exemptions);
  const [input, setInput] = useState('');

  const parseCodes = (raw: string): string[] =>
    raw
      .split(/[,\s]+/)
      .map((c) => c.trim().toUpperCase())
      .filter(Boolean);

  const mergeCodes = (current: string[], raw: string): string[] => {
    const incoming = parseCodes(raw);
    if (incoming.length === 0) return current;
    const merged = [...current];
    for (const code of incoming) {
      if (!merged.includes(code)) merged.push(code);
    }
    return merged;
  };

  const addCode = () => {
    const next = mergeCodes(items, input);
    if (next !== items) setItems(next);
    setInput('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Exemptions &amp; Prior Credits</h3>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="form-row">
          <input
            type="text"
            className="text-input"
            placeholder="Module code (e.g. MA1301, CS1010)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCode();
              }
            }}
          />
          <button type="button" className="btn btn-primary" onClick={addCode}>
            Add Exemption
          </button>
        </div>
        <div className="exempt-chip-list">
          {items.length === 0 ? (
            <span className="cache-note">No exempted modules yet.</span>
          ) : (
            items.map((code) => (
              <span key={code} className="exempt-chip">
                {code}
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-label={`Remove ${code}`}
                  onClick={() => setItems(items.filter((c) => c !== code))}
                >
                  ×
                </button>
              </span>
            ))
          )}
        </div>
        <div className="form-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onSave(mergeCodes(items, input));
              onClose();
            }}
          >
            Save Exemptions
          </button>
        </div>
      </div>
    </div>
  );
}
