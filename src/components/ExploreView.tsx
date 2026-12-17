import React, { useState } from 'react';
import {
  MapPin,
  Clock,
  Users,
  IndianRupee,
  ShieldCheck,
  CheckCircle2,
  UserPlus,
  MessageSquare,
} from 'lucide-react';
import type { Activity, UserProfile } from '../types';

interface ExploreViewProps {
  me: UserProfile;
  users: UserProfile[];
  activities: Activity[];
  onRequestJoin: (activityId: string) => Promise<void>;
  onApproveJoin: (activityId: string, userId: string, decision?: 'approve' | 'reject') => Promise<void>;
  onOpenGroup: (groupId: string) => void;
  onGoToCreate: () => void;
}

const CATEGORIES = [
  'All',
  'Sports',
  'Adventure',
  'Nightlife',
  'Entertainment',
  'Food',
  'Exploration',
  'Travel',
  'Social',
];

export const ExploreView: React.FC<ExploreViewProps> = ({
  me,
  users,
  activities,
  onRequestJoin,
  onApproveJoin,
  onOpenGroup,
  onGoToCreate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [womenOnlyFilter, setWomenOnlyFilter] = useState(Boolean(me.womenSafetyMode?.womenOnlyDiscovery));
  const [femaleHostedFilter, setFemaleHostedFilter] = useState(Boolean(me.womenSafetyMode?.femaleHostedOnly));

  const getUser = (id: string) => users.find((u) => u.id === id);

  const filtered = activities.filter((act) => {
    if (selectedCategory !== 'All' && act.category !== selectedCategory) return false;
    if (womenOnlyFilter && !act.womenOnly) return false;
    const host = getUser(act.hostId);
    if (femaleHostedFilter && host?.gender !== 'Woman') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        act.title.toLowerCase().includes(q) ||
        act.subcategory.toLowerCase().includes(q) ||
        act.venue.toLowerCase().includes(q) ||
        act.city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Explore City Activities &amp; Meetups</h2>
          <p>
            Join badminton courts, sunrise treks, cafes, board games, or concerts around {me.city}.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onGoToCreate}>
          + Host an Activity
        </button>
      </div>

      {/* Filters Bar */}
      <div className="card" style={{ marginBottom: 18, padding: 14 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
          <input
            className="input"
            style={{ flex: '1 1 260px' }}
            placeholder="Search badminton, cafe, Bhopal, trekking..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="explore-search-input"
          />
          <label className="pill" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={womenOnlyFilter}
              onChange={(e) => setWomenOnlyFilter(e.target.checked)}
            />
            Women-Only Groups
          </label>
          <label className="pill" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={femaleHostedFilter}
              onChange={(e) => setFemaleHostedFilter(e.target.checked)}
            />
            Female-Hosted Meetups
          </label>
        </div>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-2">
        {filtered.map((act) => {
          const host = getUser(act.hostId);
          const spotsLeft = Math.max(0, act.maxParticipants - act.participantIds.length);
          const isMember = act.participantIds.includes(me.id);
          const isPending = act.pendingRequestIds.includes(me.id);
          const isHost = act.hostId === me.id;

          return (
            <article key={act.id} className="card card-hover" data-testid={`activity-card-${act.id}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="pill pill-coral">{act.category} · {act.subcategory}</span>
                  {act.womenOnly && <span className="pill pill-plum">Women-Only</span>}
                  {act.isPublicVenue && <span className="pill pill-emerald">Public Venue</span>}
                </div>
                <span className={`pill ${spotsLeft > 0 ? 'pill-cobalt' : 'pill-amber'}`}>
                  {spotsLeft > 0 ? `${spotsLeft} spots left` : 'Group Full'}
                </span>
              </div>

              <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>{act.title}</h3>

              <div style={{ display: 'grid', gap: 6, fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} /> {act.venue} ({act.city})
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={15} /> {act.dateTime}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <IndianRupee size={15} /> ₹{act.budgetPerPerson} / person
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Users size={15} /> {act.participantIds.length}/{act.maxParticipants} joined
                  </span>
                </div>
              </div>

              <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)' }}>
                <strong>Preferences:</strong> {act.preferences}
              </p>

              {/* Host & Verification */}
              {host && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    background: 'var(--bg-muted)',
                    padding: '9px 12px',
                    borderRadius: 12,
                    marginBottom: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <img
                      src={host.avatar}
                      alt={host.name}
                      style={{ width: 32, height: 32, borderRadius: '50%', background: '#fff' }}
                    />
                    <div style={{ fontSize: 12.5 }}>
                      <div style={{ fontWeight: 700 }}>Hosted by {host.name}</div>
                      <div style={{ color: 'var(--text-muted)' }}>
                        {host.verifications.slice(0, 3).join(' · ')}
                      </div>
                    </div>
                  </div>
                  <ShieldCheck size={16} color="var(--accent-emerald)" />
                </div>
              )}

              {/* Host Pending Requests Management */}
              {isHost && act.pendingRequestIds.length > 0 && (
                <div
                  style={{
                    border: '1px solid var(--border-strong)',
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 12,
                    fontSize: 12.5,
                  }}
                >
                  <strong>Pending Join Requests ({act.pendingRequestIds.length}):</strong>
                  {act.pendingRequestIds.map((uid) => {
                    const reqUser = getUser(uid);
                    return (
                      <div
                        key={uid}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 6,
                        }}
                      >
                        <span>{reqUser?.name || uid}</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-emerald btn-sm"
                            onClick={() => onApproveJoin(act.id, uid, 'approve')}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => onApproveJoin(act.id, uid, 'reject')}
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {isMember ? (
                  <button
                    type="button"
                    className="btn btn-emerald"
                    style={{ flex: 1 }}
                    onClick={() => onOpenGroup(act.groupId)}
                  >
                    <MessageSquare size={15} /> Open Group Chat &amp; Plan
                  </button>
                ) : isPending ? (
                  <>
                    <span className="pill pill-amber" style={{ flex: 1, justifyContent: 'center', padding: '9px 12px' }}>
                      <CheckCircle2 size={14} /> Join Request Sent (Awaiting Host)
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onApproveJoin(act.id, me.id, 'approve')}
                      title="Demo helper: simulate host approval so you can test the private group"
                    >
                      Simulate Host Approval
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={spotsLeft === 0 || (act.womenOnly && me.gender !== 'Woman')}
                    onClick={() => onRequestJoin(act.id)}
                    data-testid={`join-btn-${act.id}`}
                  >
                    <UserPlus size={15} />
                    {act.womenOnly && me.gender !== 'Woman'
                      ? 'Women-Only Activity'
                      : spotsLeft === 0
                      ? 'Full'
                      : 'Request to Join'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
