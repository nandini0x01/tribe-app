import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { api } from '../api';

interface ReportModalProps {
  target: { id: string; name: string } | null;
  onClose: () => void;
  onSubmitted: () => Promise<void>;
}

export const ReportModal: React.FC<ReportModalProps> = ({ target, onClose, onSubmitted }) => {
  const [reason, setReason] = useState('Suspicious payment / UPI advance request');
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.submitReport({
      targetUserId: target.id,
      targetName: target.name,
      reason,
      details,
      alsoBlock,
    });
    await onSubmitted();
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Report or Block User">
      <form className="modal-card" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flag size={18} color="var(--accent-crimson)" />
            <h3 style={{ margin: 0 }}>Report or Block {target.name}</h3>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
          <div className="field">
            <label>Reason</label>
            <select className="select" value={reason} onChange={(e) => setReason(e.target.value)}>
              <option value="Suspicious payment / UPI advance request">Suspicious payment / UPI advance request</option>
              <option value="Fake profile or impersonation">Fake profile or impersonation</option>
              <option value="Phishing or malicious link">Phishing or malicious link</option>
              <option value="Unwanted romantic/dating pressure or harassment">Unwanted romantic pressure or harassment</option>
              <option value="No-show or unsafe meetup behaviour">No-show or unsafe meetup behaviour</option>
            </select>
          </div>
          <div className="field">
            <label>Details (optional)</label>
            <textarea className="textarea" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Describe what happened..." />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
            <input type="checkbox" checked={alsoBlock} onChange={(e) => setAlsoBlock(e.target.checked)} />
            Immediately block {target.name} from seeing me or messaging me
          </label>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-sos" style={{ borderRadius: 'var(--radius-sm)' }}>
            Submit Safety Report
          </button>
        </div>
      </form>
    </div>
  );
};
