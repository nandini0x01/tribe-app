import React, { useState } from 'react';
import { Save, Shield, Lock, CheckCircle2 } from 'lucide-react';
import type { PrivacyLevel, UserProfile } from '../types';
import { api } from '../api';

interface ProfileViewProps {
  me: UserProfile;
  onRefresh: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ me, onRefresh }) => {
  const [name, setName] = useState(me.name);
  const [age, setAge] = useState(me.age);
  const [gender, setGender] = useState(me.gender);
  const [city, setCity] = useState(me.city);
  const [neighborhood, setNeighborhood] = useState(me.neighborhood);
  const [bio, setBio] = useState(me.bio);
  const [interests, setInterests] = useState(me.interests.join(', '));
  const [activities, setActivities] = useState(me.preferredActivities.join(', '));
  const [languages, setLanguages] = useState(me.languages.join(', '));
  const [travelStyle, setTravelStyle] = useState(me.travelStyle);
  const [budgetRange, setBudgetRange] = useState(me.budgetRange);
  const [preferredGroupSize, setPreferredGroupSize] = useState(me.preferredGroupSize);
  const [privacy, setPrivacy] = useState<Record<string, PrivacyLevel>>(me.privacy);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.updateProfile({
      name,
      age,
      gender,
      city,
      neighborhood,
      bio,
      interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
      preferredActivities: activities.split(',').map((s) => s.trim()).filter(Boolean),
      languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
      travelStyle,
      budgetRange,
      preferredGroupSize,
      privacy,
    });
    await onRefresh();
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div style={{ maxWidth: 920, margin: '0 auto' }}>
      <div className="section-header">
        <div>
          <h2>My Onboarding Profile &amp; Privacy</h2>
          <p>
            Configure your activity preferences, travel style, and decide what is public, connections-only, or private.
          </p>
        </div>
        <span className="pill pill-emerald">
          <Shield size={13} /> {me.verifications.join(' · ')}
        </span>
      </div>

      {savedBanner && (
        <div className="notice-box notice-safety" style={{ marginBottom: 16 }}>
          <CheckCircle2 size={17} />
          <span>Profile preferences and field-level privacy settings saved.</span>
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'grid', gap: 18 }}>
        <div className="card" style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img src={me.avatar} alt={me.name} style={{ width: 64, height: 64, borderRadius: 16, background: 'var(--bg-muted)' }} />
            <div>
              <h3 style={{ margin: 0 }}>{me.name}, {me.age}</h3>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                {me.email} · {me.mobile}
              </p>
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label>Full Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label>Age</label>
              <input className="input" type="number" min={18} max={99} value={age} onChange={(e) => setAge(Number(e.target.value))} />
            </div>
            <div className="field">
              <label>Gender (used for Women-Only safety groups)</label>
              <select className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="Man">Man</option>
                <option value="Woman">Woman</option>
                <option value="Non-binary">Non-binary</option>
              </select>
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label>City</label>
              <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="field">
              <label>Approximate Neighborhood</label>
              <input className="input" value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} />
            </div>
            <div className="field">
              <label>Languages (comma separated)</label>
              <input className="input" value={languages} onChange={(e) => setLanguages(e.target.value)} />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>Interests &amp; Hobbies</label>
              <input className="input" value={interests} onChange={(e) => setInterests(e.target.value)} />
            </div>
            <div className="field">
              <label>Preferred Activities</label>
              <input className="input" value={activities} onChange={(e) => setActivities(e.target.value)} />
            </div>
          </div>

          <div className="grid-3">
            <div className="field">
              <label>Travel Style</label>
              <select className="select" value={travelStyle} onChange={(e) => setTravelStyle(e.target.value)}>
                <option value="Peaceful & Photography">Peaceful &amp; Photography</option>
                <option value="Adventure & Trails">Adventure &amp; Trails</option>
                <option value="Social & City Hopping">Social &amp; City Hopping</option>
              </select>
            </div>
            <div className="field">
              <label>Approximate Activity Budget</label>
              <input className="input" value={budgetRange} onChange={(e) => setBudgetRange(e.target.value)} />
            </div>
            <div className="field">
              <label>Preferred Group Size</label>
              <select className="select" value={preferredGroupSize} onChange={(e) => setPreferredGroupSize(e.target.value)}>
                <option value="1-on-1 (2 people)">1-on-1 (2 people)</option>
                <option value="Small (3–5 people)">Small (3–5 people)</option>
                <option value="Medium (4–6 people)">Medium (4–6 people)</option>
                <option value="Larger Group (7+)">Larger Group (7+)</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Social Preferences Bio</label>
            <textarea className="textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
        </div>

        {/* Field-Level Privacy Controls */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Lock size={17} color="var(--accent-emerald)" />
            <h3 style={{ margin: 0, fontSize: 17 }}>Granular Profile Privacy Controls</h3>
          </div>
          <div className="grid-3">
            {(['mobile', 'email', 'location', 'budget', 'availability'] as const).map((fieldKey) => (
              <div key={fieldKey} className="field">
                <label style={{ textTransform: 'capitalize' }}>{fieldKey} visibility</label>
                <select
                  className="select"
                  value={privacy[fieldKey] || 'connections'}
                  onChange={(e) =>
                    setPrivacy((prev) => ({ ...prev, [fieldKey]: e.target.value as PrivacyLevel }))
                  }
                >
                  <option value="public">Public</option>
                  <option value="connections">Visible to Connections</option>
                  <option value="private">Private</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        <button type="submit" className="btn btn-emerald" data-testid="save-profile-btn">
          <Save size={16} /> Save Profile &amp; Privacy Preferences
        </button>
      </form>
    </div>
  );
};
