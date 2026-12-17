import React, { useState, useEffect } from 'react';
import {
  Heart,
  X,
  RotateCcw,
  ShieldCheck,
  MapPin,
  Sparkles,
  Info,
  MessageSquare,
  Flag,
} from 'lucide-react';
import type { DiscoverCandidate, UserProfile } from '../types';
import { api } from '../api';

interface DiscoverViewProps {
  me: UserProfile;
  matchedIds: string[];
  onSwipeDone: () => Promise<void>;
  onOpenChat: (partnerId: string) => void;
  onReportUser: (targetId: string, targetName: string) => void;
}

const ACTIVITY_FILTERS = [
  'All',
  'Badminton',
  'Trekking',
  'Photography Walks',
  'Cafe Hopping',
  'Football',
  'Board Games',
  'Weekend Trips',
];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  me,
  matchedIds,
  onSwipeDone,
  onOpenChat,
  onReportUser,
}) => {
  const [activityFilter, setActivityFilter] = useState('All');
  const [womenOnly, setWomenOnly] = useState(Boolean(me.womenSafetyMode?.womenOnlyDiscovery));
  const [candidates, setCandidates] = useState<DiscoverCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [matchBanner, setMatchBanner] = useState<UserProfile | null>(null);

  const loadDeck = async () => {
    setLoading(true);
    try {
      const res = (await api.getDiscover(activityFilter, womenOnly)) as { candidates: DiscoverCandidate[] };
      setCandidates(res.candidates);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeck();
  }, [activityFilter, womenOnly, me.blockedUserIds?.length]);

  const current = candidates[0];

  const handleSwipe = async (direction: 'left' | 'right') => {
    if (!current) return;
    const target = current.profile;
    const res = (await api.swipe(target.id, direction)) as { isMatch: boolean };
    setCandidates((prev) => prev.slice(1));
    if (direction === 'right' && res.isMatch) {
      setMatchBanner(target);
    }
    await onSwipeDone();
  };

  const handleResetDeck = async () => {
    await api.resetSwipes();
    await loadDeck();
    await onSwipeDone();
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Discover Activity Companions</h2>
          <p>
            Not a dating app — swipe to find reliable partners for real-life sports, cafes, photo walks &amp; trips.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 13,
              fontWeight: 600,
              background: '#fff',
              border: '1px solid var(--border-strong)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-full)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={womenOnly}
              onChange={(e) => setWomenOnly(e.target.checked)}
            />
            Women-Only Discovery
          </label>
          <span className="pill pill-emerald">{matchedIds.length} Mutual Connections</span>
        </div>
      </div>

      {/* Activity-specific matching filter */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {ACTIVITY_FILTERS.map((act) => (
          <button
            key={act}
            type="button"
            className={`filter-chip ${activityFilter === act ? 'active' : ''}`}
            onClick={() => setActivityFilter(act)}
          >
            {act === 'All' ? 'All Activities' : act}
          </button>
        ))}
      </div>

      {matchBanner && (
        <div
          className="notice-box notice-safety"
          style={{ marginBottom: 18, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={18} />
            <span>
              <strong>New Companion Connection with {matchBanner.name}!</strong> Coordinate a public meetup or
              invite them to an activity group.
            </span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              onClick={() => {
                onOpenChat(matchBanner.id);
                setMatchBanner(null);
              }}
            >
              <MessageSquare size={14} /> Message {matchBanner.name.split(' ')[0]}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setMatchBanner(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card">Loading compatible companions in {me.city}...</div>
      ) : !current ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <h3 style={{ marginTop: 0 }}>You&apos;ve reviewed all current companions for &ldquo;{activityFilter}&rdquo;</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
            Try another activity filter or refresh the deck to revisit profiles.
          </p>
          <button type="button" className="btn btn-primary" onClick={handleResetDeck}>
            <RotateCcw size={16} /> Refresh Companion Deck
          </button>
        </div>
      ) : (
        <div className="discover-layout">
          {/* Left: Swipe Card */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }} data-testid="discover-card">
            <div
              style={{
                background: 'linear-gradient(135deg, #1b342b, #284b3e)',
                color: '#fff',
                padding: '22px 22px 18px',
                display: 'flex',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <img
                src={current.profile.avatar}
                alt={current.profile.name}
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: '20px',
                  border: '3px solid rgba(255,255,255,0.35)',
                  background: '#fff',
                }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: 22 }}>
                    {current.profile.name}, {current.profile.age}
                  </h3>
                  <span
                    className="pill"
                    style={{
                      background: 'rgba(255,255,255,0.16)',
                      color: '#fff',
                      borderColor: 'rgba(255,255,255,0.25)',
                    }}
                  >
                    {current.compatibility.overallScore}% Fit
                  </span>
                </div>
                <p style={{ margin: '5px 0 8px', fontSize: 13.5, opacity: 0.9, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={14} /> {current.profile.city}
                  {current.profile.neighborhood && current.profile.neighborhood !== current.profile.city
                    ? ` · ${current.profile.neighborhood}`
                    : ''}
                </p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {current.profile.verifications.map((v) => (
                    <span
                      key={v}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '3px 8px',
                        borderRadius: 999,
                        background: 'rgba(15, 138, 95, 0.35)',
                        border: '1px solid rgba(110, 231, 183, 0.45)',
                        color: '#d1fae5',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ShieldCheck size={11} /> {v}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ padding: 20 }}>
              <p style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.55 }}>{current.profile.bio}</p>

              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                  PREFERRED ACTIVITIES
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {current.profile.preferredActivities.map((act) => (
                    <span
                      key={act}
                      className={`pill ${
                        current.compatibility.sharedActivities.includes(act) ? 'pill-coral' : ''
                      }`}
                    >
                      {act}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                  INTERESTS &amp; LANGUAGES
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {current.profile.interests.map((int) => (
                    <span key={int} className="pill">
                      {int}
                    </span>
                  ))}
                  {current.profile.languages.map((lang) => (
                    <span key={lang} className="pill pill-cobalt">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ flex: 1, padding: '12px' }}
                  onClick={() => handleSwipe('left')}
                  data-testid="swipe-skip-btn"
                >
                  <X size={18} /> Skip
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1.3, padding: '12px' }}
                  onClick={() => handleSwipe('right')}
                  data-testid="swipe-connect-btn"
                >
                  <Heart size={18} /> Express Interest
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  title="Report or block profile"
                  onClick={() => onReportUser(current.profile.id, current.profile.name)}
                >
                  <Flag size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Right: Transparent 8-Factor Compatibility Breakdown */}
          <div style={{ display: 'grid', gap: 16 }}>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 17 }}>Why TRIBE Recommended {current.profile.name.split(' ')[0]}</h3>
                <span className="pill pill-emerald">{current.compatibility.overallScore}% Overall Match</span>
              </div>

              <div style={{ display: 'grid', gap: 10 }}>
                {current.compatibility.factors.map((f) => (
                  <div key={f.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                      <strong>{f.key}</strong>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {f.reason} · <strong>{f.score}%</strong>
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${f.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="notice-box notice-info">
              <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Recommendation &amp; Verification Notice:</strong> {current.compatibility.disclaimer} Verification
                badges confirm completed identity checks only — never a guarantee of a person&apos;s behaviour. Always
                use First-Meeting Safety checks and public venues.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
