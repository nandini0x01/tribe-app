import React, { useState } from 'react';
import { AlertOctagon, PhoneCall, CheckCircle2, MapPin, X, ShieldAlert } from 'lucide-react';
import type { SOSIncident, TrustedContact } from '../types';

interface SosModalProps {
  isOpen: boolean;
  onClose: () => void;
  trustedContacts: TrustedContact[];
  activeIncidents: SOSIncident[];
  city: string;
  neighborhood: string;
  onTriggerSos: (note: string, locationLabel: string) => Promise<void>;
  onResolveSos: (id: string) => Promise<void>;
}

export const SosModal: React.FC<SosModalProps> = ({
  isOpen,
  onClose,
  trustedContacts,
  activeIncidents,
  city,
  neighborhood,
  onTriggerSos,
  onResolveSos,
}) => {
  const [note, setNote] = useState('Active meetup / solo travel safety alert');
  const [locationLabel, setLocationLabel] = useState(`${neighborhood ? `${neighborhood}, ` : ''}${city}`);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleTrigger = async () => {
    setSubmitting(true);
    try {
      await onTriggerSos(note, locationLabel);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Emergency SOS">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'var(--accent-crimson-soft)',
                color: 'var(--accent-crimson)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <AlertOctagon size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 19 }}>Emergency SOS Assistance</h2>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Always free · Instant trusted-contact alert & incident log
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose} aria-label="Close SOS dialog">
            <X size={16} />
          </button>
        </div>

        <div className="notice-box notice-warn" style={{ marginBottom: 14 }}>
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Honest Emergency Notice:</strong> Activating SOS records an incident timestamp, retrieves
            permitted location, notifies your trusted contacts, and queues TRIBE Safety Desk. It does{' '}
            <strong>not</strong> automatically dispatch police or ambulance services — dial{' '}
            <strong>112</strong> directly for public emergency dispatch in India.
          </div>
        </div>

        <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
          <div className="field">
            <label>Current Location (with permission)</label>
            <input
              className="input"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Incident Context Note</label>
            <input
              className="input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            background: 'var(--bg-muted)',
            borderRadius: 'var(--radius-sm)',
            padding: 12,
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          <strong>Contacts configured for SOS alerts ({trustedContacts.filter((c) => c.permissions.sosAlerts).length}):</strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {trustedContacts
              .filter((c) => c.permissions.sosAlerts)
              .map((c) => (
                <span key={c.id} className="pill">
                  {c.name} · {c.phone}
                </span>
              ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <button
            type="button"
            className="btn btn-sos"
            style={{ flex: 1, borderRadius: 'var(--radius-sm)', padding: '11px 16px' }}
            onClick={handleTrigger}
            disabled={submitting}
            data-testid="confirm-sos-btn"
          >
            <AlertOctagon size={17} />
            {submitting ? 'Sending SOS Alert...' : 'Activate SOS Alert Now'}
          </button>
          <a
            href="tel:112"
            className="btn btn-ink"
            style={{ textDecoration: 'none' }}
          >
            <PhoneCall size={16} />
            Call 112 (India Emergency)
          </a>
        </div>

        {activeIncidents.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Active Emergency Incidents</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {activeIncidents.map((inc) => (
                <div
                  key={inc.id}
                  style={{
                    border: '1px solid #fecaca',
                    background: '#fff5f5',
                    borderRadius: 12,
                    padding: 12,
                    fontSize: 12.5,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="pill pill-crimson">ACTIVE · {new Date(inc.timestamp).toLocaleTimeString()}</span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onResolveSos(inc.id)}
                    >
                      <CheckCircle2 size={14} /> Mark Safe / Resolve
                    </button>
                  </div>
                  <p style={{ margin: '8px 0 4px', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={13} /> <strong>{inc.locationLabel}</strong> ({inc.coords.lat}, {inc.coords.lng})
                  </p>
                  <p style={{ margin: '0 0 6px', color: 'var(--text-secondary)' }}>
                    {inc.safetyTeamStatus} · {inc.notifiedContacts.length} trusted contact(s) notified
                  </p>
                  {inc.notifiedContacts.map((nc) => (
                    <div key={nc.id} style={{ fontSize: 12, color: '#0b6b49' }}>
                      ✓ {nc.name}: {nc.deliveryStatus}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
