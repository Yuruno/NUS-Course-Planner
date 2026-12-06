import { useState } from 'react';
import type { ModuleInfo, PrereqTree } from '../domain/types';

function parseCustomPrereq(raw: string): PrereqTree | undefined {
  const parts = raw
    .split(/(?:,|\bAND\b)/i)
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);
  if (parts.length === 0) return undefined;
  if (parts.length === 1) return parts[0];
  return { and: parts };
}

interface CustomModuleModalProps {
  semesterId: string;
  onAdd: (mod: ModuleInfo, semesterId: string) => void;
  onClose: () => void;
}

export function CustomModuleModal({ semesterId, onAdd, onClose }: CustomModuleModalProps) {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [mcs, setMcs] = useState('4');
  const [prereq, setPrereq] = useState('');
  const [preclusion, setPreclusion] = useState('');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>Add Custom Module ({semesterId})</h3>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="form-grid">
          <input
            type="text"
            className="text-input"
            placeholder="Code (e.g. EX3001)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <input
            type="number"
            min={0}
            className="text-input"
            placeholder="MCs"
            value={mcs}
            onChange={(e) => setMcs(e.target.value)}
          />
        </div>
        <input
          type="text"
          className="text-input"
          placeholder="Module Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="text"
          className="text-input"
          placeholder="Prerequisite code (optional, e.g. CS2040S)"
          value={prereq}
          onChange={(e) => setPrereq(e.target.value)}
        />
        <input
          type="text"
          className="text-input"
          placeholder="Precluded codes (optional, e.g. CS2040/CS2040C)"
          value={preclusion}
          onChange={(e) => setPreclusion(e.target.value)}
        />
        <div className="form-row">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              const upper = code.trim().toUpperCase();
              if (!upper) return;
              const parsedMcs = Number.parseFloat(mcs);
              const safeMcs =
                Number.isFinite(parsedMcs) && parsedMcs >= 0 ? String(parsedMcs) : '4';
              onAdd(
                {
                  moduleCode: upper,
                  title: title.trim() || upper,
                  moduleCredit: safeMcs,
                  prereqTree: parseCustomPrereq(prereq),
                  preclusion: preclusion.trim() || undefined,
                  semesterData: [],
                  isCustom: true,
                },
                semesterId,
              );
              onClose();
            }}
          >
            Add Custom Module
          </button>
        </div>
      </div>
    </div>
  );
}
