import React, { useState } from 'react';
import { PlusCircle, ShieldCheck, CalendarDays, Plane } from 'lucide-react';
import type { UserProfile } from '../types';

interface CreatePlanViewProps {
  me: UserProfile;
  initialMode?: 'activity' | 'trip';
  onCreateActivity: (payload: Record<string, unknown>) => Promise<void>;
  onCreateTrip: (payload: Record<string, unknown>) => Promise<void>;
}

export const CreatePlanView: React.FC<CreatePlanViewProps> = ({
  me,
  initialMode = 'activity',
  onCreateActivity,
  onCreateTrip,
}) => {
  const [mode, setMode] = useState<'activity' | 'trip'>(initialMode);
  const [saving, setSaving] = useState(false);

  // Activity form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Sports');
  const [subcategory, setSubcategory] = useState('Badminton');
  const [city, setCity] = useState(me.city || 'Bhopal');
  const [venue, setVenue] = useState('');
  const [dateTime, setDateTime] = useState('Sun, 10:00 AM');
  const [budgetPerPerson, setBudgetPerPerson] = useState(200);
  const [maxParticipants, setMaxParticipants] = useState(4);
  const [preferences, setPreferences] = useState('Beginner friendly · Public venue meetup');
  const [womenOnly, setWomenOnly] = useState(false);

  // Trip form
  const [tripTitle, setTripTitle] = useState('');
  const [startingCity, setStartingCity] = useState(me.city || 'Bhopal');
  const [destination, setDestination] = useState('');
  const [dates, setDates] = useState('27 – 29 Dec 2026');
  const [duration, setDuration] = useState('Weekend (3 Days)');
  const [tripBudget, setTripBudget] = useState(5000);
  const [transport, setTransport] = useState('Morning Train / Shared Carpool');
  const [accommodation, setAccommodation] = useState('Verified Eco-Homestay');
  const [travelStyle, setTravelStyle] = useState('Adventure & Trails');
  const [maxGroupSize, setMaxGroupSize] = useState(5);

  const handleSubmitActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateActivity({
        title,
        category,
        subcategory,
        city,
        venue,
        dateTime,
        budgetPerPerson,
        maxParticipants,
        preferences,
        womenOnly,
      });
      setTitle('');
      setVenue('');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateTrip({
        title: tripTitle || `${startingCity} to ${destination}`,
        startingCity,
        destination,
        dates,
        duration,
        budget: tripBudget,
        transport,
        accommodation,
        travelStyle,
        maxGroupSize,
        womenOnly,
      });
      setTripTitle('');
      setDestination('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="section-header">
        <div>
          <h2>Host Your Own Plan</h2>
          <p>
            Want to play badminton, visit a cafe, or take a weekend trip without waiting on friends? Create a plan and approve companions.
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
        <button
          type="button"
          className={`filter-chip ${mode === 'activity' ? 'active' : ''}`}
          onClick={() => setMode('activity')}
        >
          <CalendarDays size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          City Activity Meetup
        </button>
        <button
          type="button"
          className={`filter-chip ${mode === 'trip' ? 'active' : ''}`}
          onClick={() => setMode('trip')}
        >
          <Plane size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Solo Travel Group Plan
        </button>
      </div>

      <div className="notice-box notice-safety" style={{ marginBottom: 18 }}>
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>First-Meeting Safety Built-In:</strong> Every newly created plan automatically generates a private
          group chat, a 4-digit Meetup Confirmation Code, and recommends a public meeting point.
        </div>
      </div>

      {mode === 'activity' ? (
        <form className="card" onSubmit={handleSubmitActivity} style={{ display: 'grid', gap: 14 }}>
          <div className="grid-2">
            <div className="field">
              <label>Activity Title *</label>
              <input
                className="input"
                required
                placeholder="e.g., Sunday Badminton Meetup"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="create-activity-title"
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Sports">Sports</option>
                <option value="Adventure">Adventure</option>
                <option value="Nightlife">Nightlife</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Food">Food</option>
                <option value="Exploration">Exploration</option>
                <option value="Travel">Travel</option>
                <option value="Social">Social</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Specific Activity</label>
              <input
                className="input"
                placeholder="Badminton, Cafe Hopping, Trekking..."
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
              />
            </div>
            <div className="field">
              <label>City</label>
              <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Public Venue / Meeting Point *</label>
              <input
                className="input"
                required
                placeholder="e.g., BHEL Sports Complex, Bhopal"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                data-testid="create-activity-venue"
              />
            </div>
            <div className="field">
              <label>Date &amp; Time</label>
              <input className="input" value={dateTime} onChange={(e) => setDateTime(e.target.value)} />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Budget per person (₹)</label>
              <input
                className="input"
                type="number"
                min={0}
                value={budgetPerPerson}
                onChange={(e) => setBudgetPerPerson(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Required Participants (including you)</label>
              <input
                className="input"
                type="number"
                min={2}
                max={30}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="field">
            <label>Participant Preferences &amp; Skill Level</label>
            <input
              className="input"
              value={preferences}
              onChange={(e) => setPreferences(e.target.value)}
            />
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={womenOnly}
              onChange={(e) => setWomenOnly(e.target.checked)}
            />
            Mark as Women-Only Meetup (visible &amp; joinable by women members)
          </label>

          <button type="submit" className="btn btn-primary" disabled={saving} data-testid="submit-activity-btn">
            <PlusCircle size={16} />
            {saving ? 'Publishing Plan...' : 'Publish Activity & Create Private Group'}
          </button>
        </form>
      ) : (
        <form className="card" onSubmit={handleSubmitTrip} style={{ display: 'grid', gap: 14 }}>
          <div className="grid-2">
            <div className="field">
              <label>Trip Title</label>
              <input
                className="input"
                placeholder="e.g., Bhopal to Satpura Weekend Escape"
                value={tripTitle}
                onChange={(e) => setTripTitle(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Travel Style</label>
              <select className="select" value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)}>
                <option value="Adventure & Trails">Adventure &amp; Trails</option>
                <option value="Peaceful & Photography">Peaceful &amp; Photography</option>
                <option value="Social & City Hopping">Social &amp; City Hopping</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Starting City</label>
              <input className="input" value={startingCity} onChange={(e) => setStartingCity(e.target.value)} />
            </div>
            <div className="field">
              <label>Destination *</label>
              <input
                className="input"
                required
                placeholder="e.g., Pachmarhi / Manali / Coorg"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              />
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label>Travel Dates</label>
              <input className="input" value={dates} onChange={(e) => setDates(e.target.value)} />
            </div>
            <div className="field">
              <label>Duration</label>
              <input className="input" value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
            <div className="field">
              <label>Estimated Budget (₹)</label>
              <input
                className="input"
                type="number"
                min={500}
                value={tripBudget}
                onChange={(e) => setTripBudget(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label>Transport Preference</label>
              <input className="input" value={transport} onChange={(e) => setTransport(e.target.value)} />
            </div>
            <div className="field">
              <label>Accommodation Preference</label>
              <input className="input" value={accommodation} onChange={(e) => setAccommodation(e.target.value)} />
            </div>
            <div className="field">
              <label>Preferred Group Size</label>
              <input
                className="input"
                type="number"
                min={2}
                max={12}
                value={maxGroupSize}
                onChange={(e) => setMaxGroupSize(Number(e.target.value))}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-cobalt" disabled={saving}>
            <PlusCircle size={16} />
            {saving ? 'Publishing Trip...' : 'Publish Solo Trip Plan'}
          </button>
        </form>
      )}
    </div>
  );
};
