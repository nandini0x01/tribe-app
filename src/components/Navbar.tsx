import React from 'react';
import {
  Compass,
  CalendarDays,
  Plane,
  PlusCircle,
  MessageSquare,
  ShieldCheck,
  UserCircle,
  AlertOctagon,
  MapPin,
} from 'lucide-react';
import type { UserProfile } from '../types';

export type TabKey = 'discover' | 'explore' | 'travel' | 'create' | 'chats' | 'safety' | 'profile';

interface NavbarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  me: UserProfile;
  activeSosCount: number;
  unreadGroupCount: number;
  onOpenSos: () => void;
}

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'discover', label: 'Discover', icon: <Compass size={16} /> },
  { key: 'explore', label: 'Explore', icon: <CalendarDays size={16} /> },
  { key: 'travel', label: 'Travel', icon: <Plane size={16} /> },
  { key: 'create', label: 'Create', icon: <PlusCircle size={16} /> },
  { key: 'chats', label: 'Chats', icon: <MessageSquare size={16} /> },
  { key: 'safety', label: 'Safety Centre', icon: <ShieldCheck size={16} /> },
  { key: 'profile', label: 'My Profile', icon: <UserCircle size={16} /> },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  me,
  activeSosCount,
  unreadGroupCount,
  onOpenSos,
}) => {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-row">
          <div className="brand-lockup">
            <div className="brand-badge">T</div>
            <div>
              <h1 className="brand-title">TRIBE</h1>
              <p className="brand-tagline">
                Don&apos;t wait for someone to go. Find your people and go.
              </p>
            </div>
          </div>

          <div className="topbar-actions">
            <span className="pill">
              <MapPin size={13} />
              {me.city}
            </span>
            <span className="pill pill-emerald">
              <ShieldCheck size={13} />
              {me.verifications.length} checks verified
            </span>
            {me.womenSafetyMode?.womenOnlyDiscovery && (
              <span className="pill pill-plum">Women-Only Discovery</span>
            )}
            <button
              type="button"
              className="btn btn-sos"
              onClick={onOpenSos}
              data-testid="header-sos-btn"
            >
              <AlertOctagon size={16} />
              SOS {activeSosCount > 0 ? `(${activeSosCount} Active)` : '· 112'}
            </button>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary navigation">
          {TABS.map((t) => {
            const isActive = activeTab === t.key;
            const cls = [
              'nav-tab',
              isActive ? 'active' : '',
              t.key === 'safety' ? 'safety-tab' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={t.key}
                type="button"
                className={cls}
                onClick={() => onSelectTab(t.key)}
                data-testid={`nav-${t.key}`}
              >
                {t.icon}
                {t.label}
                {t.key === 'chats' && unreadGroupCount > 0 && (
                  <span
                    style={{
                      background: isActive ? 'rgba(255,255,255,0.22)' : 'var(--accent-coral-soft)',
                      color: isActive ? '#fff' : 'var(--accent-coral)',
                      padding: '1px 7px',
                      borderRadius: '999px',
                      fontSize: '11px',
                    }}
                  >
                    {unreadGroupCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
