import React, { useState } from 'react';
import {
  Plane,
  Calendar,
  IndianRupee,
  Users,
  Compass,
  ShieldCheck,
  Sparkles,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import type { Trip, UserProfile } from '../types';
import { api } from '../api';

interface TravelViewProps {
  me: UserProfile;
  users: UserProfile[];
  trips: Trip[];
  onRequestTripJoin: (tripId: string) => Promise<void>;
  onApproveTripJoin: (tripId: string, userId: string) => Promise<void>;
  onOpenGroup: (groupId: string) => void;
  onGoToCreateTrip: () => void;
}

interface RandomMatchResult {
  trips: Trip[];
  travellers: {
    id: string;
    name: string;
    age: number;
    city: string;
    avatar: string;
    travelStyle: string;
    budgetRange: string;
    verifications: string[];
    compatibility: number;
  }[];
  ruleNotice: string;
}

export const TravelView: React.FC<TravelViewProps> = ({
  me,
  users,
  trips,
  onRequestTripJoin,
  onApproveTripJoin,
  onOpenGroup,
  onGoToCreateTrip,
}) => {
  const [departureCity, setDepartureCity] = useState(me.city || 'Bhopal');
  const [travelStyle, setTravelStyle] = useState('Adventure & Trails');
  const [maxBudget, setMaxBudget] = useState(5000);
  const [minGroupSize, setMinGroupSize] = useState(4);
  const [maxGroupSize, setMaxGroupSize] = useState(6);
  const [duration, setDuration] = useState('Weekend');
  const [matchResult, setMatchResult] = useState<RandomMatchResult | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(false);

  const getUser = (id: string) => users.find((u) => u.id === id);

  const handleFindAdventure = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingMatch(true);
    try {
      const res = (await api.randomAdventureMatch({
        departureCity,
        travelStyle,
        maxBudget,
        minGroupSize,
        maxGroupSize,
        duration,
        womenOnly: Boolean(me.womenSafetyMode?.womenOnlyDiscovery),
      })) as RandomMatchResult;
      setMatchResult(res);
    } finally {
      setLoadingMatch(false);
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Solo Travel Companion Matching</h2>
          <p>
            Travel solo safely with compatible companions — or discover curated group itineraries with mutual approval.
          </p>
        </div>
        <button type="button" className="btn btn-cobalt" onClick={onGoToCreateTrip}>
          + Post a Solo Trip Plan
        </button>
      </div>

      {/* Random Adventure Match Panel */}
      <div className="card" style={{ marginBottom: 22, background: 'linear-gradient(180deg, #ffffff, #f5f9ff)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={20} color="var(--accent-cobalt)" />
            <div>
              <h3 style={{ margin: 0, fontSize: 18 }}>Random Adventure Match</h3>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
                Pick your style, budget &amp; departure city to see compatible trips &amp; travellers.
              </p>
            </div>
          </div>
          <span className="pill pill-cobalt">Mutual Approval Required</span>
        </div>

        <form
          onSubmit={handleFindAdventure}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 12,
            alignItems: 'end',
          }}
        >
          <div className="field">
            <label>Departure City</label>
            <input
              className="input"
              value={departureCity}
              onChange={(e) => setDepartureCity(e.target.value)}
              placeholder="Bhopal, Delhi, Any"
            />
          </div>
          <div className="field">
            <label>Travel Style</label>
            <select className="select" value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)}>
              <option value="Adventure & Trails">Adventure &amp; Trails</option>
              <option value="Peaceful & Photography">Peaceful &amp; Photography</option>
              <option value="Social & City Hopping">Social &amp; City Hopping</option>
              <option value="Any">Any Style</option>
            </select>
          </div>
          <div className="field">
            <label>Duration</label>
            <select className="select" value={duration} onChange={(e) => setDuration(e.target.value)}>
              <option value="Weekend">Weekend</option>
              <option value="5 Days">4–6 Days</option>
              <option value="Any">Flexible</option>
            </select>
          </div>
          <div className="field">
            <label>Budget Limit (₹)</label>
            <input
              className="input"
              type="number"
              min={500}
              step={500}
              value={maxBudget}
              onChange={(e) => setMaxBudget(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Group Size</label>
            <select
              className="select"
              value={`${minGroupSize}-${maxGroupSize}`}
              onChange={(e) => {
                const [mn, mx] = e.target.value.split('-').map(Number);
                setMinGroupSize(mn);
                setMaxGroupSize(mx);
              }}
            >
              <option value="2-4">2–4 people</option>
              <option value="4-6">4–6 people</option>
              <option value="6-10">6–10 people</option>
            </select>
          </div>
          <button type="submit" className="btn btn-cobalt" disabled={loadingMatch} data-testid="find-adventure-btn">
            <Compass size={16} />
            {loadingMatch ? 'Matching...' : 'Suggest Matches'}
          </button>
        </form>

        {matchResult && (
          <div style={{ marginTop: 18, borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
            <div className="notice-box notice-info" style={{ marginBottom: 14 }}>
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{matchResult.ruleNotice}</span>
            </div>

            {matchResult.travellers.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <strong style={{ fontSize: 13.5 }}>Compatible Solo Travellers Departing Near {departureCity}:</strong>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                  {matchResult.travellers.map((t) => (
                    <div
                      key={t.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        background: '#fff',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 12,
                        padding: '8px 12px',
                      }}
                    >
                      <img src={t.avatar} alt={t.name} style={{ width: 34, height: 34, borderRadius: '50%' }} />
                      <div style={{ fontSize: 12.5 }}>
                        <div style={{ fontWeight: 700 }}>
                          {t.name}, {t.age} · <span style={{ color: 'var(--accent-emerald)' }}>{t.compatibility}% fit</span>
                        </div>
                        <div style={{ color: 'var(--text-secondary)' }}>
                          {t.travelStyle} · {t.city}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <strong style={{ fontSize: 13.5 }}>
              Recommended Trip Plans ({matchResult.trips.length} found):
            </strong>
            {matchResult.trips.length === 0 && (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                No exact match for that filter — try increasing the budget or setting Departure City to &ldquo;Any&rdquo;.
              </p>
            )}
          </div>
        )}
      </div>

      {/* All Solo Travel Plans */}
      <div className="grid-2">
        {(matchResult?.trips.length ? matchResult.trips : trips).map((trip) => {
          const host = getUser(trip.hostId);
          const isMember = trip.participantIds.includes(me.id);
          const isPending = trip.pendingRequestIds.includes(me.id);
          const spotsLeft = Math.max(0, trip.maxGroupSize - trip.participantIds.length);

          return (
            <article key={trip.id} className="card card-hover">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="pill pill-cobalt">
                    <Plane size={12} /> {trip.startingCity} → {trip.destination}
                  </span>
                  {trip.womenOnly && <span className="pill pill-plum">Women-Only Trip</span>}
                  {trip.matchFit && <span className="pill pill-emerald">{trip.matchFit}% Adventure Fit</span>}
                </div>
                <span className="pill">{spotsLeft} spots left</span>
              </div>

              <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>{trip.title}</h3>

              <div style={{ display: 'grid', gap: 6, fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={15} /> {trip.dates} ({trip.duration})
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <IndianRupee size={15} /> ₹{trip.budget.toLocaleString()} est. budget
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Users size={15} /> {trip.participantIds.length}/{trip.maxGroupSize} travellers
                  </span>
                </div>
                <div>
                  <strong>Transport:</strong> {trip.transport}
                </div>
                <div>
                  <strong>Stay:</strong> {trip.accommodation} · <strong>Style:</strong> {trip.travelStyle}
                </div>
              </div>

              {host && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--bg-muted)',
                    padding: '8px 12px',
                    borderRadius: 10,
                    marginBottom: 12,
                    fontSize: 12.5,
                  }}
                >
                  <span>
                    Organized by <strong>{host.name}</strong> · {host.verifications.slice(0, 2).join(' · ')}
                  </span>
                  <ShieldCheck size={15} color="var(--accent-emerald)" />
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {isMember ? (
                  <button
                    type="button"
                    className="btn btn-emerald"
                    style={{ flex: 1 }}
                    onClick={() => onOpenGroup(trip.groupId)}
                  >
                    <MessageSquare size={15} /> Open Trip Group &amp; Itinerary
                  </button>
                ) : isPending ? (
                  <>
                    <span className="pill pill-amber" style={{ flex: 1, justifyContent: 'center', padding: 9 }}>
                      Request Pending Mutual Approval
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onApproveTripJoin(trip.id, me.id)}
                    >
                      Simulate Mutual Approval
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn-cobalt"
                    style={{ flex: 1 }}
                    disabled={spotsLeft === 0 || (trip.womenOnly && me.gender !== 'Woman')}
                    onClick={() => onRequestTripJoin(trip.id)}
                  >
                    {trip.womenOnly && me.gender !== 'Woman'
                      ? 'Women-Only Trip'
                      : 'Request to Review & Join'}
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
