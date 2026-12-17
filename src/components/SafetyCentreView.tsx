import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertOctagon,
  Users,
  Navigation,
  ClipboardCheck,
  Clock,
  Lock,
  Activity,
  PhoneCall,
  Trash2,
  CheckCircle2,
  EyeOff,
} from 'lucide-react';
import type {
  AuditLog,
  FirstMeetingSafety,
  LocationSession,
  SafetyCheckIn,
  SafetyReport,
  SOSIncident,
  TrustedContact,
  UserProfile,
} from '../types';
import { api } from '../api';

interface SafetyCentreViewProps {
  me: UserProfile;
  users: UserProfile[];
  trustedContacts: TrustedContact[];
  sosIncidents: SOSIncident[];
  locationSessions: LocationSession[];
  safetyCheckIns: SafetyCheckIn[];
  firstMeetingSafety: FirstMeetingSafety;
  reports: SafetyReport[];
  auditLogs: AuditLog[];
  onOpenSos: () => void;
  onRefresh: () => Promise<void>;
}

export const SafetyCentreView: React.FC<SafetyCentreViewProps> = ({
  me,
  users,
  trustedContacts,
  sosIncidents,
  locationSessions,
  safetyCheckIns,
  firstMeetingSafety,
  reports,
  auditLogs,
  onOpenSos,
  onRefresh,
}) => {
  // Trusted contact form
  const [tcName, setTcName] = useState('');
  const [tcRelation, setTcRelation] = useState('Sibling');
  const [tcPhone, setTcPhone] = useState('');

  // Location session form
  const [locPartnerId, setLocPartnerId] = useState(users.find((u) => u.id !== me.id)?.id || 'usr_ananya');
  const [locLabel, setLocLabel] = useState('First-Time Cafe Meetup (DB City / Arera)');
  const [locDuration, setLocDuration] = useState(60);
  const [locShareContact, setLocShareContact] = useState(true);

  // Check-in timer form
  const [chkTitle, setChkTitle] = useState('');
  const [chkTime, setChkTime] = useState('Today · 7:00 PM');
  const [chkGrace, setChkGrace] = useState(15);

  const otherUsers = users.filter((u) => u.id !== me.id);

  const verificationItems = [
    { key: 'email', label: 'Email verified', done: me.verificationDetails.email },
    { key: 'mobileOtp', label: 'Mobile OTP verified', done: me.verificationDetails.mobileOtp },
    { key: 'selfieLiveness', label: 'Selfie & liveness verified', done: me.verificationDetails.selfieLiveness },
    { key: 'hostVerified', label: 'Activity host checks', done: me.verificationDetails.hostVerified },
    { key: 'govtIdToken', label: 'Optional Govt ID (tokenized, never stored raw or displayed)', done: me.verificationDetails.govtIdToken },
  ];

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Safety &amp; Cybersecurity Centre</h2>
          <p>
            Free for every member forever — SOS, blocking, trusted contacts, consent-based location sharing, and account security are never premium-only.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sos" onClick={onOpenSos}>
            <AlertOctagon size={16} /> Emergency SOS
          </button>
          <a href="tel:112" className="btn btn-ink" style={{ textDecoration: 'none' }}>
            <PhoneCall size={15} /> Call 112 (India)
          </a>
        </div>
      </div>

      <div className="safety-grid">
        {/* Module 7: Identity Verification */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <ShieldCheck size={19} color="var(--accent-emerald)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>7. Identity Verification</h3>
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 0 }}>
            Badges reflect completed checks only. Verification never guarantees behaviour; govt ID documents are never publicly visible or retained unnecessarily.
          </p>
          <div style={{ display: 'grid', gap: 8 }}>
            {verificationItems.map((item) => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--bg-muted)',
                  fontSize: 13,
                }}
              >
                <span>{item.label}</span>
                {item.done ? (
                  <span className="pill pill-emerald">
                    <CheckCircle2 size={12} /> Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.completeVerification(item.key);
                      await onRefresh();
                    }}
                  >
                    Complete Check
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Module 8 & 9: Emergency SOS & Trusted Contacts */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Users size={19} color="var(--accent-crimson)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>8 &amp; 9. SOS &amp; Trusted Contacts</h3>
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 0 }}>
            Choose exactly which alerts trusted contacts receive. Contacts do not get permanent access to live location.
          </p>

          <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
            {trustedContacts.map((tc) => (
              <div
                key={tc.id}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: '9px 11px',
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong>
                    {tc.name} · <span style={{ color: 'var(--text-muted)' }}>{tc.relation}</span> ({tc.phone})
                  </strong>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.deleteTrustedContact(tc.id);
                      await onRefresh();
                    }}
                    aria-label={`Remove ${tc.name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['sosAlerts', 'SOS'],
                      ['tripItinerary', 'Itinerary'],
                      ['scheduledCheckIns', 'Check-Ins'],
                      ['missedCheckIns', 'Missed Alert'],
                      ['tripCompletion', 'Completion'],
                    ] as const
                  ).map(([permKey, label]) => (
                    <label key={permKey} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={tc.permissions[permKey]}
                        onChange={async (e) => {
                          await api.updateTrustedContact(tc.id, { [permKey]: e.target.checked });
                          await onRefresh();
                        }}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!tcName || !tcPhone) return;
              await api.addTrustedContact({ name: tcName, relation: tcRelation, phone: tcPhone });
              setTcName('');
              setTcPhone('');
              await onRefresh();
            }}
          >
            <input className="input" style={{ flex: 1, minWidth: 120 }} placeholder="Contact name" value={tcName} onChange={(e) => setTcName(e.target.value)} />
            <input className="input" style={{ width: 105 }} placeholder="Relation" value={tcRelation} onChange={(e) => setTcRelation(e.target.value)} />
            <input className="input" style={{ width: 135 }} placeholder="+91 phone" value={tcPhone} onChange={(e) => setTcPhone(e.target.value)} />
            <button type="submit" className="btn btn-ink btn-sm">Add Contact</button>
          </form>

          {sosIncidents.length > 0 && (
            <div style={{ marginTop: 10, fontSize: 12.5 }}>
              <strong>Recent SOS Log:</strong> {sosIncidents[0].status.toUpperCase()} · {sosIncidents[0].locationLabel}
            </div>
          )}
        </section>

        {/* Module 10: Consent-Based Live Location Sharing */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Navigation size={19} color="var(--accent-cobalt)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>10. Consent-Based Live Location Sharing</h3>
          </div>
          <div className="notice-box notice-info" style={{ marginBottom: 12 }}>
            <EyeOff size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Zero Secret Tracking:</strong> Sharing is always explicit, mutually visible, time-limited, and revocable with one tap.
            </span>
          </div>

          <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
            {locationSessions.map((sess) => (
              <div
                key={sess.id}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 10,
                  padding: 10,
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong>{sess.activityLabel} (with {sess.partnerName})</strong>
                  <span className={`pill ${sess.status === 'active' ? 'pill-emerald' : 'pill-amber'}`}>
                    {sess.status.toUpperCase()} · {sess.durationMinutes}m
                  </span>
                </div>
                <div style={{ margin: '6px 0', color: 'var(--text-secondary)' }}>
                  You sharing: <strong>{sess.userSharing ? 'ON' : 'OFF'}</strong> · Partner sharing:{' '}
                  <strong>{sess.partnerSharing ? 'ON' : 'OFF'}</strong> · Trusted Contact copy:{' '}
                  <strong>{sess.shareWithTrustedContact ? 'ON' : 'OFF'}</strong>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.toggleLocationSession(sess.id, 'toggle');
                      await onRefresh();
                    }}
                  >
                    {sess.userSharing ? 'Pause My Share' : 'Enable My Share'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.toggleLocationSession(sess.id, 'share_with_contact');
                      await onRefresh();
                    }}
                  >
                    Toggle Trusted Contact
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: 'var(--accent-crimson)' }}
                    onClick={async () => {
                      await api.toggleLocationSession(sess.id, 'revoke');
                      await onRefresh();
                    }}
                  >
                    Revoke Session
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            style={{ display: 'grid', gap: 8, background: 'var(--bg-muted)', padding: 10, borderRadius: 10 }}
            onSubmit={async (e) => {
              e.preventDefault();
              await api.startLocationSession({
                partnerId: locPartnerId,
                activityLabel: locLabel,
                durationMinutes: locDuration,
                shareWithTrustedContact: locShareContact,
              });
              await onRefresh();
            }}
          >
            <strong style={{ fontSize: 12.5 }}>Start Temporary Meetup Location Session</strong>
            <div className="grid-2">
              <select className="select" value={locPartnerId} onChange={(e) => setLocPartnerId(e.target.value)}>
                {otherUsers.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
              <select className="select" value={locDuration} onChange={(e) => setLocDuration(Number(e.target.value))}>
                <option value={15}>15 minutes (Auto-expires)</option>
                <option value={60}>1 hour (Auto-expires)</option>
                <option value={120}>2 hours (Auto-expires)</option>
              </select>
            </div>
            <input className="input" value={locLabel} onChange={(e) => setLocLabel(e.target.value)} />
            <label style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={locShareContact} onChange={(e) => setLocShareContact(e.target.checked)} />
              Also share temporary meetup location with trusted contacts
            </label>
            <button type="submit" className="btn btn-cobalt btn-sm" data-testid="start-location-btn">
              Start Visible Location Session
            </button>
          </form>
        </section>

        {/* Module 11 & 12: First-Meeting Checklist & Safety Check-In Timer */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <ClipboardCheck size={19} color="var(--accent-emerald)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>11 &amp; 12. First-Meeting &amp; Check-In Timer</h3>
          </div>

          <div style={{ background: 'var(--bg-muted)', padding: 10, borderRadius: 10, marginBottom: 12, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <strong>{firstMeetingSafety.activityTitle}</strong>
              <span className="pill pill-emerald">Code: {firstMeetingSafety.meetupCode}</span>
            </div>
            <div style={{ display: 'grid', gap: 5 }}>
              <label style={{ display: 'flex', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={firstMeetingSafety.before.publicVenueConfirmed}
                  onChange={async (e) => {
                    await api.updateFirstMeeting({ before: { publicVenueConfirmed: e.target.checked } });
                    await onRefresh();
                  }}
                />
                Before: Confirmed public venue &amp; reviewed host verification
              </label>
              <label style={{ display: 'flex', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={firstMeetingSafety.during.arrivalCheckedIn}
                  onChange={async (e) => {
                    await api.updateFirstMeeting({ during: { arrivalCheckedIn: e.target.checked } });
                    await onRefresh();
                  }}
                />
                During: Arrival check-in &amp; mutual code verified
              </label>
              <label style={{ display: 'flex', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={firstMeetingSafety.after.safeCompletionConfirmed}
                  onChange={async (e) => {
                    await api.updateFirstMeeting({ after: { safeCompletionConfirmed: e.target.checked } });
                    await onRefresh();
                  }}
                />
                After: Confirmed safe completion &amp; ended location sharing
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Clock size={15} color="var(--accent-amber)" />
            <strong style={{ fontSize: 13.5 }}>Solo Travel Safety Check-In Timers</strong>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 0 }}>
            A missed check-in triggers a reminder + grace period before notifying trusted contacts — it does not automatically mean danger.
          </p>

          <div style={{ display: 'grid', gap: 8, marginBottom: 10 }}>
            {safetyCheckIns.map((chk) => (
              <div key={chk.id} style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 10, fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong>{chk.tripTitle}</strong>
                  <span className={`pill ${chk.status === 'completed_safe' ? 'pill-emerald' : chk.status === 'missed_alert_sent' ? 'pill-amber' : 'pill-cobalt'}`}>
                    {chk.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </div>
                <div style={{ color: 'var(--text-secondary)', margin: '4px 0 8px' }}>
                  Scheduled: {chk.scheduledFor} · Grace period: {chk.graceMinutes}m
                  {chk.escalatedToContacts && ' · Trusted contacts notified (non-panic)'}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    onClick={async () => {
                      await api.actionCheckIn(chk.id, 'confirm_safe');
                      await onRefresh();
                    }}
                  >
                    I&apos;m Safe (Check In)
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.actionCheckIn(chk.id, 'simulate_reminder');
                      await onRefresh();
                    }}
                  >
                    Test Grace Period
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={async () => {
                      await api.actionCheckIn(chk.id, 'simulate_missed');
                      await onRefresh();
                    }}
                  >
                    Test Missed Check-In Alert
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!chkTitle) return;
              await api.createCheckIn({ tripTitle: chkTitle, scheduledFor: chkTime, graceMinutes: chkGrace });
              setChkTitle('');
              await onRefresh();
            }}
          >
            <input className="input" style={{ flex: 1 }} placeholder="Route (e.g. Delhi to Manali)" value={chkTitle} onChange={(e) => setChkTitle(e.target.value)} />
            <input className="input" style={{ width: 120 }} value={chkTime} onChange={(e) => setChkTime(e.target.value)} />
            <input className="input" style={{ width: 75 }} type="number" min={5} value={chkGrace} onChange={(e) => setChkGrace(Number(e.target.value))} title="Grace minutes" />
            <button type="submit" className="btn btn-ink btn-sm">Schedule</button>
          </form>
        </section>

        {/* Module 13: Women-Safety Controls */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Lock size={19} color="var(--accent-plum)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>13. Women-Safety &amp; Messaging Controls</h3>
          </div>
          <div style={{ display: 'grid', gap: 10, fontSize: 13.5 }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, background: 'var(--bg-muted)', borderRadius: 10 }}>
              <span>Women-only activity &amp; companion discovery</span>
              <input
                type="checkbox"
                checked={Boolean(me.womenSafetyMode?.womenOnlyDiscovery)}
                onChange={async (e) => {
                  await api.updateProfile({
                    womenSafetyMode: { ...me.womenSafetyMode, womenOnlyDiscovery: e.target.checked },
                  });
                  await onRefresh();
                }}
              />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, background: 'var(--bg-muted)', borderRadius: 10 }}>
              <span>Filter Explore to female-hosted meetups</span>
              <input
                type="checkbox"
                checked={Boolean(me.womenSafetyMode?.femaleHostedOnly)}
                onChange={async (e) => {
                  await api.updateProfile({
                    womenSafetyMode: { ...me.womenSafetyMode, femaleHostedOnly: e.target.checked },
                  });
                  await onRefresh();
                }}
              />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, background: 'var(--bg-muted)', borderRadius: 10 }}>
              <span>Restrict direct messaging to mutual connections only</span>
              <input
                type="checkbox"
                checked={Boolean(me.womenSafetyMode?.restrictedDirectMessaging)}
                onChange={async (e) => {
                  await api.updateProfile({
                    womenSafetyMode: { ...me.womenSafetyMode, restrictedDirectMessaging: e.target.checked },
                  });
                  await onRefresh();
                }}
              />
            </label>
          </div>
        </section>

        {/* Module 14: Cybersecurity, Anti-Scam & Audit Logs */}
        <section className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Activity size={19} color="var(--bg-ink)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>14. Cybersecurity, Anti-Scam &amp; Audit Log</h3>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 10, background: 'var(--bg-muted)', borderRadius: 10, marginBottom: 12, fontSize: 13 }}>
            <span>
              <strong>Multi-Factor Authentication (MFA)</strong> · OWASP session &amp; rate-limit protection active
            </span>
            <input
              type="checkbox"
              checked={me.mfaEnabled}
              onChange={async (e) => {
                await api.updateProfile({ mfaEnabled: e.target.checked });
                await onRefresh();
              }}
            />
          </div>

          {(me.blockedUserIds?.length || 0) > 0 && (
            <div style={{ marginBottom: 10, fontSize: 12.5 }}>
              <strong>Blocked Users ({me.blockedUserIds?.length}):</strong>{' '}
              {me.blockedUserIds?.map((uid) => (
                <button
                  key={uid}
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginLeft: 6 }}
                  onClick={async () => {
                    await api.unblockUser(uid);
                    await onRefresh();
                  }}
                >
                  Unblock {uid}
                </button>
              ))}
            </div>
          )}

          <div style={{ fontSize: 12.5, marginBottom: 10 }}>
            <strong>Abuse &amp; Scam Reports ({reports.length}):</strong>
            <div style={{ display: 'grid', gap: 5, marginTop: 6, maxHeight: 110, overflowY: 'auto' }}>
              {reports.map((r) => (
                <div key={r.id} style={{ padding: '6px 9px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <strong>{r.targetName}</strong> — {r.reason} <span className="pill">{r.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ fontSize: 12 }}>
            <strong>Security Audit Trail (Latest):</strong>
            <div style={{ display: 'grid', gap: 4, marginTop: 6, maxHeight: 130, overflowY: 'auto' }}>
              {auditLogs.slice(0, 8).map((log) => (
                <div key={log.id} style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 4 }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{log.action}</span> · {log.details}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
